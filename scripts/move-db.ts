import "dotenv/config";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { Client, Pool } from "pg";

// Veritabanını yeni bir Neon projesine (ör. Frankfurt) taşır.
//   Kaynak: DATABASE_URL       (şu anki veritabanı, yalnızca OKUNUR)
//   Hedef:  NEW_DATABASE_URL   (yeni, BOŞ veritabanı)
//
//   npx tsx scripts/move-db.ts           -> DENEME: hiçbir şey yazmaz, yalnızca planı ve sayıları gösterir
//   npx tsx scripts/move-db.ts --apply   -> hedefe tabloları kurar ve tüm verileri kopyalar
//
// Bağlantı adresleri hiçbir yerde yazdırılmaz. Kaynakta hiçbir şey değiştirilmez.

const SOURCE = process.env.DATABASE_URL ?? "";
const TARGET = process.env.NEW_DATABASE_URL ?? "";
const APPLY = process.argv.includes("--apply");
const BATCH = 300;

type Column = { name: string; type: string };

function hostOf(url: string): string {
  try {
    // Yalnızca bölgeyi göstermek için: "ep-xxx.eu-central-1.aws.neon.tech" -> "eu-central-1"
    const host = new URL(url).hostname;
    const match = host.match(/\.([a-z]{2}-[a-z]+-\d)\./);
    return match ? match[1] : "bilinmiyor";
  } catch {
    return "geçersiz";
  }
}

function q(name: string): string {
  return `"${name.replace(/"/g, '""')}"`;
}

async function listTables(client: Client): Promise<string[]> {
  const { rows } = await client.query<{ table_name: string }>(
    `select table_name from information_schema.tables
     where table_schema = 'public' and table_type = 'BASE TABLE' order by table_name`,
  );
  return rows.map((row) => row.table_name);
}

