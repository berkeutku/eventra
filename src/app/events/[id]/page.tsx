import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import CalendarLink from "@/components/CalendarLink";
import EventCover from "@/components/EventCover";
import FavoriteButton from "@/components/FavoriteButton";
import Icon, { categoryIcon, type IconName } from "@/components/Icons";
import RideList from "@/components/RideList";
import RideRequestsSection from "@/components/RideRequestsSection";
import ShareButton from "@/components/ShareButton";
import TicketDeclarationCard from "@/components/TicketDeclarationCard";
import TicketVerificationCard from "@/components/TicketVerificationCard";
import { LinkButton } from "@/components/ui/Button";
import { cardClass } from "@/components/ui/Card";
import { pickEventImage } from "@/data/event-images";
import { categoryMeta } from "@/data/events";
import { getCurrentUser } from "@/lib/auth";
import { safeBiletimgoUrl } from "@/lib/biletimgo/normalize";
import { formatPrice, sourceLabel, venueLine } from "@/lib/event-display";
import { PartnerBadge, PartnerLogo } from "@/components/PartnerLogo";
import { rideBlockMessages, rideCreationBlockReason } from "@/lib/event-rules";
import { getEventInterest } from "@/lib/event-interest";
import { getEventById, listOtherDates } from "@/lib/events";
import { isFavorite } from "@/lib/favorites";
import { absoluteUrl } from "@/lib/site";
import { formatEventDate, formatEventTime } from "@/lib/format";
import { getRidesForEvent } from "@/lib/ride-queries";
import { calcSharePerPerson, remainingSeats } from "@/lib/ride-utils";
import { gateFor, gateLinkLabel, gateMessages } from "@/lib/ticket-gate-rules";
import { countTicketVerifications, isTicketVerified } from "@/lib/ticket-queries";

export const dynamic = "force-dynamic";

const TIME_ZONE = "Europe/Istanbul";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ yolculuk?: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const event = await getEventById(id);

  if (!event) {
    return { title: "Etkinlik bulunamadı | Eventra" };
  }

  const title = `${event.title} | Eventra`;
  const when = `${formatEventDate(event.startsAt)}, ${venueLine(event.venue, event.city)}`;
  const description = `${event.title} (${when}). Etkinliğe giden insanlarla ortak yolculuk planla, yol masrafını paylaş, eve birlikte dön.`.slice(
    0,
    200,
  );
  const path = `/events/${encodeURIComponent(event.id)}`;
  const images = event.imageUrl ? [event.imageUrl] : ["/opengraph-image"];

  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      siteName: "Eventra",
      locale: "tr_TR",
      url: path,
      title,
      description,
      images,
    },
    twitter: { card: "summary_large_image", title, description, images },
  };
}

// Takvim günü farkı (Türkiye saatine göre). Bugün 0, yarın 1, geçmiş negatif.
function daysUntil(iso: string): number {
  const toDay = (date: Date) =>
    date.toLocaleDateString("en-CA", { timeZone: TIME_ZONE });
  const toUtc = (day: string) => {
    const [year, month, date] = day.split("-").map(Number);
    return Date.UTC(year, month - 1, date);
  };

  return Math.round(
    (toUtc(toDay(new Date(iso))) - toUtc(toDay(new Date()))) / 86_400_000,
  );
}

function countdownLabel(days: number): string {
  if (days < 0) {
    return "Etkinlik tarihi geçti";
  }
  if (days === 0) {
    return "Bugün";
  }
  if (days === 1) {
    return "Yarın";
  }
  return `${days} gün sonra`;
}

function dateParts(iso: string) {
  const date = new Date(iso);

  return {
    day: date.toLocaleDateString("tr-TR", { day: "numeric", timeZone: TIME_ZONE }),
    month: date.toLocaleDateString("tr-TR", {
      month: "long",
      timeZone: TIME_ZONE,
    }),
    weekday: date.toLocaleDateString("tr-TR", {
      weekday: "long",
      timeZone: TIME_ZONE,
    }),
  };
}

const card = cardClass;

