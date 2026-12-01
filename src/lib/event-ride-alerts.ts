import { and, eq, gt, inArray, sql } from "drizzle-orm";
import { db } from "../db";
import {
  eventFavorites,
  notifications,
  ridePassengers,
  rideRequests,
  rides,
  ticketVerifications,
  users,
} from "../db/schema";
import { parseGender, parseRidePolicy, policyAllowsGender } from "./gender-rules";

// Bu dosya hem uygulamadan hem test betiğinden çağrıldığı için göreli içe aktarımlar kullanıyor.

const MAX_RECIPIENTS = 200;
// Aynı etkinlik için bir kişiye 24 saatte en fazla bu kadar "yeni yolculuk" bildirimi gider.
export const MAX_EVENT_ALERTS_PER_DAY = 2;

function hhmm(time: string): string {
  return time.slice(0, 5);
}

// Yeni bir yolculuk açılınca, o etkinliği favorileyen ya da bileti olduğunu onaylayan
// kişilere bildirim yazar. Şunlar bildirim almaz: sürücü, bu etkinlikte zaten bir yolculukta
// olanlar, yolcu talebi verenler (onlara ayrı eşleşme bildirimi gider) ve yolculuğun cinsiyet
// tercihi nedeniyle katılamayacak olanlar. Kaç bildirim yazıldığını döner.
export async function notifyEventFollowers(
  rideId: string,
  now: Date = new Date(),
): Promise<number> {
  const [ride] = await db
    .select({
      id: rides.id,
      eventId: rides.eventId,
      driverId: rides.driverId,
      origin: rides.origin,
      destination: rides.destination,
      departureTime: rides.departureTime,
      seats: rides.seats,
      genderPolicy: rides.genderPolicy,
    })
    .from(rides)
    .where(eq(rides.id, rideId))
    .limit(1);

  if (!ride) {
    return 0;
  }

  const [taken] = await db
    .select({ total: sql<number>`count(*)::int` })
    .from(ridePassengers)
    .where(eq(ridePassengers.rideId, ride.id));

  if (ride.seats - taken.total <= 0) {
    return 0;
  }

  const candidates = await db
    .select({ id: users.id, gender: users.gender })
    .from(users)
    .where(
      and(
        sql`${users.id} <> ${ride.driverId}`,
        sql`(
          exists (select 1 from ${eventFavorites} where ${eventFavorites.userId} = ${users.id} and ${eventFavorites.eventId} = ${ride.eventId})
          or exists (select 1 from ${ticketVerifications} where ${ticketVerifications.userId} = ${users.id} and ${ticketVerifications.eventId} = ${ride.eventId})
        )`,
        sql`not exists (select 1 from ${rideRequests} where ${rideRequests.passengerId} = ${users.id} and ${rideRequests.eventId} = ${ride.eventId})`,
        sql`not exists (select 1 from ${ridePassengers} inner join ${rides} on ${ridePassengers.rideId} = ${rides.id} where ${ridePassengers.userId} = ${users.id} and ${rides.eventId} = ${ride.eventId})`,
        sql`not exists (select 1 from ${rides} where ${rides.driverId} = ${users.id} and ${rides.eventId} = ${ride.eventId})`,
      ),
    )
    .limit(MAX_RECIPIENTS);

  const policy = parseRidePolicy(ride.genderPolicy) ?? "mixed";
  const allowed = candidates.filter((candidate) =>
    policyAllowsGender(policy, parseGender(candidate.gender)),
  );

  if (allowed.length === 0) {
    return 0;
  }

  // Aynı etkinliğe art arda çok yolculuk açılırsa kimse bildirim yağmuruna tutulmasın.
  const since = new Date(now.getTime() - 24 * 3_600_000);
  const recent = await db
    .select({ userId: notifications.userId, total: sql<number>`count(*)::int` })
    .from(notifications)
    .where(
      and(
        eq(notifications.type, "event_new_ride"),
        gt(notifications.createdAt, since),
        sql`${notifications.link} like ${`/events/${ride.eventId}/%`}`,
        inArray(
          notifications.userId,
          allowed.map((item) => item.id),
        ),
      ),
    )
    .groupBy(notifications.userId);

  const capped = new Set(
    recent
      .filter((row) => row.total >= MAX_EVENT_ALERTS_PER_DAY)
      .map((row) => row.userId),
  );
  const recipients = allowed.filter((item) => !capped.has(item.id));

  if (recipients.length === 0) {
    return 0;
  }

  const inserted = await db
    .insert(notifications)
    .values(
      recipients.map((item) => ({
        userId: item.id,
        type: "event_new_ride" as const,
        title: "Gideceğin etkinliğe yolculuk açıldı",
        body: `${ride.origin} → ${ride.destination}, kalkış ${hhmm(ride.departureTime)}. Yerini ayırmak için göz at.`,
        link: `/events/${ride.eventId}/yolculuk/${ride.id}`,
        dedupeKey: `event_ride:${ride.id}:${item.id}`,
      })),
    )
    .onConflictDoNothing()
    .returning({ id: notifications.id });

  return inserted.length;
}
