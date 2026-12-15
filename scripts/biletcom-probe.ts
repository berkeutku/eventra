import "dotenv/config";

// bilet.com API keşif betiği: erişimi dener ve verinin yapısını özetler.
// Gizli bilgileri (client id/secret, token) ve organizatör iletişim bilgilerini ASLA yazdırmaz.
// Çalıştırma: npx tsx scripts/biletcom-probe.ts        (kısa özet)
//            npx tsx scripts/biletcom-probe.ts --tam  (tüm kayıtlar)

const API_URL = (process.env.BILETCOM_API_URL ?? "").replace(/\/+$/, "");
const CLIENT_ID = process.env.BILETCOM_CLIENT_ID ?? "";
const CLIENT_SECRET = process.env.BILETCOM_CLIENT_SECRET ?? "";

type Json = Record<string, unknown>;

function fail(message: string): never {
  console.error(`HATA: ${message}`);
  process.exit(1);
}

function findToken(value: unknown, depth = 0): string | null {
  if (depth > 4 || value === null || typeof value !== "object") return null;
  for (const [key, inner] of Object.entries(value as Json)) {
    if (typeof inner === "string" && /token/i.test(key) && inner.length > 20) return inner;
    const nested = findToken(inner, depth + 1);
    if (nested) return nested;
  }
  return null;
}

async function getJson(path: string, headers: Record<string, string>) {
  const response = await fetch(`${API_URL}${path}`, { headers: { Accept: "application/json", ...headers } });
  const text = await response.text();
  let body: unknown = null;
  try {
    body = JSON.parse(text);
  } catch {
    body = null;
  }
  return { status: response.status, body, isHtml: /^\s*</.test(text) };
}

function short(value: unknown, length = 60): string {
  return String(value ?? "").replace(/\s+/g, " ").slice(0, length);
}

function hasDate(dates: Json): boolean {
  return Boolean(dates.single_date || dates.start_date);
}

// Tüm kayıtları tarar: hangileri tarihli (konser, parti vb.), hangileri tarihsiz (park, müze vb.)?
async function fullScan(items: Json[], auth: Record<string, string>) {
  console.log(`4) TAM TARAMA: ${items.length} kaydın hepsi (tarihli olanlar ayrıntılı)...`);
  let datedCount = 0;
  let undatedCount = 0;
  let sampleShown = false;
  const cities = new Map<string, number>();
  const categories = new Map<string, number>();

  for (const item of items) {
    const id = String(item.id);
    const detail = await getJson(`/list/${id}`, { ...auth, "x-client-id": CLIENT_ID, "x-client-secret": CLIENT_SECRET });
    const data = (detail.body as Json | null)?.data as Json | undefined;
    const activity = (data?.activity as Json | undefined) ?? {};
    const options = (data?.options as Json[] | undefined) ?? [];
    const dated = options.filter((option) => hasDate((option.dates as Json | undefined) ?? {}));

    if (dated.length === 0) {
      undatedCount += 1;
      console.log(`   tarihsiz  [${id}] ${short(item.name, 45)} | durum ${detail.status}`);
      continue;
    }

    datedCount += 1;
    for (const category of (activity.categories as unknown[] | undefined) ?? []) {
      const name = typeof category === "string" ? category : short((category as Json)?.name, 30);
      categories.set(name, (categories.get(name) ?? 0) + 1);
    }
    const dateList = dated
      .map((option) => {
        const dates = (option.dates as Json) ?? {};
        return String(dates.single_date ?? dates.start_date);
      })
      .sort();
    const venueCities = [...new Set(dated.map((option) => short(((option.venue as Json | undefined) ?? {}).city, 20)))];
    for (const city of venueCities) cities.set(city, (cities.get(city) ?? 0) + 1);

    console.log(`   TARİHLİ   [${id}] ${short(item.name, 45)}`);
    console.log(`       kategoriler: ${JSON.stringify(activity.categories ?? null)}`);
    console.log(`       tarihli seçenek: ${dated.length}/${options.length} | ilk: ${dateList[0]} | son: ${dateList[dateList.length - 1]} | şehir: ${venueCities.join(", ")}`);
    console.log(`       fiyat aralığı: ${short(item.min_price, 10)} - ${short(item.max_price, 10)}`);

    if (!sampleShown) {
      sampleShown = true;
      const first = dated[0];
      const prices = (first.prices as Json[] | undefined) ?? [];
      const venue = (first.venue as Json | undefined) ?? {};
      console.log("       --- örnek yapı (yalnızca ilk tarihli kayıt) ---");
      console.log(`       etkinlik alanları: ${Object.keys(activity).join(", ")}`);
      console.log(`       seçenek alanları: ${Object.keys(first).join(", ")}`);
      console.log(`       tarihler: ${JSON.stringify(first.dates)}`);
      console.log(`       mekan alanları: ${Object.keys(venue).join(", ")}`);
      console.log(`       mekan örnek: ${short(venue.name, 40)} / ${short(venue.city, 20)} / ${short(venue.district ?? venue.town, 20)}`);
      console.log(`       fiyat alanları: ${prices[0] ? Object.keys(prices[0]).join(", ") : "-"}`);
      console.log(`       ilk fiyat: ${prices[0] ? short((prices[0] as Json).amount, 12) : "-"}`);
      const affiliate = typeof activity.affiliate_url === "string" ? activity.affiliate_url : "";
      try {
        const url = new URL(affiliate);
        console.log(`       ortaklık linki: ${url.host}${url.pathname.slice(0, 40)} | parametre adları: ${[...url.searchParams.keys()].join(", ")}`);
      } catch {
        console.log("       ortaklık linki: yok/okunamadı");
      }
      console.log(`       görsel alanı: logo=${activity.logo ? "var" : "yok"}, photos=${Array.isArray(activity.photos) ? activity.photos.length : 0}`);
    }

    await new Promise((resolve) => setTimeout(resolve, 150));
  }

  console.log(`   ÖZET: tarihli ${datedCount}, tarihsiz ${undatedCount}`);
  console.log(`   şehirler: ${[...cities].map(([name, count]) => `${name} (${count})`).join(", ")}`);
  console.log(`   kategoriler: ${[...categories].sort((a, b) => b[1] - a[1]).slice(0, 15).map(([name, count]) => `${name} (${count})`).join(", ")}`);
}

