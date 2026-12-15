"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useToast } from "@/components/Toast";
import { toggleFavoriteAction } from "@/lib/favorite-actions";

// "Ben de gidiyorum": etkinliği takip eder. Takip edenlere, bu etkinliğe yeni bir yolculuk
// açılınca bildirim gider (bkz. lib/event-ride-alerts.ts). Veride "favori" olarak saklanır.

const base =
  "inline-flex items-center justify-center gap-2 rounded-full border text-sm font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-60";

export default function FavoriteButton({
  eventId,
  initial,
  loggedIn,
  variant = "compact",
}: {
  eventId: string;
  initial: boolean;
  loggedIn: boolean;
  variant?: "compact" | "large";
}) {
  const toast = useToast();
  const router = useRouter();
  const [going, setGoing] = useState(initial);
  const [pending, startTransition] = useTransition();
  const size = variant === "large" ? "min-h-12 px-6 py-3 text-base" : "px-5 py-2.5";

  if (!loggedIn) {
    return (
      <Link
        href={`/giris?next=/events/${eventId}`}
        className={`${base} ${size} border-violet bg-white text-violet hover:bg-lilac`}
      >
        <span aria-hidden="true">🙋</span>
        Ben de gidiyorum
      </Link>
    );
  }

  function handleClick() {
    const want = !going;

    startTransition(async () => {
      const result = await toggleFavoriteAction(eventId, want);

      if (result.ok) {
        setGoing(result.favorited);
        toast.show(
          result.favorited
            ? "Harika! Bu etkinliğe yolculuk açılınca sana haber vereceğiz."
            : "Tamam, artık bu etkinlik için haber vermeyeceğiz.",
        );
        router.refresh();
      } else {
        toast.show(result.message, "info");
      }
    });
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={pending}
      aria-pressed={going}
      className={`${base} ${size} ${
        going
          ? "border-mint bg-sea text-mint-ink"
          : "border-violet bg-white text-violet hover:bg-lilac"
      }`}
    >
      <span aria-hidden="true">{going ? "✓" : "🙋"}</span>
      {going ? "Gidiyorsun · haber vereceğiz" : "Ben de gidiyorum"}
    </button>
  );
}
