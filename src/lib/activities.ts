import { and, asc, count, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { activities } from "@/db/schema";

export type ActivityItem = {
  id: string;
  title: string;
  description: string;
  city: string;
  venue: string | null;
  categories: string[];
  imageUrl: string | null;
  ticketUrl: string;
  minPrice: number | null;
};

export type ActivityCity = { key: string; name: string; total: number };

export async function listActivities(cityKey?: string): Promise<ActivityItem[]> {
  const rows = await db
    .select()
    .from(activities)
    .where(
      cityKey
        ? and(eq(activities.isActive, true), eq(activities.cityKey, cityKey))
        : eq(activities.isActive, true),
    )
    // Büyük mekânlar (tema park, akvaryum, müze...) önce; atölyeler ve çocuk atölyeleri sonra gelir.
    .orderBy(
      sql`case when ${activities.categories} ilike '%atölye%' or ${activities.categories} ilike '%workshop%' or ${activities.title} ilike '%atölye%' then 1 else 0 end`,
      asc(activities.title),
    );

  return rows.map((row) => ({
    id: row.id,
    title: row.title,
    description: row.description,
    city: row.city,
    venue: row.venue,
    categories: row.categories ? row.categories.split(" · ").filter(Boolean) : [],
    imageUrl: row.imageUrl,
    ticketUrl: row.ticketUrl,
    minPrice: row.minPrice,
  }));
}

export async function listActivityCities(): Promise<ActivityCity[]> {
  const rows = await db
    .select({ key: activities.cityKey, name: activities.city, total: count() })
    .from(activities)
    .where(eq(activities.isActive, true))
    .groupBy(activities.cityKey, activities.city);

  const merged = new Map<string, ActivityCity>();
  for (const row of rows) {
    const current = merged.get(row.key);
    merged.set(row.key, current ? { ...current, total: current.total + row.total } : { ...row });
  }

  return [...merged.values()].sort((a, b) => b.total - a.total || a.name.localeCompare(b.name, "tr"));
}

export async function countActivities(): Promise<number> {
  const [row] = await db.select({ total: count() }).from(activities).where(eq(activities.isActive, true));
  return row?.total ?? 0;
}

// Ana sayfa afişi için: toplam, şehirler ve mümkünse farklı şehirlerden 3 görselli aktivite.
export async function getActivityShowcase(): Promise<{
  total: number;
  cities: ActivityCity[];
  picks: ActivityItem[];
}> {
  const [items, cities] = await Promise.all([listActivities(), listActivityCities()]);
  const withImage = items.filter((item) => item.imageUrl);
  const picks: ActivityItem[] = [];
  const usedCities = new Set<string>();

  for (const item of withImage) {
    if (picks.length >= 3) break;
    if (!usedCities.has(item.city)) {
      picks.push(item);
      usedCities.add(item.city);
    }
  }
  for (const item of withImage) {
    if (picks.length >= 3) break;
    if (!picks.includes(item)) picks.push(item);
  }

  return { total: cities.reduce((sum, city) => sum + city.total, 0), cities, picks };
}
