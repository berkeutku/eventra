import "dotenv/config";

// bilet.com API keşif betiği: erişimi dener ve verinin yapısını özetler.
// Gizli bilgileri (client id/secret, token) ve organizatör iletişim bilgilerini ASLA yazdırmaz.
// Çalıştırma: npx tsx scripts/biletcom-probe.ts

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
  console.log("Bitti. Bu çıktıyı Claude'a yapıştırabilirsin; gizli bilgi içermez.");
}

main().catch((error) => fail(error instanceof Error ? error.message : "bilinmeyen hata"));
