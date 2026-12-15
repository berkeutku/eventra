// bilet.com Sale API istemcisi. Kimlik bilgileri ve token hiçbir yerde yazdırılmaz;
// hata olursa yalnızca kısa bir hata KODU fırlatılır.

const TIMEOUT_MS = 20_000;
const DETAIL_DELAY_MS = 150;

export type BiletcomConfig = {
  apiUrl: string;
  clientId: string;
  clientSecret: string;
};

export class BiletcomError extends Error {
  code: string;

  constructor(code: string) {
    super(code);
    this.name = "BiletcomError";
    this.code = code;
  }
}

export function configFromEnv(): BiletcomConfig | null {
  const apiUrl = (process.env.BILETCOM_API_URL ?? "").trim().replace(/\/+$/, "");
  const clientId = (process.env.BILETCOM_CLIENT_ID ?? "").trim();
  const clientSecret = (process.env.BILETCOM_CLIENT_SECRET ?? "").trim();
  if (!apiUrl.startsWith("https://") || !clientId || !clientSecret) return null;
  return { apiUrl, clientId, clientSecret };
}

async function getJson(url: string, headers: Record<string, string>): Promise<unknown> {
  let response: Response;
  try {
    response = await fetch(url, {
      headers: { Accept: "application/json", ...headers },
      signal: AbortSignal.timeout(TIMEOUT_MS),
      cache: "no-store",
    });
  } catch (error) {
    throw new BiletcomError(error instanceof Error && error.name === "TimeoutError" ? "timeout" : "network");
  }

  if (!response.ok) {
    throw new BiletcomError(`http_${response.status}`);
  }

  try {
    return await response.json();
  } catch {
    throw new BiletcomError("invalid_json");
  }
}

function findToken(value: unknown, depth = 0): string | null {
  if (depth > 4 || value === null || typeof value !== "object") return null;
  for (const [key, inner] of Object.entries(value as Record<string, unknown>)) {
    if (typeof inner === "string" && /token/i.test(key) && inner.length > 20) return inner;
    const nested = findToken(inner, depth + 1);
    if (nested) return nested;
  }
  return null;
}

export type CatalogEntry = { listItem: unknown; detail: unknown };

// Listeyi ve her kaydın ayrıntısını sırayla çeker. Tek bir ayrıntı hata verirse o kayıt atlanır.
export async function fetchBiletcomCatalog(
  config: BiletcomConfig,
): Promise<{ entries: CatalogEntry[]; listed: number; failedDetails: number }> {
  const keys = { "x-client-id": config.clientId, "x-client-secret": config.clientSecret };
  const token = findToken(await getJson(`${config.apiUrl}/get-token`, keys));
  if (!token) throw new BiletcomError("no_token");

  const auth = { ...keys, Authorization: `Bearer ${token}` };
  const list = (await getJson(`${config.apiUrl}/list`, auth)) as { data?: unknown } | null;
  const items = Array.isArray(list?.data) ? list.data : null;
  if (!items) throw new BiletcomError("invalid_list");

  const entries: CatalogEntry[] = [];
  let failedDetails = 0;

  for (const item of items) {
    const id = (item as { id?: unknown } | null)?.id;
    if (typeof id !== "number" && typeof id !== "string") {
      failedDetails += 1;
      continue;
    }

    try {
      const detail = await getJson(`${config.apiUrl}/list/${encodeURIComponent(String(id))}`, auth);
      entries.push({ listItem: item, detail });
    } catch {
      failedDetails += 1;
    }

    await new Promise((resolve) => setTimeout(resolve, DETAIL_DELAY_MS));
  }

  return { entries, listed: items.length, failedDetails };
}