// Yabancı anahtarlara göre sıralar: önce başkasına bağlı olmayan tablolar.
async function sortByDependencies(client: Client, tables: string[]): Promise<string[]> {
  const { rows } = await client.query<{ child: string; parent: string }>(
    `select c.conrelid::regclass::text as child, c.confrelid::regclass::text as parent
     from pg_constraint c join pg_namespace n on n.oid = c.connamespace
     where c.contype = 'f' and n.nspname = 'public'`,
  );
  const clean = (name: string) => name.replace(/^public\./, "").replace(/"/g, "");
  const deps = new Map(tables.map((table) => [table, new Set<string>()]));
  for (const row of rows) {
    const child = clean(row.child);
    const parent = clean(row.parent);
    if (child !== parent) deps.get(child)?.add(parent);
  }

  const ordered: string[] = [];
  const done = new Set<string>();
  while (ordered.length < tables.length) {
    const ready = tables.filter(
      (table) => !done.has(table) && [...(deps.get(table) ?? [])].every((parent) => done.has(parent)),
    );
    if (ready.length === 0) throw new Error("Tablolar arasında döngüsel bağımlılık var; taşıma durduruldu.");
    for (const table of ready) {
      ordered.push(table);
      done.add(table);
    }
  }
  return ordered;
}

async function columnsOf(client: Client, table: string): Promise<Column[]> {
  const { rows } = await client.query<{ column_name: string; data_type: string }>(
    `select column_name, data_type from information_schema.columns
     where table_schema = 'public' and table_name = $1 and is_generated = 'NEVER'
     order by ordinal_position`,
    [table],
  );
  return rows.map((row) => ({ name: row.column_name, type: row.data_type }));
}

async function countRows(client: Client, table: string): Promise<number> {
  const { rows } = await client.query<{ n: number }>(`select count(*)::int as n from ${q(table)}`);
  return rows[0]?.n ?? 0;
}

async function copyTable(source: Client, target: Client, table: string): Promise<number> {
  const columns = await columnsOf(source, table);
  const names = columns.map((column) => q(column.name)).join(", ");
  const { rows } = await source.query(`select ${names} from ${q(table)}`);

  for (let start = 0; start < rows.length; start += BATCH) {
    const chunk = rows.slice(start, start + BATCH);
    const values: unknown[] = [];
    const tuples = chunk.map((row) => {
      const slots = columns.map((column) => {
        let value = row[column.name];
        // json/jsonb değerleri metin olarak gönderilir (diziler yanlışlıkla PostgreSQL dizisine dönmesin).
        if ((column.type === "json" || column.type === "jsonb") && value !== null && value !== undefined) {
          value = JSON.stringify(value);
        }
        values.push(value);
        return `$${values.length}`;
      });
      return `(${slots.join(", ")})`;
    });
    await target.query(`insert into ${q(table)} (${names}) values ${tuples.join(", ")}`, values);
  }

  return rows.length;
}

// Otomatik artan sayaçları (serial/identity) kopyalanan en büyük değere ayarlar.
async function fixSequences(target: Client, table: string): Promise<void> {
  const { rows } = await target.query<{ column_name: string }>(
    `select column_name from information_schema.columns
     where table_schema = 'public' and table_name = $1
       and (column_default like 'nextval(%' or is_identity = 'YES')`,
    [table],
  );
  for (const row of rows) {
    await target.query(
      `select setval(pg_get_serial_sequence($1, $2), coalesce((select max(${q(row.column_name)}) from ${q(table)}), 1),
              (select max(${q(row.column_name)}) from ${q(table)}) is not null)`,
      [`public.${q(table)}`, row.column_name],
    );
  }
}

async function main() {
  if (!SOURCE || !TARGET) {
    console.log(".env içinde hem DATABASE_URL (eski) hem NEW_DATABASE_URL (yeni) olmalı.");
    process.exitCode = 1;
    return;
  }
  if (SOURCE === TARGET) {
    console.log("DATABASE_URL ve NEW_DATABASE_URL aynı. Taşıma durduruldu.");
    process.exitCode = 1;
    return;
  }

  console.log(APPLY ? "MOD: GERÇEK TAŞIMA (--apply)" : "MOD: deneme (hiçbir şey yazılmaz)");
  console.log(`Kaynak bölge: ${hostOf(SOURCE)} -> Hedef bölge: ${hostOf(TARGET)}`);

  const source = new Client({ connectionString: SOURCE });
  const target = new Client({ connectionString: TARGET });
  await source.connect();
  await target.connect();

  try {
    const tables = await sortByDependencies(source, await listTables(source));
    const sourceCounts = new Map<string, number>();
    for (const table of tables) sourceCounts.set(table, await countRows(source, table));

    const targetTables = new Set(await listTables(target));
    for (const table of targetTables) {
      if ((await countRows(target, table)) > 0) {
        console.log(`Hedef veritabanı boş değil ("${table}" tablosunda kayıt var). Taşıma durduruldu.`);
        process.exitCode = 1;
        return;
      }
    }

    console.log(`\n${tables.length} tablo, kopyalanma sırasıyla:`);
    for (const table of tables) console.log(`  ${table}: ${sourceCounts.get(table)} kayıt`);

    if (!APPLY) {
      console.log("\nDeneme bitti. Gerçek taşıma için: npx tsx scripts/move-db.ts --apply");
      return;
    }

    console.log("\n1) Hedefte tablolar kuruluyor (drizzle migrations)...");
    const pool = new Pool({ connectionString: TARGET, max: 1 });
    await migrate(drizzle({ client: pool }), { migrationsFolder: "drizzle" });
    await pool.end();

    console.log("2) Veriler kopyalanıyor...");
    await target.query("begin");
    try {
      for (const table of tables) {
        const copied = await copyTable(source, target, table);
        await fixSequences(target, table);
        console.log(`   ${table}: ${copied} kayıt`);
      }
      await target.query("commit");
    } catch (error) {
      await target.query("rollback");
      throw error;
    }

    console.log("3) Kontrol ediliyor...");
    let mismatch = 0;
    for (const table of tables) {
      const after = await countRows(target, table);
      if (after !== sourceCounts.get(table)) {
        mismatch += 1;
        console.log(`   UYUMSUZ: ${table} kaynak ${sourceCounts.get(table)}, hedef ${after}`);
      }
    }
    console.log(mismatch === 0 ? "   Tüm tablolarda kayıt sayıları aynı. Taşıma TAMAM." : `   ${mismatch} tabloda uyumsuzluk var!`);
    if (mismatch > 0) process.exitCode = 1;
  } finally {
    await source.end();
    await target.end();
  }
}

main()
  .catch((error) => {
    console.log("Taşıma hatası:", error instanceof Error ? error.message.split("\n")[0] : "bilinmeyen hata");
    process.exitCode = 1;
  })
  .finally(() => process.exit(process.exitCode ?? 0));
