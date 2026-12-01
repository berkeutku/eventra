"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { db } from "@/db";
import { events, rides } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { rideBlockMessages, rideCreationBlockReason } from "@/lib/event-rules";
import { getEventById } from "@/lib/events";
import {
  RIDE_POLICY_FIELD,
  driverPolicyMessage,
  joinPolicyMessage,
  parseRidePolicy,
} from "@/lib/gender-rules";
import { parseRideGeoInput } from "@/lib/geo-rules";
import {
  DRIVER_DECLARATION_ERROR,
  DRIVER_DECLARATION_FIELD,
  isDriverDeclarationAccepted,
} from "@/lib/driver-declaration-rules";
import { getRoute } from "@/lib/geo-service";
import { sendPendingPush } from "@/lib/push";
import { takeRateSlot } from "@/lib/rate-limit";
import {
  MAX_RIDES_PER_DAY,
  MAX_RIDES_PER_HOUR,
  countRecentRides,
} from "@/lib/ride-edit";
import { saveRideGeo } from "@/lib/ride-geo";
import { notifyEventFollowers } from "@/lib/event-ride-alerts";
import { notifyMatchingRequests } from "@/lib/request-matching";
import { joinRide, type JoinOutcome } from "@/lib/ride-join";
import { deleteRide, leaveRide } from "@/lib/ride-manage";
import { checkTicketGate } from "@/lib/ticket-gate";
import { gateMessages } from "@/lib/ticket-gate-rules";

export type CreateRideField =
  | "origin"
  | "destination"
  | "meetingPoint"
  | "departureTime"
  | "duration"
  | "seats"
  | "cost"
  | "driverDeclaration"
  | "ridePolicy";

export type CreateRideState = {
  errors?: Partial<Record<CreateRideField, string>>;
  message?: string;
};

const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;
const WHOLE_NUMBER = /^\d+$/;
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Bir kullanıcının saatte en fazla kaç yolculuğa katılma denemesi yapabileceği.
const MAX_JOIN_ATTEMPTS_PER_HOUR = 20;

function readText(formData: FormData, key: string): string {
  return String(formData.get(key) ?? "").trim();
}

function checkText(value: string, label: string): string | undefined {
  if (value.length < 2) {
    return `${label} en az 2 karakter olmalı.`;
  }
  if (value.length > 80) {
    return `${label} en fazla 80 karakter olabilir.`;
  }
  return undefined;
}

function parseWholeNumber(value: string): number | null {
  return WHOLE_NUMBER.test(value) ? Number(value) : null;
}

// Yanıt kullanıcıya gittikten sonra bekleyen telefon bildirimlerini gönderir.
function schedulePush() {
  after(() => sendPendingPush());
}