export default async function EventDetailPage({ params, searchParams }: Props) {
  const { id } = await params;
  const query = await searchParams;
  const event = await getEventById(id);

  if (!event) {
    notFound();
  }

  const user = await getCurrentUser();
  const rides = await getRidesForEvent(event.id, user?.id);
  const favorite = user ? await isFavorite(user.id, event.id) : false;
  const otherDates = await listOtherDates(event);
  const interest = await getEventInterest(event.id).catch(() => ({ going: 0, seeking: 0 }));
  const meta = categoryMeta[event.category];

  const isReal = event.source === "biletimgo";
  const now = new Date();
  const endTime = new Date(event.endsAt ?? event.startsAt).getTime();
  const ended = isReal && endTime < now.getTime();
  const notListed = isReal && event.isActive === false;
  const blocked = rideCreationBlockReason(event, now);
  const ticketHref =
    isReal && event.ticketUrl ? safeBiletimgoUrl(event.ticketUrl) : null;
  const price = formatPrice(event.priceText);
  const noTickets = price.soldOut;
  const provider = sourceLabel(event.source);
  const verified = user ? await isTicketVerified(user.id, event.id) : false;
  const verifiedTotal = await countTicketVerifications(event.id);
  const gate = gateFor(event, verified);
  const gateLink = gateLinkLabel(gate);
  const showCreate = !blocked && (!user || gate === "ok");
  const imageSrc =
    event.imageUrl ?? pickEventImage(event.category, event.id, event.title)?.src;

  // Arama motorları için etkinlik bilgisi (yalnızca gerçek etkinliklerde; örnek etkinlikler kurgusal).
  const jsonLd = isReal
    ? {
        "@context": "https://schema.org",
        "@type": "Event",
        name: event.title,
        startDate: event.startsAt,
        ...(event.endsAt ? { endDate: event.endsAt } : {}),
        eventStatus: "https://schema.org/EventScheduled",
        eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
        url: absoluteUrl(`/events/${encodeURIComponent(event.id)}`),
        ...(event.imageUrl ? { image: [event.imageUrl] } : {}),
        description: event.description.slice(0, 500),
        location: {
          "@type": "Place",
          name: event.venue,
          address: {
            "@type": "PostalAddress",
            ...(event.address ? { streetAddress: event.address } : {}),
            addressLocality: event.city,
            addressCountry: "TR",
          },
        },
        ...(event.organizer
          ? { organizer: { "@type": "Organization", name: event.organizer } }
          : {}),
        ...(ticketHref
          ? {
              offers: {
                "@type": "Offer",
                url: ticketHref,
                availability: noTickets
                  ? "https://schema.org/SoldOut"
                  : "https://schema.org/InStock",
              },
            }
          : {}),
      }
    : null;

  const openSeats = rides.reduce((sum, ride) => sum + remainingSeats(ride), 0);
  const shares = rides.map((ride) =>
    calcSharePerPerson(ride.totalCost, ride.seats),
  );
  const lowestShare = shares.length > 0 ? Math.min(...shares) : null;

  const stats: { label: string; value: string }[] = [
    { label: "Etkinliğe kalan", value: countdownLabel(daysUntil(event.startsAt)) },
    { label: "Açık yolculuk", value: String(rides.length) },
    { label: "Toplam boş koltuk", value: String(openSeats) },
    {
      label: "En düşük kişi başı (tahmini)",
      value: lowestShare === null ? "—" : `${lowestShare} TL`,
    },
  ];

  const parts = dateParts(event.startsAt);
  const startDate = formatEventDate(event.startsAt);
  const endDate = event.endsAt ? formatEventDate(event.endsAt) : null;
  const dateValue =
    endDate && endDate !== startDate ? `${startDate} – ${endDate}` : startDate;
  const timeValue = event.endsAt
    ? `${formatEventTime(event.startsAt)} – ${formatEventTime(event.endsAt)}`
    : formatEventTime(event.startsAt);

  const details: { label: string; value: string; icon: IconName }[] = [
    { label: "Tarih", value: dateValue, icon: "calendar" },
    { label: "Saat", value: timeValue, icon: "clock" },
    { label: "Mekan", value: venueLine(event.venue, event.city), icon: "pin" },
  ];

  if (isReal && event.address) {
    details.push({ label: "Adres", value: event.address, icon: "map" });
  }

  if (isReal && event.organizer) {
    details.push({ label: "Organizatör", value: event.organizer, icon: "user" });
  }

  return (
    <main>
      {jsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
          }}
        />
      )}
      <section className={`relative overflow-hidden text-white ${meta.gradient}`}>
        <EventCover
          category={event.category}
          src={imageSrc}
          priority
          sizes="100vw"
          className="absolute inset-0 h-full w-full"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-linear-to-t from-black/70 via-black/30 to-black/10"
        />
        <div className="relative mx-auto max-w-4xl px-6 pb-10 pt-8 sm:pb-14 sm:pt-12">
          <Link
            href="/events"
            className="inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-2 text-sm font-bold backdrop-blur hover:bg-white/25"
          >
            &larr; Tüm etkinlikler
          </Link>
          <div className="mt-14 sm:mt-24">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 text-xs font-bold text-ink">
                <span className={meta.accent}>
                  <Icon
                    name={categoryIcon[event.category]}
                    className="h-3.5 w-3.5"
                  />
                </span>
                {meta.label}
              </span>
              {isReal ? (
                <PartnerBadge partner="biletimgo" size="md" />
              ) : (
                <span className="-rotate-2 rounded-lg bg-sun px-3 py-1.5 text-xs font-bold text-[#412402]">
                  {provider}
                </span>
              )}
            </div>
            <h1 className="mt-4 text-3xl font-extrabold leading-tight tracking-tight sm:text-6xl">
              {event.title}
            </h1>
            {interest.going > 0 || rides.length > 0 ? (
              <p className="mt-5 flex flex-wrap items-center gap-2 text-sm font-bold">
                {interest.going > 0 && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3.5 py-1.5 text-ink shadow-sm">
                    <Icon name="users" className="h-4 w-4 text-violet" />
                    {interest.going} kişi gidiyor
                  </span>
                )}
                {rides.length > 0 && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3.5 py-1.5 text-ink shadow-sm">
                    <Icon name="car" className="h-4 w-4 text-mint-ink" />
                    {rides.length} açık yolculuk
                  </span>
                )}
                {interest.seeking > 0 && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3.5 py-1.5 text-coral-ink shadow-sm">
                    {interest.seeking} kişi yolculuk arıyor
                  </span>
                )}
              </p>
            ) : null}
          </div>
        </div>
      </section>

      <section className="px-6 py-10 sm:py-14">
        <div className="mx-auto max-w-4xl space-y-6">
          {query.yolculuk === "olusturuldu" && (
            <div
              role="status"
              className="flex items-center gap-3 rounded-2xl bg-sea p-4 font-bold text-mint-ink"
            >
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-mint text-night">
                <Icon name="check" className="h-4 w-4" />
              </span>
              Yolculuğun oluşturuldu ve aşağıdaki listede görünüyor.
            </div>
          )}

          {notListed && (
            <div
              role="status"
              className="rounded-2xl bg-peach p-4 text-sm font-medium text-coral-ink"
            >
              Bu etkinlik artık biletimGO&apos;da listelenmiyor. Satış
              kapanmış, biletler tükenmiş ya da etkinlik sona ermiş olabilir.
              Mevcut yolculuklar aşağıda görünmeye devam eder.
            </div>
          )}

          {ended && !notListed && (
            <div
              role="status"
              className="rounded-2xl bg-lilac p-4 text-sm font-medium text-ink"
            >
              Bu etkinlik sona erdi.
            </div>
          )}

          <div className="relative overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-black/5 sm:flex">
            <div
              className={`flex items-center gap-4 p-6 text-white sm:w-44 sm:shrink-0 sm:flex-col sm:justify-center sm:gap-1 sm:text-center ${meta.gradient}`}
            >
              <span className="text-5xl font-extrabold leading-none">
                {parts.day}
              </span>
              <span className="text-lg font-bold">{parts.month}</span>
              <span className="text-sm text-white/85">{parts.weekday}</span>
            </div>

            <div className="relative flex-1 border-t-2 border-dashed border-violet/25 p-6 sm:border-l-2 sm:border-t-0 sm:p-8">
              <span
                aria-hidden="true"
                className="absolute -left-3 -top-3 h-6 w-6 rounded-full bg-surface"
              />
              <span
                aria-hidden="true"
                className="absolute -right-3 -top-3 h-6 w-6 rounded-full bg-surface sm:-bottom-3 sm:-left-3 sm:right-auto sm:top-auto"
              />

              <dl className="grid gap-5 sm:grid-cols-2">
                {details.map((item) => (
                  <div key={item.label} className="flex items-start gap-3">
                    <span
                      className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${meta.soft} ${meta.accent}`}
                    >
                      <Icon name={item.icon} className="h-5 w-5" />
                    </span>
                    <div className="min-w-0">
                      <dt className="text-xs font-bold uppercase tracking-wider text-muted">
                        {item.label}
                      </dt>
                      <dd className="mt-0.5 break-words font-bold text-ink">
                        {item.value}
                      </dd>
                    </div>
                  </div>
                ))}
              </dl>

              <p className="mt-6 whitespace-pre-line leading-relaxed text-muted">
                {event.description}
              </p>
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <ShareButton title={event.title} />
                <CalendarLink eventId={event.id} />
                <FavoriteButton
                  eventId={event.id}
                  initial={favorite}
                  loggedIn={Boolean(user)}
                />
              </div>
            </div>
          </div>

          {otherDates.length > 0 && (
            <div className={card}>
              <h2 className="text-2xl font-extrabold tracking-tight">Diğer tarihler</h2>
              <p className="mt-2 text-muted">
                Bu etkinlik başka günlerde de var. Hangi gün gideceksen o tarihi seç;
                yolculuklar her tarih için ayrı listelenir.
              </p>
              <ul className="mt-5 grid gap-3 sm:grid-cols-2">
                {otherDates.map((other) => {
                  const otherParts = dateParts(other.startsAt);

                  return (
                    <li key={other.id}>
                      <Link
                        href={`/events/${other.id}`}
                        className="flex items-center gap-4 rounded-2xl bg-surface p-3 transition-colors hover:bg-lilac"
                      >
                        <span className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-xl bg-white text-violet ring-1 ring-line">
                          <span className="text-xl font-extrabold leading-none">
                            {otherParts.day}
                          </span>
                          <span className="text-[11px] font-bold">
                            {otherParts.month.slice(0, 3)}
                          </span>
                        </span>
                        <span className="min-w-0">
                          <span className="block font-bold capitalize text-ink">
                            {otherParts.weekday} · {formatEventTime(other.startsAt)}
                          </span>
                          <span className="block truncate text-sm text-muted">
                            {venueLine(other.venue, other.city)}
                          </span>
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          {isReal && (
            <div className={card}>
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-2xl font-extrabold tracking-tight">Bilet</h2>
                <PartnerLogo partner="biletimgo" className="h-6 w-auto" />
              </div>
              {price.text && (
                <p className="mt-3 text-ink">
                  Fiyat: <strong>{price.text}</strong>{" "}
                  <span className="text-sm text-muted">
                    (güncel fiyat ve kategoriler için {provider} sayfasına bak)
                  </span>
                </p>
              )}
              <div className="mt-5">
                {ticketHref && !noTickets ? (
                  <a
                    href={ticketHref}
                    target="_blank"
                    rel="noopener noreferrer sponsored"
                    className="inline-flex items-center gap-2 rounded-full bg-violet px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-sky"
                  >
                    Bileti {provider}&apos;da gör
                    <Icon name="arrow" className="h-4 w-4" />
                  </a>
                ) : (
                  <p className="text-sm font-bold text-ink">
                    Şu an {provider}&apos;da satışta bilet görünmüyor.
                  </p>
                )}
              </div>
              <p className="mt-4 text-xs leading-relaxed text-muted">
                Eventra bilet satmaz, satış biletimGO üzerinden yapılır. Bu
                bağlantı Eventra&apos;nın biletimGO iş ortaklığına ait takip
                bilgisi içerir. Etkinlik bilgileri biletimGO&apos;dan alınır,
                fiyat ve bilet durumu değişebilir.
              </p>
            </div>
          )}

          <div className={card}>
            <div className="flex flex-wrap items-center justify-between gap-4">
              <h2 className="text-2xl font-extrabold tracking-tight">
                Ortak yolculuklar
              </h2>
              {showCreate ? (
                <LinkButton href={`/events/${event.id}/yolculuk-olustur`}>
                  <Icon name="car" className="h-4 w-4" />
                  Yolculuk oluştur
                </LinkButton>
              ) : null}
            </div>
            <p className="mt-2 text-muted">
              {isReal
                ? "Bu etkinliğe giden sürücülerin paylaştığı yolculuklar. Yolculuk oluşturmak ve katılmak için bu etkinliğe biletin olduğunu onaylaman gerekir."
                : "Bu etkinliğe giden sürücülerin paylaştığı yolculuklar. Yolculuk oluşturmak ve katılmak için etkinliğin biletini doğrulamış olmalısın."}
            </p>
            {interest.going > 0 || interest.seeking > 0 ? (
              <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl bg-sun/15 p-4 text-sm text-ink">
                <span className="inline-flex items-center gap-2 font-bold">
                  <Icon name="users" className="h-4 w-4 text-violet" />
                  {interest.going > 0
                    ? `${interest.going} kişi bu etkinliğe gidiyor`
                    : "Bu etkinliğe gidenler yolculuk arıyor"}
                </span>
                {interest.seeking > 0 && (
                  <span className="font-bold text-coral-ink">
                    {interest.seeking} kişi dönüş için yolculuk arıyor
                  </span>
                )}
                {interest.seeking > 0 && user?.role === "driver" && !blocked && (
                  <span className="text-muted">
                    Yolculuk açarsan onlara hemen haber veriyoruz.
                  </span>
                )}
              </div>
            ) : null}
            {blocked ? (
              <p className="mt-4 rounded-2xl bg-surface p-4 text-sm text-muted">
                {rideBlockMessages[blocked]}
              </p>
            ) : user && gate !== "ok" ? (
              <p className="mt-4 rounded-2xl bg-lilac p-4 text-sm text-ink">
                {gateMessages.create[gate]}{" "}
                {gateLink && (
                  <a href="#bilet" className="font-bold text-violet hover:underline">
                    {gateLink} &darr;
                  </a>
                )}
              </p>
            ) : null}

            <dl className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {stats.map((stat) => (
                <div key={stat.label} className="rounded-2xl bg-surface p-4">
                  <dt className="text-xs font-bold uppercase tracking-wider text-muted">
                    {stat.label}
                  </dt>
                  <dd className="mt-1 text-xl font-extrabold tracking-tight text-ink">
                    {stat.value}
                  </dd>
                </div>
              ))}
            </dl>

            {isReal && !blocked && (
              <div id="bilet">
                <TicketDeclarationCard
                  eventId={event.id}
                  declared={verified}
                  declaredTotal={verifiedTotal}
                  createHref={
                    showCreate ? `/events/${event.id}/yolculuk-olustur` : null
                  }
                  ticketHref={ticketHref && !noTickets ? ticketHref : null}
                />
              </div>
            )}
            {!isReal && (
              <div id="bilet">
                <TicketVerificationCard
                  eventId={event.id}
                  verified={verified}
                  verifiedTotal={verifiedTotal}
                  createHref={
                    showCreate ? `/events/${event.id}/yolculuk-olustur` : null
                  }
                />
              </div>
            )}
            <RideList
              rides={rides}
              eventId={event.id}
              gate={gate}
              isReal={isReal}
              following={favorite}
              going={interest.going}
            />
            <RideRequestsSection eventId={event.id} user={user} gate={gate} blocked={Boolean(blocked)} />
          </div>
        </div>
      </section>
    </main>
  );
}