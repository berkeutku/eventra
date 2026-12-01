import { and, desc, eq, sql } from "drizzle-orm";
import { db } from "../db";
import {
  events,
  notifications,
  ridePassengers,
  rides,
  ticketVerifications,
  users,
} from "../db/schema";
import { deleteRide, leaveRide } from "./ride-manage";

// Bu dosya hem uygulamadan hem test betiğinden çağrıldığı için göreli içe aktarımlar kullanıyor.
// Yalnızca yönetici sayfasından çağrılır; yetki kontrolü çağıran eylemdedir.

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type DeclarationRow = {
  id: string;
  userId: string;
  userName: string;
  eventId: string;
  eventTitle: string;
  startsAt: Date;
  method: string;
  verifiedAt: Date;
  drivingCount: number;
  ridingCount: number;
};

// Bilet kayıtları: varsayılan olarak yalnızca beyanlar, kullanıcı verilirse o kişinin tüm kayıtları.
export async function listDeclarations(
  userId?: string,
  limit = 100,
): Promise<DeclarationRow[]> {
  const where =
    userId && UUID_PATTERN.test(userId)
      ? eq(ticketVerifications.userId, userId)
      : eq(ticketVerifications.method, "self_declared");

  return db
    .select({
      id: ticketVerifications.id,
      userId: ticketVerifications.userId,
      userName: users.name,
      eventId: ticketVerifications.eventId,
      eventTitle: events.title,
      startsAt: events.startsAt,
      method: ticketVerifications.method,
      verifiedAt: ticketVerifications.verifiedAt,
      drivingCount: sql<number>`(select count(*)::int from ${rides} where ${rides.driverId} = ${ticketVerifications.userId} and ${rides.eventId} = ${ticketVerifications.eventId})`,
      ridingCount: sql<number>`(select count(*)::int from ${ridePassengers} inner join ${rides} on ${ridePassengers.rideId} = ${rides.id} where ${ridePassengers.userId} = ${ticketVerifications.userId} and ${rides.eventId} = ${ticketVerifications.eventId})`,
    })
    .from(ticketVerifications)
    .innerJoin(users, eq(ticketVerifications.userId, users.id))
    .innerJoin(events, eq(ticketVerifications.eventId, events.id))
    .where(where)
    .orderBy(desc(ticketVerifications.verifiedAt))
    .limit(Math.min(Math.max(limit, 1), 200));
}

export type RevokeResult = {
  revoked: boolean;
  ridesDeleted: number;
  ridesLeft: number;
};

// Bilet kaydını kaldırır, kullanıcıya bildirim yazar. removeFromRides ise kişinin o etkinlikteki
// kendi yolculukları silinir (yolculara iptal bildirimi gider) ve katıldığı yolculuklardan çıkarılır.
export async function revokeDeclaration(
  id: string,
  removeFromRides: boolean,
): Promise<RevokeResult> {
  const result: RevokeResult = { revoked: false, ridesDeleted: 0, ridesLeft: 0 };

  if (!UUID_PATTERN.test(id)) {
    return result;
  }

  const [record] = await db
    .select({
      userId: ticketVerifications.userId,
      eventId: ticketVerifications.eventId,
      eventTitle: events.title,
    })
    .from(ticketVerifications)
    .innerJoin(events, eq(ticketVerifications.eventId, events.id))
    .where(eq(ticketVerifications.id, id))
    .limit(1);

  if (!record) {
    return result;
  }

  if (removeFromRides) {
    const own = await db
      .select({ id: rides.id })
      .from(rides)
      .where(and(eq(rides.driverId, record.userId), eq(rides.eventId, record.eventId)));

    for (const ride of own) {
      if ((await deleteRide(record.userId, ride.id)) === "deleted") {
        result.ridesDeleted += 1;
      }
    }

    const joined = await db
      .select({ id: rides.id })
      .from(ridePassengers)
      .innerJoin(rides, eq(ridePassengers.rideId, rides.id))
      .where(
        and(eq(ridePassengers.userId, record.userId), eq(rides.eventId, record.eventId)),
      );

    for (const ride of joined) {
      if ((await leaveRide(record.userId, ride.id)) === "left") {
        result.ridesLeft += 1;
      }
    }
  }

  const removed = await db
    .delete(ticketVerifications)
    .where(eq(ticketVerifications.id, id))
    .returning({ id: ticketVerifications.id });

  result.revoked = removed.length > 0;

  if (result.revoked) {
    await db.insert(notifications).values({
      userId: record.userId,
      type: "ticket_revoked",
      title: "Bilet beyanın kaldırıldı",
      body: `${record.eventTitle} için verdiğin bilet beyanı yönetici tarafından kaldırıldı${
        removeFromRides ? " ve bu etkinlikteki yolculuklardan çıkarıldın" : ""
      }. Biletin olmadan beyan vermek kullanım koşullarına aykırıdır.`,
      link: `/events/${record.eventId}`,
    });
  }

  return result;
}
