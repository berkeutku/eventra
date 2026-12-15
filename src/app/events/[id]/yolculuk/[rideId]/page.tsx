import { cache } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Avatar from "@/components/Avatar";
import DriverRating from "@/components/DriverRating";
import { GenderChip, PolicyBadge } from "@/components/GenderUi";
import EventCover from "@/components/EventCover";
import Icon, { categoryIcon } from "@/components/Icons";
import JoinCelebration from "@/components/JoinCelebration";
import JoinRideButton from "@/components/JoinRideButton";
import RideChatSection from "@/components/RideChatSection";
import RideDayPanel from "@/components/RideDayPanel";
import RideFeedback from "@/components/RideFeedback";
import RideRouteCard from "@/components/RideRouteCard";
import SafetyTips from "@/components/SafetyTips";
import ShareButton from "@/components/ShareButton";
import { LinkButton } from "@/components/ui/Button";
import { cardClass } from "@/components/ui/Card";
import VerifiedBadge from "@/components/VerifiedBadge";
import { pickEventImage } from "@/data/event-images";
import { categoryMeta } from "@/data/events";
import { getCurrentUser, type AuthUser } from "@/lib/auth";
import { joinPolicyMessage } from "@/lib/gender-rules";
import { getEventById } from "@/lib/events";
import { formatEventDate, formatEventTime } from "@/lib/format";
import { leaveRideAction } from "@/lib/ride-actions";
import { getRideDayState } from "@/lib/ride-day";
import { getRideDetail, type RideDetail } from "@/lib/ride-queries";
import {
  calcArrival,
  calcSharePerPerson,
  remainingSeats,
} from "@/lib/ride-utils";
import { absoluteUrl } from "@/lib/site";
import { hasVerifiedTicket } from "@/lib/ticket-gate";
import {
  gateFor,
  gateLinkLabel,
  gateMessages,
  type TicketGate,
} from "@/lib/ticket-gate-rules";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ id: string; rideId: string }>;
  searchParams: Promise<{ yeni?: string | string[] }>;
};

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const loadPage = cache(async (eventId: string, rideId: string) => {
  if (!UUID_PATTERN.test(rideId)) {
    return null;
  }

  const event = await getEventById(eventId);

  if (!event) {
    return null;
  }

  const user = await getCurrentUser();
  const ride = await getRideDetail(rideId, user?.id);

  if (!ride || ride.eventId !== event.id) {
    return null;
  }

  return { event, ride, user };
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id, rideId } = await params;
  const data = await loadPage(id, rideId);

  if (!data) {
    return { title: "Yolculuk bulunamadı | Eventra" };
  }

  const { event, ride } = data;
  const perPerson = calcSharePerPerson(ride.totalCost, ride.seats);
  const title = `${ride.origin} → ${ride.destination} | Eventra`;
  // Sürücü adı gibi kişisel bilgiler önizlemeye yazılmaz.
  const description = `${event.title} etkinliğine ortak yolculuk: ${ride.origin} → ${ride.destination}, kalkış ${ride.departureTime.slice(0, 5)}. ${remainingSeats(ride)} boş koltuk, yolculuk dolunca kişi başı yaklaşık ${perPerson} TL.`;
  const images = event.imageUrl ? [event.imageUrl] : ["/opengraph-image"];

  return {
    title,
    description,
    openGraph: {
      type: "website",
      siteName: "Eventra",
      locale: "tr_TR",
      title,
      description,
      images,
    },
    twitter: { card: "summary_large_image", title, description, images },
  };
}

