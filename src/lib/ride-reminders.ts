import { and, eq, gte, inArray, lt, ne } from "drizzle-orm";
import { db } from "../db";
import { events, notifications, ridePassengers, rides } from "../db/schema";

// Bu dosya hem uygulamadan hem test betiğinden çağrıldığı için göreli içe aktarımlar kullanıyor.

// Günlük zamanlayıcı öğlen (TSİ 12.00) çalışır: 12 ile 36 saat sonra başlayacak etkinlikler,
// yani "yarın"ın etkinlikleri hatırlatılır. Aynı kişiye aynı yolculuk için yalnızca bir kez yazılır.
export const REMINDER_FROM_HOURS = 12;
export const REMINDER_TO_HOURS = 36;

function hhmm(time: string): string {
  return time.slice(0, 5);
}

export type ReminderResult = { rides: number; written: number };

export async function writeRideReminders(now: Date = new Date()): Promise<ReminderResult> {
  const from = new Date(now.getTime() + REMINDER_FROM_HOURS * 3_600_000);
  const to = new Date(now.getTime() + REMINDER_TO_HOURS * 3_600_000);

  const upcoming = await db
    .select({
      id: rides.id,
      eventId: rides.eventId,
      driverId: rides.driverId,
      meetingPoint: rides.meetingPoint,
      departureTime: rides.departureTime,
      eventTitle: events.title,
    })
    .from(rides)
    .innerJoin(events, eq(rides.eventId, events.id))
    .where(
      and(
        gte(events.startsAt, from),
        lt(events.startsAt, to),
        ne(rides.status, "arrived"),
      ),
    );

  if (upcoming.length === 0) {
    return { rides: 0, written: 0 };
  }

  const passengers = await db
    .select({ rideId: ridePassengers.rideId, userId: ridePassengers.userId })
    .from(ridePassengers)
    .where(
      inArray(
        ridePassengers.rideId,
        upcoming.map((ride) => ride.id),
      ),
    );

  const rows = upcoming.flatMap((ride) => {
    const riders = passengers.filter((item) => item.rideId === ride.id);
    const link = `/events/${ride.eventId}/yolculuk/${ride.id}`;
    const when = `buluşma ${hhmm(ride.departureTime)}, ${ride.meetingPoint}`;

    // Yolcusu olmayan yolculukta sürücüye de hatırlatma gider: paylaşıp koltukları doldurabilir.
    const driverBody =
      riders.length > 0
        ? `Yarın ${ride.eventTitle}: ${riders.length} yolcun var, ${when}. Değişiklik varsa sohbetten haber ver.`
        : `Yarın ${ride.eventTitle}: yolculuğunda henüz yolcu yok. Bağlantıyı paylaşarak koltukları doldurabilirsin.`;

    return [
      {
        userId: ride.driverId,
        type: "ride_reminder" as const,
        title: "Yarın yolculuğun var",
        body: driverBody,
        link,
        dedupeKey: `reminder:${ride.id}:${ride.driverId}`,
      },
      ...riders.map((rider) => ({
        userId: rider.userId,
        type: "ride_reminder" as const,
        title: "Yarın yolculuğun var",
        body: `Yarın ${ride.eventTitle}: ${when}. Gelemeyeceksen yerini boşalt ki başkası katılabilsin.`,
        link,
        dedupeKey: `reminder:${ride.id}:${rider.userId}`,
      })),
    ];
  });

  const inserted = await db
    .insert(notifications)
    .values(rows)
    .onConflictDoNothing()
    .returning({ id: notifications.id });

  return { rides: upcoming.length, written: inserted.length };
}