export async function createRideAction(
  _previous: CreateRideState,
  formData: FormData,
): Promise<CreateRideState> {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/giris");
  }

  if (user.role !== "driver") {
    return {
      message:
        "Yolculuk oluşturmak için profilinden Sürücü rolüne geçmelisin.",
    };
  }

  const event = await getEventById(readText(formData, "eventId"));

  if (!event) {
    return { message: "Etkinlik bulunamadı." };
  }

  // Yolculuk ilanı vermek için bu etkinliğin biletinin doğrulanmış olması gerekir.
  const gate = await checkTicketGate(user.id, event);

  if (gate !== "ok") {
    return { message: gateMessages.create[gate] };
  }

  const recent = await countRecentRides(user.id);

  if (recent.hour >= MAX_RIDES_PER_HOUR || recent.day >= MAX_RIDES_PER_DAY) {
    return {
      message:
        "Kısa sürede çok fazla yolculuk oluşturdun. Biraz sonra tekrar dene.",
    };
  }

  const blocked = rideCreationBlockReason(event);

  if (blocked) {
    return { message: rideBlockMessages[blocked] };
  }

  const origin = readText(formData, "origin");
  const destination = readText(formData, "destination");
  const meetingPoint = readText(formData, "meetingPoint");
  const departureTime = readText(formData, "departureTime");
  const duration = parseWholeNumber(readText(formData, "duration"));
  const seats = parseWholeNumber(readText(formData, "seats"));
  const cost = parseWholeNumber(readText(formData, "cost"));

  const errors: NonNullable<CreateRideState["errors"]> = {};

  const originError = checkText(origin, "Başlangıç noktası");
  if (originError) errors.origin = originError;

  const destinationError = checkText(destination, "Varış noktası");
  if (destinationError) errors.destination = destinationError;

  const meetingPointError = checkText(meetingPoint, "Buluşma noktası");
  if (meetingPointError) errors.meetingPoint = meetingPointError;

  if (!TIME_PATTERN.test(departureTime)) {
    errors.departureTime = "Lütfen kalkış saatini seç.";
  }

  if (duration === null || duration < 5 || duration > 600) {
    errors.duration = "Süre 5 ile 600 dakika arasında bir sayı olmalı.";
  }

  if (seats === null || seats < 1 || seats > 6) {
    errors.seats = "Koltuk sayısı 1 ile 6 arasında olmalı.";
  }

  if (cost === null || cost > 5000) {
    errors.cost = "Masraf 0 ile 5000 TL arasında bir tam sayı olmalı.";
  }

  // Sürücü beyanı her yolculukta yeniden onaylanır; sunucu tarafında da zorunludur.
  if (!isDriverDeclarationAccepted(formData.get(DRIVER_DECLARATION_FIELD))) {
    errors.driverDeclaration = DRIVER_DECLARATION_ERROR;
  }

  // Yolculuk türü (karma / sadece kadınlar / sadece erkekler) sunucuda sürücünün cinsiyetiyle doğrulanır.
  const policy = parseRidePolicy(formData.get(RIDE_POLICY_FIELD));

  if (policy === null) {
    errors.ridePolicy = "Geçerli bir yolculuk türü seç.";
  } else {
    const policyError = driverPolicyMessage(policy, user.gender);

    if (policyError) {
      errors.ridePolicy = policyError;
    }
  }

  if (
    Object.keys(errors).length > 0 ||
    policy === null ||
    duration === null ||
    seats === null ||
    cost === null
  ) {
    return { errors };
  }

  // Harita noktaları isteğe bağlıdır: hiç yoksa yolculuk haritasız oluşur.
  const geo = parseRideGeoInput((key) => readText(formData, key));

  if (geo.status === "invalid") {
    return {
      message:
        "Harita noktaları geçersiz. Noktaları yeniden seç ya da haritayı kullanma.",
    };
  }

  let rideId: string;

  try {
    const [created] = await db
      .insert(rides)
      .values({
        eventId: event.id,
        driverId: user.id,
        origin,
        destination,
        meetingPoint,
        departureTime,
        durationMinutes: duration,
        seats,
        totalCost: cost,
        genderPolicy: policy,
      })
      .returning({ id: rides.id });

    rideId = created.id;
  } catch (error) {
    console.error("Yolculuk kaydedilemedi:", error);
    return {
      message: "Yolculuk kaydedilemedi. Lütfen biraz sonra tekrar dene.",
    };
  }

  if (geo.status === "ok") {
    try {
      // Rota sunucuda yeniden hesaplanır (aynı noktalar önbellekte olduğundan genellikle ek istek gitmez).
      const routed = await getRoute([geo.origin, geo.meeting, geo.dest]);
      await saveRideGeo(
        rideId,
        { origin: geo.origin, meeting: geo.meeting, dest: geo.dest },
        routed.status === "ok" ? routed.route : null,
      );
    } catch (error) {
      console.error(
        "Harita bilgisi kaydedilemedi:",
        error instanceof Error ? error.message : "bilinmeyen hata",
      );
    }
  }

  // Bu etkinlikte güzergâhına uyan bekleyen yolcu taleplerine bildirim gönder.
  try {
    await notifyMatchingRequests(rideId);
    // Etkinliği favorileyen ya da bileti olduğunu onaylayan diğer kişilere de haber ver.
    await notifyEventFollowers(rideId);
    schedulePush();
  } catch (error) {
    console.error(
      "Talep eşleşme bildirimi gönderilemedi:",
      error instanceof Error ? error.message : "bilinmeyen hata",
    );
  }

  // Yeni yolculuk sayfası "paylaş" çağrısıyla açılır: koltuklar ilk paylaşımla dolar.
  redirect(`/events/${event.id}/yolculuk/${rideId}?yeni=1`);
}

