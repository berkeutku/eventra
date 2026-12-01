import { cookies } from "next/headers";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { normalizeCityKey } from "@/lib/biletimgo/normalize";
import { ALL_CITIES, CITY_COOKIE, isCityValue } from "@/lib/city-preference-rules";

export type CityPreference = {
  // Şehir anahtarı ya da ALL_CITIES; tercih yoksa null.
  key: string | null;
  source: "cookie" | "profile" | null;
};

// Önce son seçim (çerez), yoksa giriş yapmış kullanıcının profilindeki şehir.
export async function getCityPreference(
  userId: string | null | undefined,
): Promise<CityPreference> {
  const cookieStore = await cookies();
  const saved = cookieStore.get(CITY_COOKIE)?.value;

  if (isCityValue(saved)) {
    return { key: saved, source: "cookie" };
  }

  if (!userId) {
    return { key: null, source: null };
  }

  try {
    const [row] = await db
      .select({ city: users.city })
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);
    const key = row?.city ? normalizeCityKey(row.city) : "";

    return isCityValue(key) && key !== ALL_CITIES
      ? { key, source: "profile" }
      : { key: null, source: null };
  } catch {
    return { key: null, source: null };
  }
}
