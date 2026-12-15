// bilet.com aktivite verisini Eventra'nın saklayacağı biçime çevirir. Veritabanı içermez (test edilebilir).
// Organizatör (firm) bilgileri, komisyonlar ve kişisel veriler hiçbir zaman alınmaz.
import { cleanInline, htmlToText, normalizeCityKey } from "@/lib/biletimgo/normalize";

export const BILETCOM_SITE_HOST = "www.bilet.com";
export const BILETCOM_IMAGE_HOST = "static.bilet.com";

export type ActivityRow = {
  id: string;
  source: "biletcom";
  externalId: string;
  title: string;
  slug: string | null;
  description: string;
  city: string;
  cityKey: string;
  venue: string | null;
  categories: string;
  imageUrl: string | null;
  ticketUrl: string;
  minPrice: number | null;
};

export type ActivitySkipReason =
  | "not_object"
  | "no_id"
  | "no_title"
  | "no_city"
  | "no_url";

export type ActivityNormalizeResult =
  | { ok: true; row: ActivityRow }
  | { ok: false; reason: ActivitySkipReason };

type Json = Record<string, unknown>;

function asObject(value: unknown): Json | null {
  return value !== null && typeof value === "object" && !Array.isArray(value) ? (value as Json) : null;
}

// Yalnızca https ve izin verilen bilet.com alan adları kabul edilir; adres değiştirilmeden döner.
export function safeBiletcomUrl(value: unknown, host: string): string | null {
  if (typeof value !== "string") return null;
  const raw = value.trim();
  if (raw.length === 0 || raw.length > 1000 || /[\u0000- \u007F]/.test(raw)) return null;

  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return null;
  }

  if (url.protocol !== "https:" || url.hostname !== host || url.username || url.password || url.port) {
    return null;
  }

  return url.toString();
}

// Eventra'ya özel bir yönlendirme kodu verilirse bilet bağlantısındaki "referrer" onunla değiştirilir.
export function withReferrer(ticketUrl: string, referrer?: string | null): string {
  const code = referrer?.trim() ?? "";
  if (!/^[A-Za-z0-9_-]{2,40}$/.test(code)) return ticketUrl;
  const url = new URL(ticketUrl);
  url.searchParams.set("referrer", code);
  return url.toString();
}

function toPrice(value: unknown): number | null {
  const number = typeof value === "string" ? Number(value) : value;
  return typeof number === "number" && Number.isFinite(number) && number > 0 && number < 1_000_000
    ? Math.round(number)
    : null;
}

export function normalizeActivity(
  listItem: unknown,
  detail: unknown,
  referrer?: string | null,
): ActivityNormalizeResult {
  const item = asObject(listItem);
  const data = asObject(asObject(detail)?.data ?? detail);
  if (!item || !data) return { ok: false, reason: "not_object" };

  const activity = asObject(data.activity) ?? {};
  const options = Array.isArray(data.options) ? data.options.map(asObject).filter((o): o is Json => o !== null) : [];

  const rawId = item.id;
  const externalId = typeof rawId === "number" || typeof rawId === "string" ? String(rawId).trim() : "";
  if (!/^[0-9]{1,12}$/.test(externalId)) return { ok: false, reason: "no_id" };

  const title = cleanInline(activity.name ?? item.name, 140);
  if (!title) return { ok: false, reason: "no_title" };

  let city = "";
  let venue: string | null = null;
  for (const option of options) {
    const place = asObject(option.venue);
    const name = cleanInline(place?.city, 60);
    if (name) {
      city = name;
      venue = cleanInline(place?.name, 120) || null;
      break;
    }
  }
  const cityKey = city ? normalizeCityKey(city) : "";
  if (!cityKey) return { ok: false, reason: "no_city" };

  const affiliate = safeBiletcomUrl(activity.affiliate_url, BILETCOM_SITE_HOST);
  const plain = safeBiletcomUrl(activity.url, BILETCOM_SITE_HOST);
  const baseUrl = affiliate ?? plain;
  if (!baseUrl) return { ok: false, reason: "no_url" };

  const shortText = cleanInline(activity.description ?? item.description, 400);
  const description = shortText.length >= 40 ? shortText : htmlToText(activity.details, 400) || shortText;

  const categories = [
    ...new Set(
      (Array.isArray(activity.categories) ? activity.categories : [])
        .map((category) => cleanInline(typeof category === "string" ? category : asObject(category)?.name, 30))
        .filter(Boolean),
    ),
  ].slice(0, 4);

  const photos = Array.isArray(activity.photos) ? activity.photos : [];
  const imageUrl =
    photos.map((photo) => safeBiletcomUrl(photo, BILETCOM_IMAGE_HOST)).find((url) => url !== null) ??
    safeBiletcomUrl(activity.logo, BILETCOM_IMAGE_HOST);

  const optionPrices = options.flatMap((option) =>
    (Array.isArray(option.prices) ? option.prices : []).map((price) => toPrice(asObject(price)?.amount)),
  );
  const minPrice =
    toPrice(item.min_price) ??
    toPrice(activity.min_price) ??
    optionPrices.filter((price): price is number => price !== null).sort((a, b) => a - b)[0] ??
    null;

  const slug = cleanInline(activity.slug ?? item.slug, 120);

  return {
    ok: true,
    row: {
      id: `bc-${externalId}`,
      source: "biletcom",
      externalId,
      title,
      slug: /^[a-z0-9-]+$/.test(slug) ? slug : null,
      description,
      city,
      cityKey,
      venue,
      categories: categories.join(" · "),
      imageUrl,
      ticketUrl: withReferrer(baseUrl, referrer),
      minPrice,
    },
  };
}
