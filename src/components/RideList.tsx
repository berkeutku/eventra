"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useAuthUser } from "@/components/AuthProvider";
import Avatar from "@/components/Avatar";
import DriverRating from "@/components/DriverRating";
import { GenderChip, PolicyBadge } from "@/components/GenderUi";
import JoinCelebration from "@/components/JoinCelebration";
import JoinRideButton from "@/components/JoinRideButton";
import FavoriteButton from "@/components/FavoriteButton";
import VerifiedBadge from "@/components/VerifiedBadge";
import { joinPolicyMessage } from "@/lib/gender-rules";
import { scoreRides, type ScoredRide } from "@/lib/matching";
import { leaveRideAction } from "@/lib/ride-actions";
import {
  calcArrival,
  calcSharePerPerson,
  departureSortKey,
  remainingSeats,
  type RideItem,
} from "@/lib/ride-utils";
import { gateLinkLabel, gateMessages, type TicketGate } from "@/lib/ticket-gate-rules";

type SortKey = "match" | "time" | "cost";

const inputClass =
  "mt-2 w-full rounded-xl border border-line bg-white px-4 py-3 text-base text-ink placeholder:text-muted/60";

const primaryLink =
  "inline-flex items-center justify-center rounded-full bg-violet px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-sky";
const secondaryLink =
  "inline-flex items-center justify-center rounded-full border border-line px-6 py-3 text-sm font-bold text-ink transition-colors hover:bg-lilac";

function normalize(text: string): string {
  return text.toLocaleLowerCase("tr-TR");
}

function matchesQuery(ride: RideItem, query: string): boolean {
  if (query === "") {
    return true;
  }
  const haystack = normalize(
    `${ride.origin} ${ride.destination} ${ride.meetingPoint}`,
  );
  return haystack.includes(query);
}

function scoreTone(score: number): string {
  if (score >= 75) {
    return "bg-sea text-mint-ink";
  }
  if (score >= 45) {
    return "bg-lilac text-violet";
  }
  return "bg-surface text-muted";
}

function SeatDots({ seats, taken }: { seats: number; taken: number }) {
  return (
    <span className="flex flex-wrap items-center gap-1.5" aria-hidden="true">
      {Array.from({ length: seats }, (_, index) => (
        <span
          key={index}
          className={`h-3.5 w-3.5 rounded-full ${
            index < taken
              ? "bg-violet"
              : "border-2 border-dashed border-violet/40"
          }`}
        />
      ))}
    </span>
  );
}

function TicketArt() {
  return (
    <svg viewBox="0 0 120 80" aria-hidden="true" className="mx-auto h-20 w-28">
      <path
        d="M14 14h92a6 6 0 0 1 6 6v10a8 8 0 0 0 0 16v14a6 6 0 0 1-6 6H14a6 6 0 0 1-6-6V46a8 8 0 0 0 0-16V20a6 6 0 0 1 6-6z"
        fill="#efebff"
        stroke="#c9bbff"
        strokeWidth="2"
      />
      <path
        d="M44 18v44"
        stroke="#6c4dff"
        strokeOpacity="0.35"
        strokeWidth="2"
        strokeDasharray="4 5"
      />
      <circle cx="26" cy="40" r="7" fill="#ff6b6b" />
      <rect x="56" y="30" width="38" height="8" rx="4" fill="#6c4dff" fillOpacity="0.25" />
      <rect x="56" y="44" width="26" height="8" rx="4" fill="#00d5a0" fillOpacity="0.45" />
    </svg>
  );
}

