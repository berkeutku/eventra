"use client";

import { useActionState } from "react";
import { useAuthUser } from "@/components/AuthProvider";
import Icon from "@/components/Icons";
import { Button, LinkButton } from "@/components/ui/Button";
import VerifiedBadge from "@/components/VerifiedBadge";
import {
  declareTicketAction,
  type DeclareTicketState,
} from "@/lib/ticket-declare-actions";

const initialState: DeclareTicketState = {};

// Gerçek (biletimGO) etkinliklerde bilet adımı: kullanıcı biletinin olduğunu beyan eder.
// PNR doğrulaması biletimGO tarafında açıldığında bu kartın yerini gerçek doğrulama alacak.
export default function TicketDeclarationCard({
  eventId,
  declared,
  declaredTotal = 0,
  createHref = null,
  ticketHref = null,
}: {
  eventId: string;
  declared: boolean;
  declaredTotal?: number;
  createHref?: string | null;
  ticketHref?: string | null;
}) {
  const user = useAuthUser();
  const [state, formAction, pending] = useActionState(
    declareTicketAction,
    initialState,
  );
  const done = Boolean(user) && (declared || state.ok === true);

  return (
    <div
      className={`mt-6 rounded-2xl p-5 ${
        done ? "border border-sun/60 bg-sun/10" : "border border-dashed border-violet/40 bg-lilac/50"
      }`}
    >
      <h3 className="flex items-center gap-2 text-lg font-extrabold tracking-tight">
        <Icon name="ticket" className="h-5 w-5 text-violet" />
        Biletin var mı?
      </h3>

      <p className="mt-2 text-sm text-ink">
        Yolculuklar yalnızca bu etkinliğe bileti olanlar içindir. biletimGO ile
        bilet doğrulaması (PNR) hazırlanıyor; o zamana kadar biletinin olduğunu
        senin beyanınla kabul ediyoruz. Beyan veren herkesin adının yanında{" "}
        <strong>&quot;doğrulanmadı&quot;</strong> etiketi görünür.
      </p>

      {declaredTotal > 0 && (
        <p className="mt-2 text-sm font-bold text-ink">
          {declaredTotal} kişi bu etkinliğe bileti olduğunu belirtti.
        </p>
      )}

      {!user ? (
        <LinkButton
          href={`/giris?next=/events/${eventId}`}
          variant="ghost"
          className="mt-4 text-sm"
        >
          Devam etmek için giriş yap &rarr;
        </LinkButton>
      ) : done ? (
        <div className="mt-4">
          <VerifiedBadge declared />
          <p className="mt-2 text-sm text-ink">
            Beyanın kayıtlı. Artık bu etkinlik için yolculuk oluşturabilir ve
            açık yolculuklara katılabilirsin. Yolculuk günü biletini yanında
            bulundur; sürücü ya da yol arkadaşların görmek isteyebilir.
          </p>
          {createHref && (
            <LinkButton href={createHref} className="mt-4">
              <Icon name="car" className="h-4 w-4" />
              Yolculuk oluştur
            </LinkButton>
          )}
        </div>
      ) : (
        <form action={formAction} className="mt-4">
          <input type="hidden" name="eventId" value={eventId} />
          <label className="flex items-start gap-3 rounded-xl bg-white p-4 text-sm text-ink ring-1 ring-line">
            <input
              type="checkbox"
              name="consent"
              required
              className="mt-0.5 h-5 w-5 shrink-0 accent-violet"
            />
            <span>
              Bu etkinliğe biletim var ve yolculuk günü biletimi
              gösterebilirim. Yanlış beyanın hesabımın kapatılmasına yol
              açabileceğini biliyorum.
            </span>
          </label>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <Button type="submit" disabled={pending}>
              {pending ? "Kaydediliyor…" : "Onayla"}
            </Button>
            {ticketHref && (
              <a
                href={ticketHref}
                target="_blank"
                rel="noopener noreferrer sponsored"
                className="text-sm font-bold text-violet hover:underline"
              >
                Henüz biletin yok mu? biletimGO&apos;dan al &rarr;
              </a>
            )}
          </div>

          {!pending && state.message && (
            <p role="alert" className="mt-3 text-sm font-medium text-coral-ink">
              {state.message}
            </p>
          )}
        </form>
      )}

      <p className="mt-4 text-xs text-muted">
        Beyanlar tek tek kontrol edilmez. Şüpheli bir durum görürsen
        kullanıcının profilindeki bildir bölümünü kullan.
      </p>
    </div>
  );
}
