import { eq, sql } from "drizzle-orm";
import { db } from "../db";
import { eventFavorites, rideRequests, ticketVerifications, users } from "../db/schema";

// Bu dosya hem uygulamadan hem test betiğinden çağrıldığı için göreli içe aktarımlar kullanıyor.
// Yalnızca sayı döner: kim olduğu hiçbir yerde gösterilmez.

export type EventInterest = {
  // Etkinliği favorileyen ya da bileti olduğunu belirten farklı kişi sayısı.
  going: number;
  // Dönüş için yolcu talebi bırakan kişi sayısı.
  seeking: number;
};

export async function getEventInterest(eventId: string): Promise<EventInterest> {
  const [goingRow] = await db
    .select({ total: sql<number>`count(*)::int` })
    .from(users)
    .where(
      sql`exists (select 1 from ${eventFavorites} where ${eventFavorites.userId} = ${users.id} and ${eventFavorites.eventId} = ${eventId})
        or exists (select 1 from ${ticketVerifications} where ${ticketVerifications.userId} = ${users.id} and ${ticketVerifications.eventId} = ${eventId})`,
    );

  const [seekingRow] = await db
    .select({ total: sql<number>`count(*)::int` })
    .from(rideRequests)
    .where(eq(rideRequests.eventId, eventId));

  return { going: goingRow?.total ?? 0, seeking: seekingRow?.total ?? 0 };
}
