// bilet.com aktivitelerini veritabanına yazar (yerelde, zamanlanmış görevle çalışır).
import { and, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { activities } from "@/db/schema";
import { BiletcomError, configFromEnv, fetchBiletcomCatalog } from "@/lib/biletcom/client";
import { normalizeActivity, type ActivityRow } from "@/lib/biletcom/normalize";
import { dropGuardTriggered } from "@/lib/biletcom/sync-rules";

export type BiletcomSyncResult = {
  status: "dry_run" | "success" | "no_config" | "failed" | "drop_guard";
  errorCode?: string;
  listed: number;
  failedDetails: number;
  valid: number;
  skipped: Record<string, number>;
  inserted: number;
  updated: number;
  deactivated: number;
};

export async function runBiletcomSync({ apply }: { apply: boolean }): Promise<BiletcomSyncResult> {
  const result: BiletcomSyncResult = {
    status: apply ? "success" : "dry_run",
    listed: 0,
    failedDetails: 0,
    valid: 0,
    skipped: {},
    inserted: 0,
    updated: 0,
    deactivated: 0,
  };

  const config = configFromEnv();
  if (!config) return { ...result, status: "no_config" };

  let catalog;
  try {
    catalog = await fetchBiletcomCatalog(config);
  } catch (error) {
    return { ...result, status: "failed", errorCode: error instanceof BiletcomError ? error.code : "unknown" };
  }

  result.listed = catalog.listed;
  result.failedDetails = catalog.failedDetails;

  const rows = new Map<string, ActivityRow>();
  for (const entry of catalog.entries) {
    const normalized = normalizeActivity(entry.listItem, entry.detail, process.env.BILETCOM_REFERRER);
    if (normalized.ok) {
      rows.set(normalized.row.externalId, normalized.row);
    } else {
      result.skipped[normalized.reason] = (result.skipped[normalized.reason] ?? 0) + 1;
    }
  }
  result.valid = rows.size;

  const existing = await db
    .select({ externalId: activities.externalId, isActive: activities.isActive })
    .from(activities)
    .where(eq(activities.source, "biletcom"));
  const existingIds = new Set(existing.map((row) => row.externalId));
  const previousActive = existing.filter((row) => row.isActive).length;
  const seenIds = [...rows.keys()];

  result.inserted = seenIds.filter((id) => !existingIds.has(id)).length;
  result.updated = seenIds.length - result.inserted;

  const guard = dropGuardTriggered(previousActive, rows.size) || rows.size === 0;
  const toDeactivate = guard
    ? []
    : existing.filter((row) => row.isActive && !rows.has(row.externalId)).map((row) => row.externalId);
  result.deactivated = toDeactivate.length;
  if (guard && previousActive > 0) result.status = apply ? "drop_guard" : "dry_run";

  if (!apply) return result;

  const now = new Date();
  for (const row of rows.values()) {
    await db
      .insert(activities)
      .values({ ...row, isActive: true, lastSeenAt: now })
      .onConflictDoUpdate({
        target: [activities.source, activities.externalId],
        set: {
          title: row.title,
          slug: row.slug,
          description: row.description,
          city: row.city,
          cityKey: row.cityKey,
          venue: row.venue,
          categories: row.categories,
          imageUrl: row.imageUrl,
          ticketUrl: row.ticketUrl,
          minPrice: row.minPrice,
          isActive: true,
          lastSeenAt: now,
        },
      });
  }

  if (toDeactivate.length > 0) {
    await db
      .update(activities)
      .set({ isActive: false })
      .where(and(eq(activities.source, "biletcom"), inArray(activities.externalId, toDeactivate)));
  }

  return result;
}