function RideAction({ ride, gate }: { ride: RideItem; gate: TicketGate }) {
  const user = useAuthUser();
  const left = remainingSeats(ride);

  if (!user) {
    return (
      <Link href={`/giris?next=/events/${ride.eventId}`} className={primaryLink}>
        Katılmak için giriş yap
      </Link>
    );
  }

  if (ride.isOwn) {
    return (
      <span className="inline-flex items-center rounded-full bg-lilac px-4 py-2.5 text-sm font-bold text-violet">
        Bu senin yolculuğun
      </span>
    );
  }

  if (ride.joined) {
    return (
      <div className="flex flex-wrap items-center gap-3">
        <span className="inline-flex items-center gap-2 rounded-full bg-sea px-4 py-2.5 text-sm font-bold text-mint-ink">
          <span
            aria-hidden="true"
            className="h-1.5 w-1.5 rounded-full bg-mint"
          />
          Bu yolculuğa katıldın
        </span>
        <form action={leaveRideAction}>
          <input type="hidden" name="rideId" value={ride.id} />
          <button
            type="submit"
            className="rounded-full border border-line px-4 py-2.5 text-sm font-bold text-ink hover:bg-lilac"
          >
            Ayrıl
          </button>
        </form>
      </div>
    );
  }

  if (user.role !== "passenger") {
    return (
      <p className="text-sm text-muted">
        Yolculuğa katılmak için Yolcu rolünde olmalısın.{" "}
        <Link href="/panel" className="font-bold text-violet hover:underline">
          Profile git &rarr;
        </Link>
      </p>
    );
  }

  const policyBlock = joinPolicyMessage(ride.genderPolicy ?? "mixed", user.gender);

  if (policyBlock) {
    return (
      <p className="text-sm text-muted">
        {policyBlock}{" "}
        {!user.gender && (
          <Link href="/panel" className="font-bold text-violet hover:underline">
            Profile git &rarr;
          </Link>
        )}
      </p>
    );
  }

  if (left === 0) {
    return (
      <span className="inline-flex items-center rounded-full bg-peach px-4 py-2.5 text-sm font-bold text-coral-ink">
        Yolculukta yer kalmadı
      </span>
    );
  }

  if (gate !== "ok") {
    return (
      <p className="text-sm text-muted">
        {gateMessages.join[gate]}{" "}
        {gateLinkLabel(gate) && (
          <Link
            href={`/events/${ride.eventId}#bilet`}
            className="font-bold text-violet hover:underline"
          >
            {gateLinkLabel(gate)} &rarr;
          </Link>
        )}
      </p>
    );
  }

  return <JoinRideButton rideId={ride.id} />;
}