export async function deleteRideAction(formData: FormData): Promise<void> {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/giris");
  }

  const rideId = readText(formData, "rideId");

  if (!UUID_PATTERN.test(rideId)) {
    return;
  }

  try {
    // Sahiplik kontrolü sorgunun içinde: yalnızca kendi yolculuğunu silebilirsin.
    await deleteRide(user.id, rideId);
    schedulePush();
  } catch (error) {
    console.error("Yolculuk silinemedi:", error);
  }

  revalidatePath("/", "layout");
}

export type JoinRideState = {
  success?: string;
  message?: string;
};

export async function joinRideAction(
  _previous: JoinRideState,
  formData: FormData,
): Promise<JoinRideState> {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/giris");
  }

  if (user.role !== "passenger") {
    return {
      message:
        "Yolculuğa katılmak için profilinden Yolcu rolüne geçmelisin.",
    };
  }

  const rideId = readText(formData, "rideId");

  if (!UUID_PATTERN.test(rideId)) {
    return { message: "Yolculuk bulunamadı." };
  }

  // Yolculuğa katılmak için yolculuğun etkinliğine ait biletin doğrulanmış olması gerekir.
  let target: { eventId: string; source: string } | undefined;

  try {
    [target] = await db
      .select({ eventId: rides.eventId, source: events.source })
      .from(rides)
      .innerJoin(events, eq(rides.eventId, events.id))
      .where(eq(rides.id, rideId))
      .limit(1);
  } catch (error) {
    console.error("Yolculuk okunamadı:", error);
    return {
      message: "Katılma işlemi tamamlanamadı. Lütfen biraz sonra tekrar dene.",
    };
  }

  if (!target) {
    return { message: "Bu yolculuk artık mevcut değil." };
  }

  const gate = await checkTicketGate(user.id, {
    id: target.eventId,
    source: target.source === "biletimgo" ? "biletimgo" : "demo",
  });

  if (gate !== "ok") {
    return { message: gateMessages.join[gate] };
  }

  // Katıl-ayrıl döngüsüyle sürücüye art arda bildirim gitmesini önleyen sıklık sınırı.
  // Ayrılma işlemi bilerek sınırlanmaz: kimse bir yolculuktan çıkmaktan alıkonulmamalı.
  const allowed = await takeRateSlot(
    user.id,
    "ride_join",
    MAX_JOIN_ATTEMPTS_PER_HOUR,
    3_600_000,
  );

  if (!allowed) {
    return {
      message:
        "Kısa sürede çok fazla katılma denemesi yaptın. Biraz sonra tekrar dene.",
    };
  }

  let outcome: JoinOutcome;

  try {
    outcome = await joinRide(user.id, rideId);
  } catch (error) {
    console.error("Katılma hatası:", error);
    return {
      message: "Katılma işlemi tamamlanamadı. Lütfen biraz sonra tekrar dene.",
    };
  }

  switch (outcome.status) {
    case "joined":
      revalidatePath("/", "layout");
      schedulePush();
      return { success: "Koltuğun ayrıldı. Yolculuğa katıldın." };
    case "full":
      return { message: "Bu yolculuk az önce doldu." };
    case "already_joined":
      return { message: "Bu yolculuğa zaten katıldın." };
    case "other_ride":
      return {
        message:
          "Bu etkinlik için başka bir yolculuğa zaten katıldın. Önce profilinden ondan ayrılmalısın.",
      };
    case "own_ride":
      return {
        message: "Kendi oluşturduğun yolculuğa yolcu olarak katılamazsın.",
      };
    case "gender_missing":
    case "gender_mismatch":
      return {
        message:
          joinPolicyMessage(
            outcome.policy,
            outcome.status === "gender_missing" ? null : user.gender,
          ) ?? "Bu yolculuk sana uygun değil.",
      };
    case "not_found":
      return { message: "Bu yolculuk artık mevcut değil." };
  }
}

export async function leaveRideAction(formData: FormData): Promise<void> {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/giris");
  }

  const rideId = readText(formData, "rideId");

  if (!UUID_PATTERN.test(rideId)) {
    return;
  }

  try {
    // Yalnızca kendi katılımını silebilirsin.
    await leaveRide(user.id, rideId);
    schedulePush();
  } catch (error) {
    console.error("Yolculuktan ayrılınamadı:", error);
  }

  revalidatePath("/", "layout");
}