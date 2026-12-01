// Saf kurallar: tarayıcı bileşenlerinden de içe aktarılabilir.

// Kullanıcının son seçtiği şehir (ya da "tüm şehirler") bu çerezde tutulur. Kimlik bilgisi içermez.
export const CITY_COOKIE = "eventra_sehir";
// Adres çubuğunda ve çerezde "tüm şehirler" seçimini temsil eder.
export const ALL_CITIES = "tum";

const KEY_PATTERN = /^[a-z0-9-]{1,40}$/;

export function isCityValue(value: unknown): value is string {
  return typeof value === "string" && KEY_PATTERN.test(value);
}

// Şehir adına Türkçe bulunma eki ekler: "Mersin'de", "İstanbul'da", "Sivas'ta".
export function withLocative(name: string): string {
  const trimmed = name.trim();
  const lower = trimmed.toLocaleLowerCase("tr-TR");
  const vowels = lower.match(/[aeıioöuü]/g);
  const last = vowels ? vowels[vowels.length - 1] : "e";
  const back = "aıou".includes(last);
  const hard = "fstkçşhp".includes(lower.slice(-1));

  return `${trimmed}'${hard ? "t" : "d"}${back ? "a" : "e"}`;
}