function RideCard({
  item,
  showScore,
  best,
  gate,
  isReal,
}: {
  item: ScoredRide;
  showScore: boolean;
  best: boolean;
  gate: TicketGate;
  isReal: boolean;
}) {
  const ride = item.ride;
  const share = calcSharePerPerson(ride.totalCost, ride.seats);
  const left = remainingSeats(ride);
  const showBadge = showScore && !item.full;

  return (
    <li
      className={`rounded-3xl bg-white p-5 shadow-sm sm:p-6 ${
        best ? "ring-2 ring-violet/50" : "ring-1 ring-black/5"
      }`}
    >
      <JoinCelebration joined={Boolean(ride.joined)} />

      {(best || showBadge) && (
        <div className="mb-4 flex flex-wrap items-center gap-2">
          {best && (
            <span className="-rotate-2 rounded-full bg-violet px-3 py-1 text-xs font-bold text-white">
              En uygun
            </span>
          )}
          {showBadge && (
            <span
              className={`rounded-full px-3 py-1 text-xs font-bold ${scoreTone(item.score)}`}
            >
              %{item.score} uyum
            </span>
          )}
        </div>
      )}

      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h3 className="text-lg font-extrabold leading-snug tracking-tight">
            {ride.origin} → {ride.destination}
          </h3>
          <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted">
            <span>Sürücü:</span>
            {ride.driverId ? (
              <Link
                href={`/profil/${ride.driverId}`}
                className="inline-flex items-center gap-1.5 font-bold text-ink hover:text-violet hover:underline"
              >
                <Avatar
                  userId={ride.driverId}
                  name={ride.driverName}
                  version={ride.driverAvatarV}
                  size={24}
                />
                {ride.driverName}
              </Link>
            ) : (
              <span>{ride.driverName}</span>
            )}
            <GenderChip gender={ride.driverGender} />
            {ride.driverVerified && <VerifiedBadge declared={isReal} />}
            <DriverRating
              rating={ride.driverRating}
              count={ride.driverRatingCount}
              trips={ride.driverTripCount}
            />
          </p>
          <PolicyBadge policy={ride.genderPolicy} className="mt-2" />
        </div>
        <div className="shrink-0 text-right">
          <p className="text-2xl font-extrabold tracking-tight text-violet">
            {share} TL
          </p>
          <p className="text-xs text-muted">kişi başı, tahmini</p>
        </div>
      </div>

      <dl className="mt-5 grid gap-4 rounded-2xl bg-surface p-4 sm:grid-cols-3">
        <div>
          <dt className="text-xs font-bold uppercase tracking-wider text-muted">
            Buluşma noktası
          </dt>
          <dd className="mt-1 text-sm font-bold">{ride.meetingPoint}</dd>
        </div>
        <div>
          <dt className="text-xs font-bold uppercase tracking-wider text-muted">
            Kalkış → tahmini varış
          </dt>
          <dd className="mt-1 text-sm font-bold">
            {ride.departureTime} →{" "}
            {calcArrival(ride.departureTime, ride.durationMinutes)}
          </dd>
        </div>
        <div>
          <dt className="text-xs font-bold uppercase tracking-wider text-muted">
            Koltuklar
          </dt>
          <dd className="mt-1.5 flex flex-wrap items-center gap-2 text-sm font-bold">
            <SeatDots seats={ride.seats} taken={ride.seats - left} />
            <span>
              {left} / {ride.seats} boş
            </span>
          </dd>
        </div>
      </dl>

      {showScore && (
        <details className="mt-4 rounded-2xl border border-line p-3 text-sm">
          <summary className="cursor-pointer font-bold text-ink">
            Neden bu puan?
          </summary>
          <ul className="mt-3 space-y-3">
            {item.reasons.map((reason) => (
              <li
                key={reason.key}
                className="flex items-start justify-between gap-3"
              >
                <span>
                  <span className="block font-bold text-ink">
                    {reason.label}
                  </span>
                  <span className="block text-muted">{reason.detail}</span>
                </span>
                <span className="shrink-0 font-bold text-violet">
                  {reason.points} / {reason.max}
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-muted">
            Puan, bu kurallara göre hesaplanır. Yapay zekâ kullanılmaz.
          </p>
        </details>
      )}

      <div className="mt-5 flex flex-col gap-3 border-t border-line pt-5 sm:flex-row sm:items-center sm:justify-between">
        <RideAction ride={ride} gate={gate} />
        <Link
          href={`/events/${ride.eventId}/yolculuk/${ride.id}`}
          className="inline-flex items-center justify-center rounded-full border border-line px-5 py-2.5 text-sm font-bold text-ink transition-colors hover:bg-lilac"
        >
          Detayları gör
        </Link>
      </div>
    </li>
  );
}

function EmptyRides({
  eventId,
  gate,
  following,
  going,
}: {
  eventId: string;
  gate: TicketGate;
  following: boolean;
  going: number;
}) {
  const user = useAuthUser();
  const createHref = `/events/${eventId}/yolculuk-olustur`;

  // Sol kart: arabası olan için "ilk yolculuğu sen başlat".
  let driverAction: { href: string; label: string; note?: string };
  if (!user) {
    driverAction = { href: `/giris?next=${createHref}`, label: "İlk yolculuğu başlat" };
  } else if (user.role !== "driver") {
    driverAction = {
      href: "/panel",
      label: "Sürücü rolüne geç",
      note: "Yolculuk açmak için profilinden Sürücü rolüne geçmen yeterli.",
    };
  } else if (gate !== "ok") {
    driverAction = {
      href: `/events/${eventId}#bilet`,
      label: gateLinkLabel(gate) ?? "Bilet adımına git",
      note: gateMessages.create[gate],
    };
  } else {
    driverAction = { href: createHref, label: "İlk yolculuğu başlat" };
  }

  return (
    <div className="mt-8 rounded-3xl bg-white p-6 shadow-sm ring-1 ring-black/5 sm:p-8">
      <div className="text-center">
        <TicketArt />
        <p className="mt-3 text-lg font-extrabold text-ink">Bu etkinlik için henüz yolculuk yok</p>
        <p className="mx-auto mt-1 max-w-md text-sm text-muted">
          {going > 0
            ? `${going} kişi bu etkinliğe gidiyor. İlk adımı sen at, birbirinizi burada bulun.`
            : "İlk adımı sen at: aynı etkinliğe gidenler birbirini burada bulur."}
        </p>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col rounded-2xl bg-lilac/60 p-5">
          <p className="text-xs font-extrabold uppercase tracking-wider text-violet">Arabanla mı gidiyorsun?</p>
          <p className="mt-1 font-extrabold text-ink">İlk yolculuğu sen başlat</p>
          <p className="mt-1 flex-1 text-sm text-muted">
            {driverAction.note ??
              "Boş koltuklarını paylaş, yol masrafını bölüş. Yolculuk açınca bu etkinliğe gidenlere haber veriyoruz."}
          </p>
          <Link href={driverAction.href} className={`${primaryLink} mt-4 self-start`}>
            {driverAction.label}
          </Link>
        </div>

        <div className="flex flex-col rounded-2xl bg-sea/60 p-5">
          <p className="text-xs font-extrabold uppercase tracking-wider text-mint-ink">Araban yok mu?</p>
          <p className="mt-1 font-extrabold text-ink">Yolculuk açılınca haber al</p>
          <p className="mt-1 flex-1 text-sm text-muted">
            &quot;Ben de gidiyorum&quot; de; bu etkinliğe biri yolculuk açtığında sana bildirim gelsin.
          </p>
          <div className="mt-4">
            <FavoriteButton eventId={eventId} initial={following} loggedIn={Boolean(user)} />
          </div>
        </div>
      </div>
    </div>
  );
}

export default function RideList({
  rides,
  eventId,
  gate,
  isReal = false,
  following = false,
  going = 0,
}: {
  rides: RideItem[];
  eventId: string;
  gate: TicketGate;
  isReal?: boolean;
  following?: boolean;
  going?: number;
}) {
  const [query, setQuery] = useState("");
  const [minSeats, setMinSeats] = useState("0");
  const [sort, setSort] = useState<SortKey | null>(null);
  const [destination, setDestination] = useState("");
  const [preferredTime, setPreferredTime] = useState("");

  const scored = useMemo(
    () => scoreRides(rides, { destination, preferredTime }),
    [rides, destination, preferredTime],
  );

  if (rides.length === 0) {
    return <EmptyRides eventId={eventId} gate={gate} following={following} going={going} />;
  }

  const hasPreference = destination.trim() !== "" || preferredTime !== "";
  const activeSort: SortKey = sort ?? (hasPreference ? "match" : "time");
  const showScore = activeSort === "match";
  const normalizedQuery = normalize(query.trim());
  const minSeatCount = Number(minSeats);

  const visibleRides = scored
    .filter((item) => matchesQuery(item.ride, normalizedQuery))
    .filter((item) => remainingSeats(item.ride) >= minSeatCount)
    .sort((a, b) => {
      if (activeSort === "match") {
        if (a.full !== b.full) {
          return a.full ? 1 : -1;
        }
        if (b.score !== a.score) {
          return b.score - a.score;
        }
        return (
          departureSortKey(a.ride.departureTime) -
          departureSortKey(b.ride.departureTime)
        );
      }

      if (activeSort === "cost") {
        return (
          calcSharePerPerson(a.ride.totalCost, a.ride.seats) -
          calcSharePerPerson(b.ride.totalCost, b.ride.seats)
        );
      }

      return (
        departureSortKey(a.ride.departureTime) -
        departureSortKey(b.ride.departureTime)
      );
    });

  const bestId =
    showScore && hasPreference
      ? visibleRides.find((item) => !item.full && item.score > 0)?.ride.id
      : undefined;

  return (
    <div className="mt-8">
      <div className="rounded-3xl bg-lilac/60 p-4 sm:p-5">
        <p className="text-sm font-extrabold">Sana uygun yolculuğu bul</p>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="ride-destination"
              className="text-sm font-bold text-ink"
            >
              Nereye gidiyorsun?
            </label>
            <input
              id="ride-destination"
              type="text"
              value={destination}
              onChange={(event) => setDestination(event.target.value)}
              placeholder="Örn. Kadıköy"
              autoComplete="off"
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="ride-time" className="text-sm font-bold text-ink">
              Hangi saatte çıkmak istiyorsun?{" "}
              <span className="font-normal text-muted">(isteğe bağlı)</span>
            </label>
            <input
              id="ride-time"
              type="time"
              value={preferredTime}
              onChange={(event) => setPreferredTime(event.target.value)}
              className={inputClass}
            />
          </div>
        </div>
        <p className="mt-3 text-xs text-muted">
          Puan: varış yeri en fazla 50, kalkış saati 20, kişi başı masraf 20,
          boş koltuk 10. Girmediğin tercihler puana katılmaz. Her kartta
          nedenini görebilirsin, yapay zekâ kullanılmaz.
        </p>
      </div>

      <div className="mt-5 grid gap-4 sm:grid-cols-3">
        <div>
          <label htmlFor="ride-query" className="text-sm font-bold text-ink">
            Ara (filtre)
          </label>
          <input
            id="ride-query"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Başlangıç, varış veya buluşma noktası"
            autoComplete="off"
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="ride-seats" className="text-sm font-bold text-ink">
            En az boş koltuk
          </label>
          <select
            id="ride-seats"
            value={minSeats}
            onChange={(event) => setMinSeats(event.target.value)}
            className={inputClass}
          >
            <option value="0">Tümü (dolu olanlar dahil)</option>
            {[1, 2, 3].map((count) => (
              <option key={count} value={count}>
                {count} veya daha fazla
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="ride-sort" className="text-sm font-bold text-ink">
            Sırala
          </label>
          <select
            id="ride-sort"
            value={activeSort}
            onChange={(event) => setSort(event.target.value as SortKey)}
            className={inputClass}
          >
            <option value="match">Uyum puanı (önerilen)</option>
            <option value="time">Kalkış saati (erken önce)</option>
            <option value="cost">Kişi başı masraf (düşük önce)</option>
          </select>
        </div>
      </div>

      <p aria-live="polite" className="mt-6 text-sm text-muted">
        {visibleRides.length} yolculuk gösteriliyor
        {visibleRides.length !== rides.length
          ? ` (toplam ${rides.length})`
          : ""}
      </p>

      {visibleRides.length === 0 ? (
        <div className="mt-4 rounded-3xl bg-white p-6 text-center shadow-sm ring-1 ring-black/5">
          <p className="font-bold text-ink">Sonuç bulunamadı</p>
          <p className="mt-1 text-sm text-muted">
            Aramayı veya koltuk filtresini değiştirmeyi dene.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setMinSeats("0");
            }}
            className="mt-4 text-sm font-bold text-violet hover:underline"
          >
            Filtreleri temizle
          </button>
        </div>
      ) : (
        <ul className="mt-4 space-y-5">
          {visibleRides.map((item) => (
            <RideCard
              key={item.ride.id}
              item={item}
              showScore={showScore}
              best={item.ride.id === bestId}
              gate={gate}
              isReal={isReal}
            />
          ))}
        </ul>
      )}

      <p className="mt-6 rounded-2xl bg-lilac p-4 text-sm text-muted">
        Katılmak ücretsizdir ve ödeme gerektirmez. Eventra ödeme almaz, masraf
        paylaşımı tahminidir ve sürücüyle yüz yüze ayarlanır.
      </p>
    </div>
  );
}