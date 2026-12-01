"use server";

import { createHash } from "node:crypto";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { ticketVerifications } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { rideBlockMessages, rideCreationBlockReason } from "@/lib/event-rules";
import { getEventById } from "@/lib/events";
import { isTicketVerified } from "@/lib/ticket-queries";

// Gerçek (biletimGO) etkinlikler için "biletim var" beyanı.
// biletimGO'dan PNR doğrulaması gelene kadar geçici çözümdür: kayıt "self_declared" olarak
// tutulur ve yolculuklarda "doğrulanmadı" etiketiyle gösterilir.

export type DeclareTicketState = {
  message?: string;
  ok?: boolean;
};

function isUniqueViolation(error: unknown): boolean {
  const direct = (error as { code?: string } | null)?.code;
  const nested = (error as { cause?: { code?: string } } | null)?.cause?.code;
  return direct === "23505" || nested === "23505";
}

export async function declareTicketAction(
  _previous: DeclareTicketState,
  formData: FormData,
): Promise<DeclareTicketState> {
  const user = await getCurrentUser();

  if (!user) {
    return { message: "Önce giriş yapmalısın." };
  }

  if (formData.get("consent") !== "on") {
    return { message: "Devam etmek için beyan kutusunu işaretlemelisin." };
  }

  const event = await getEventById(String(formData.get("eventId") ?? ""));

  if (!event || event.source !== "biletimgo") {
    return { message: "Etkinlik bulunamadı." };
  }

  const blocked = rideCreationBlockReason(event);

  if (blocked) {
    return { message: rideBlockMessages[blocked] };
  }

  if (await isTicketVerified(user.id, event.id)) {
    return { ok: true };
  }

  // code_hash sütunu benzersiz ve zorunlu; beyan için kullanıcı + etkinlikten türetilir.
  const codeHash = createHash("sha256")
    .update(`self:${user.id}:${event.id}`)
    .digest("hex");

  try {
    await db.insert(ticketVerifications).values({
      userId: user.id,
      eventId: event.id,
      codeHash,
      method: "self_declared",
    });
  } catch (error) {
    if (isUniqueViolation(error)) {
      return { ok: true };
    }

    console.error("Bilet beyanı kaydedilemedi:", error);
    return { message: "Beyan kaydedilemedi. Lütfen biraz sonra tekrar dene." };
  }

  revalidatePath("/events/[id]", "page");
  revalidatePath("/panel");
  return { ok: true };
}