async function main() {
  if (!API_URL || !CLIENT_ID || !CLIENT_SECRET) {
    fail(".env içinde BILETCOM_API_URL, BILETCOM_CLIENT_ID ve BILETCOM_CLIENT_SECRET olmalı.");
  }

  console.log("1) Token alınıyor...");
  const tokenRes = await getJson("/get-token", { "x-client-id": CLIENT_ID, "x-client-secret": CLIENT_SECRET });
  console.log(`   durum: ${tokenRes.status}${tokenRes.isHtml ? " (HTML sayfa döndü: büyük ihtimalle IP/güvenlik engeli)" : ""}`);
  const token = findToken(tokenRes.body);
  if (!token) {
    const keys = tokenRes.body && typeof tokenRes.body === "object" ? Object.keys(tokenRes.body as Json) : [];
    fail(`Token bulunamadı. Cevaptaki alanlar: ${keys.join(", ") || "-"} | mesaj: ${short((tokenRes.body as Json | null)?.message)}`);
  }
  console.log("   token alındı (gösterilmiyor).");

  const auth = { Authorization: `Bearer ${token}` };

  console.log("2) Etkinlik listesi...");
  const list = await getJson("/list", auth);
  const items = ((list.body as Json | null)?.data as Json[] | undefined) ?? [];
  console.log(`   durum: ${list.status} | kayıt sayısı: ${items.length}`);
  if (items[0]) console.log(`   liste alanları: ${Object.keys(items[0]).join(", ")}`);

  console.log("3) İlk 6 kaydın ayrıntısı (yapı özeti):");
  for (const item of items.slice(0, 6)) {
    const id = String(item.id);
    const detail = await getJson(`/list/${id}`, { ...auth, "x-client-id": CLIENT_ID, "x-client-secret": CLIENT_SECRET });
    const data = (detail.body as Json | null)?.data as Json | undefined;
    const activity = (data?.activity as Json | undefined) ?? {};
    const options = (data?.options as Json[] | undefined) ?? [];
    const first = options[0] ?? {};
    const dates = (first.dates as Json | undefined) ?? {};
    const venue = (first.venue as Json | undefined) ?? {};
    console.log(`   - [${id}] ${short(item.name, 40)} | durum ${detail.status}`);
    console.log(`       kategoriler: ${JSON.stringify(activity.categories ?? null)} | seçenek: ${options.length}`);
    console.log(`       ilk seçenek: ${short(first.name, 50)}`);
    console.log(`       tarihler: ${JSON.stringify(dates)}`);
    console.log(`       mekan: ${short(venue.name, 40)} / ${short(venue.city, 20)} | konum: ${venue.latitude ? "var" : "yok"}`);
    console.log(`       ortaklık linki: ${activity.affiliate_url ? "var" : "yok"} | görsel: ${activity.logo ? "var" : "yok"}`);
  }
  if (process.argv.includes("--tam")) {
    await fullScan(items, auth);
  }
  console.log("Bitti. Bu çıktıyı Claude'a yapıştırabilirsin; gizli bilgi içermez.");
}

main().catch((error) => fail(error instanceof Error ? error.message : "bilinmeyen hata"));
