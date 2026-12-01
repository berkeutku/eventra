// Sitenin herkese açık adresi. Alan adı (ör. eventraapp.com.tr) bağlandığında yalnızca
// Vercel'deki NEXT_PUBLIC_SITE_URL ortam değişkeni değiştirilir, kod değişmez.
const FALLBACK_URL = "https://eventra-one-azure.vercel.app";

function normalize(url: string | undefined): string {
  const value = url?.trim().replace(/\/+$/, "");

  if (!value || !/^https?:\/\//.test(value)) {
    return FALLBACK_URL;
  }

  return value;
}

export const SITE_URL = normalize(process.env.NEXT_PUBLIC_SITE_URL);

export function absoluteUrl(path = "/"): string {
  return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}