function ActionArea({
  ride,
  user,
  gate,
}: {
  ride: RideDetail;
  user: AuthUser | null;
  gate: TicketGate;
}) {
  if (!user) {
    return (
      <LinkButton
        href={`/giris?next=/events/${ride.eventId}/yolculuk/${ride.id}`}
      >
        Katılmak için giriş yap
      </LinkButton>
    );
  }

  if (ride.isOwn) {
    return (
      <span className="inline-block rounded-full bg-lilac px-4 py-2 text-sm font-bold text-violet">
        Bu senin yolculuğun
      </span>
    );
  }

  if (ride.joined) {
    return (
      <div className="flex flex-wrap items-center gap-3">
        <span className="inline-flex items-center gap-2 rounded-full bg-sea px-4 py-2 text-sm font-bold text-mint-ink">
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
            className="rounded-full border border-line px-4 py-2 text-sm font-bold text-ink hover:bg-lilac"
          >
            Yolculuktan ayrıl
          </button>
        </form>
      </div>
    );
  }

  if (user.role !== "passenger") {
    return (
      <p className="text-sm text-muted">
        Yolculuğa katılmak için Yolcu rolünde bir hesap gerekir. Rolünü
        profilindeki anahtardan değiştirebilirsin.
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

  if (remainingSeats(ride) === 0) {
    return (
      <span className="inline-block rounded-full bg-peach px-4 py-2 text-sm font-bold text-coral-ink">
        Yolculuk dolu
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

function SeatDots({ seats, taken }: { seats: number; taken: number }) {
  return (
    <div
      className="flex flex-wrap items-center gap-2"
      role="img"
      aria-label={`${seats} koltuğun ${taken} tanesi dolu`}
    >
      {Array.from({ length: seats }, (_, index) => (
        <span
          key={index}
          className={`grid h-9 w-9 place-items-center rounded-full text-xs font-extrabold ${
            index < taken
              ? "bg-violet text-white"
              : "border-2 border-dashed border-violet/40 text-violet/60"
          }`}
        >
          {index < taken ? index + 1 : ""}
        </span>
      ))}
    </div>
  );
}

function StickyJoinBar({
  ride,
  user,
  gate,
}: {
  ride: RideDetail;
  user: AuthUser | null;
  gate: TicketGate;
}) {
  const shell =
    "fixed inset-x-0 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-30 border-t border-line bg-white/95 px-4 py-3 shadow-[0_-8px_24px_rgba(108,77,255,0.12)] backdrop-blur sm:hidden";

  if (!user) {
    return (
      <div className={shell}>
        <LinkButton
          href={"/giris?next=/events/" + ride.eventId + "/yolculuk/" + ride.id}
          className="w-full"
        >
          Katılmak için giriş yap
        </LinkButton>
      </div>
    );
  }

  if (
    ride.isOwn ||
    ride.joined ||
    user.role !== "passenger" ||
    remainingSeats(ride) === 0
  ) {
    return null;
  }

  if (joinPolicyMessage(ride.genderPolicy ?? "mixed", user.gender)) {
    return null;
  }

  if (gate === "verify_required" || gate === "declare_required") {
    return (
      <div className={shell}>
        <LinkButton
          href={"/events/" + ride.eventId + "#bilet"}
          className="w-full"
        >
          {gate === "declare_required"
            ? "Katılmak için biletin olduğunu onayla"
            : "Katılmak için bileti doğrula"}
        </LinkButton>
      </div>
    );
  }

  if (gate !== "ok") {
    return null;
  }

  const shareAfter = calcSharePerPerson(ride.totalCost, ride.passengerCount + 1);

  return (
    <div className={shell}>
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-lg font-extrabold leading-tight text-violet">
            ~{shareAfter} TL
          </p>
          <p className="text-xs text-muted">
            katılınca kişi başı · {remainingSeats(ride)} boş koltuk
          </p>
        </div>
        <JoinRideButton rideId={ride.id} />
      </div>
    </div>
  );
}

const card = cardClass;

export default async function RideDetailPage({ params, searchParams }: Props) {
  const { id, rideId } = await params;
  const { yeni } = await searchParams;
  const data = await loadPage(id, rideId);

  if (!data) {
    notFound();
  }

  const { event, ride, user } = data;
  const meta = categoryMeta[event.category];
  const imageSrc =
    event.imageUrl ?? pickEventImage(event.category, event.id, event.title)?.src;

  const verified = user ? await hasVerifiedTicket(user.id, event.id) : false;
  const isReal = event.source === "biletimgo";
  const gate = gateFor(event, verified);

  const dayState =
    user && (ride.isOwn || ride.joined) ? await getRideDayState(ride.id) : null;

  const left = remainingSeats(ride);
  const peopleNow = ride.passengerCount + 1;
  const shareNow = calcSharePerPerson(ride.totalCost, ride.passengerCount);
  const shareFull = calcSharePerPerson(ride.totalCost, ride.seats);
  const arrival = calcArrival(ride.departureTime, ride.durationMinutes);

  const participant = Boolean(user && (ride.isOwn || ride.joined));
  const justCreated = yeni === "1" && ride.isOwn;
  const shareText = `${event.title} için ${ride.origin} → ${ride.destination} yolculuğu açtım, kalkış ${ride.departureTime.slice(0, 5)}. ${left} boş koltuk var, yol masrafını paylaşalım:`;
  const shareUrl = absoluteUrl(`/events/${encodeURIComponent(event.id)}/yolculuk/${ride.id}`);
  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(`${shareText} ${shareUrl}`)}`;
  const extras = (
    <>
      <RideChatSection rideId={ride.id} />
      {dayState && (
        <RideDayPanel
          rideId={ride.id}
          isDriver={ride.isOwn}
          status={dayState.status}
          vehicle={dayState.vehicle}
          windowOpen={dayState.windowOpen}
        />
      )}
      <RideFeedback rideId={ride.id} />
      <SafetyTips />
    </>
  );

  return (
    <main>
      <JoinCelebration joined={Boolean(ride.joined)} />

      <section className={`relative overflow-hidden text-white ${meta.gradient}`}>
        <EventCover
          src={imageSrc}
          priority
          sizes="100vw"
          category={event.category}
          className="absolute inset-0 h-full w-full"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-linear-to-t from-black/70 via-black/30 to-black/10"
        />
        <div className="relative mx-auto max-w-4xl px-6 pb-10 pt-8 sm:pb-14 sm:pt-12">
          <Link
            href={`/events/${event.id}`}
            className="inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-2 text-sm font-bold backdrop-blur hover:bg-white/25"
          >
            &larr; {event.title}
          </Link>
          <div className="mt-8 sm:mt-16">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 text-xs font-bold text-ink">
              <span className={meta.accent}>
                <Icon
                  name={categoryIcon[event.category]}
                  className="h-3.5 w-3.5"
                />
              </span>
              {formatEventDate(event.startsAt)} ·{" "}
              {formatEventTime(event.startsAt)}
            </span>
            <h1 className="mt-4 text-3xl font-extrabold leading-tight tracking-tight sm:text-5xl">
              {ride.origin} → {ride.destination}
            </h1>
            <p className="mt-2 flex flex-wrap items-center gap-2 text-white/85">
              Sürücü:
              {ride.driverId ? (
                <Link
                  href={`/profil/${ride.driverId}`}
                  className="inline-flex items-center gap-2 font-bold text-white hover:underline"
                >
                  <Avatar
                    userId={ride.driverId}
                    name={ride.driverName}
                    version={ride.driverAvatarV}
                    size={28}
                    className="ring-2 ring-white/70"
                  />
                  {ride.driverName}
                </Link>
              ) : (
                ride.driverName
              )}
              <GenderChip gender={ride.driverGender} />
              {ride.driverVerified && <VerifiedBadge declared={isReal} />}
              <DriverRating
                rating={ride.driverRating}
                count={ride.driverRatingCount}
                trips={ride.driverTripCount}
                tone="light"
              />
            </p>
            <PolicyBadge policy={ride.genderPolicy} className="mt-3" />
          </div>
        </div>
      </section>

      <section className="px-6 pb-28 pt-10 sm:py-14">
        <div className="mx-auto max-w-4xl space-y-6">
          {justCreated && (
            <div
              role="status"
              className="rounded-3xl bg-night p-6 text-white shadow-lg sm:p-8"
            >
              <p className="flex items-center gap-3 text-lg font-extrabold">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-mint text-night">
                  <Icon name="check" className="h-5 w-5" />
                </span>
                Yolculuğun yayında!
              </p>
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-white/80">
                Koltukların daha hızlı dolması için bağlantıyı arkadaşlarınla ve
                etkinliğe gidecek WhatsApp gruplarıyla paylaş. Bu etkinliği
                favorileyen ve bileti olan Eventra kullanıcılarına da haber verdik.
              </p>
              <div className="mt-5 flex flex-wrap gap-3">
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-full bg-[#25D366] px-5 py-2.5 text-sm font-bold text-night transition-transform hover:-translate-y-0.5"
                >
                  WhatsApp&apos;ta paylaş
                </a>
                <ShareButton
                  title={`${ride.origin} → ${ride.destination} | Eventra`}
                  text={shareText}
                  label="Diğer uygulamalar / bağlantıyı kopyala"
                  className="inline-flex items-center justify-center rounded-full bg-white/15 px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-white/25"
                />
              </div>
            </div>
          )}
          {participant && extras}

          <div className={card}>
            <h2 className="text-2xl font-extrabold tracking-tight">Güzergâh</h2>

            <div className="mt-6 flex gap-4">
              <div className="flex flex-col items-center pt-1.5">
                <span className="h-3.5 w-3.5 rounded-full bg-violet" />
                <span className="my-1.5 w-px flex-1 border-l-2 border-dashed border-violet/40" />
                <span className="h-3.5 w-3.5 rounded-full bg-mint" />
              </div>
              <div className="flex flex-1 flex-col gap-8">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-muted">
                    Buluşma noktası
                  </p>
                  <p className="mt-1 text-lg font-extrabold">
                    {ride.meetingPoint}
                  </p>
                  <p className="mt-1 flex items-center gap-2 text-sm text-muted">
                    <Icon name="clock" className="h-4 w-4" />
                    Kalkış {ride.departureTime} · Başlangıç: {ride.origin}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-muted">
                    Varış noktası
                  </p>
                  <p className="mt-1 text-lg font-extrabold">
                    {ride.destination}
                  </p>
                  <p className="mt-1 flex items-center gap-2 text-sm text-muted">
                    <Icon name="clock" className="h-4 w-4" />
                    Tahmini varış {arrival} · yaklaşık {ride.durationMinutes}{" "}
                    dakika
                  </p>
                </div>
              </div>
            </div>
          </div>

          <RideRouteCard rideId={ride.id} origin={ride.origin} meetingPoint={ride.meetingPoint} destination={ride.destination} durationMinutes={ride.durationMinutes} passengerCount={ride.passengerCount} isReal={isReal} />

          <div className={card}>
            <h2 className="text-2xl font-extrabold tracking-tight">
              Masraf paylaşımı
            </h2>

            <dl className="mt-6 grid gap-4 sm:grid-cols-3">
              <div className="rounded-2xl bg-surface p-5">
                <dt className="text-xs font-bold uppercase tracking-wider text-muted">
                  Toplam yol masrafı
                </dt>
                <dd className="mt-1 text-2xl font-extrabold">
                  {ride.totalCost} TL
                </dd>
              </div>
              <div className="rounded-2xl bg-lilac p-5">
                <dt className="text-xs font-bold uppercase tracking-wider text-muted">
                  Şu an kişi başı
                </dt>
                <dd className="mt-1 text-2xl font-extrabold text-violet">
                  {shareNow} TL
                </dd>
                <p className="mt-1 text-xs text-muted">
                  {peopleNow} kişi (sürücü dahil)
                </p>
              </div>
              <div className="rounded-2xl bg-sea p-5">
                <dt className="text-xs font-bold uppercase tracking-wider text-muted">
                  Yolculuk dolunca
                </dt>
                <dd className="mt-1 text-2xl font-extrabold text-mint-ink">
                  {shareFull} TL
                </dd>
                <p className="mt-1 text-xs text-muted">
                  {ride.seats + 1} kişi (sürücü dahil)
                </p>
              </div>
            </dl>

            <p className="mt-4 text-sm text-muted">
              Yol masrafı sürücü dahil herkese eşit bölünür. Kişi başı tutar,
              yolculuğa katılan kişi sayısı arttıkça düşer. Bu yalnızca bir
              tahmindir, Eventra ödeme almaz.
            </p>
          </div>

          <div className={card}>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-2xl font-extrabold tracking-tight">
                Koltuklar ve yolcular
              </h2>
              <p className="text-sm font-bold text-ink">
                {left} / {ride.seats} koltuk boş
              </p>
            </div>

            <div className="mt-5">
              <SeatDots seats={ride.seats} taken={ride.passengerCount} />
            </div>

            <div className="mt-6">
              {ride.passengers === null ? (
                <p className="rounded-2xl bg-surface p-4 text-sm text-muted">
                  {ride.passengerCount} yolcu katıldı. Yolcu adları gizlilik
                  için yalnızca sürücüye ve yolculuğa katılanlara gösterilir.
                </p>
              ) : ride.passengers.length === 0 ? (
                <p className="rounded-2xl bg-surface p-4 text-sm text-muted">
                  Henüz yolcu katılmadı. İlk katılan sen olabilirsin, biri
                  katıldığında adı burada görünecek.
                </p>
              ) : (
                <ul className="space-y-3">
                  {ride.passengers.map((passenger, index) => (
                    <li
                      key={`${passenger.name}-${index}`}
                      className="flex items-center gap-3"
                    >
                      <span className="grid h-10 w-10 place-items-center rounded-full bg-lilac font-bold text-violet">
                        {passenger.name
                          .trim()
                          .charAt(0)
                          .toLocaleUpperCase("tr-TR")}
                      </span>
                      <span className="flex flex-wrap items-center gap-2 font-bold">
                        {passenger.name}
                        {passenger.verified && <VerifiedBadge declared={isReal} />}
                        <GenderChip gender={passenger.gender} />
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="mt-6 border-t border-line pt-6">
              <ActionArea ride={ride} user={user} gate={gate} />
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-line pt-6">
              <ShareButton
                title={`${ride.origin} → ${ride.destination} | Eventra`}
                text={`${event.title} etkinliğine birlikte gidelim, yol masrafını paylaşırız.`}
                label="Yolculuğu arkadaşına gönder"
              />
              <p className="text-sm text-muted">
                Aynı etkinliğe giden birini bul, kişi başı masraf düşsün.
              </p>
            </div>
          </div>

          {!participant && extras}
        </div>
      </section>

      <StickyJoinBar ride={ride} user={user} gate={gate} />
    </main>
  );
}