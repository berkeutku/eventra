import type { Metadata } from "next";
import Link from "next/link";
import CategoryChips from "@/components/CategoryChips";
import EventCard from "@/components/EventCard";
import EventFilters from "@/components/EventFilters";
import Icon from "@/components/Icons";
import { PartnerLogo } from "@/components/PartnerLogo";
import RememberCity from "@/components/RememberCity";
import { categoryMeta, type EventCategory } from "@/data/events";
import { getShowRealEvents } from "@/lib/app-settings";
import { getCurrentUser } from "@/lib/auth";
import { getCityPreference } from "@/lib/city-preference";
import { ALL_CITIES } from "@/lib/city-preference-rules";
import {
  eventsHref,
  parseDay,
  parseWhen,
  upcomingDays,
  type FilterState,
} from "@/lib/event-filter-rules";
import {
  countByCategory,
  countByDay,
  listCities,
  listEvents,
  type SourceFilter,
} from "@/lib/events";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Etkinlikler | Eventra",
  description: "Yaklaşan etkinlikleri keşfet ve ortak yolculuk planla.",
};

type Param = string | string[] | undefined;

type Props = {
  searchParams: Promise<Record<string, Param>>;
};

const DAY_STRIP = 14;

function first(value: Param): string {
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

export default async function EventsPage({ searchParams }: Props) {
  const params = await searchParams;
  const realEnabled = await getShowRealEvents();

  const category = (Object.keys(categoryMeta) as EventCategory[]).find(
    (item) => item === first(params.kategori),
  );
  const cityRaw = first(params.sehir);
  // Adreste şehir yoksa son seçim ya da profildeki şehir kullanılır; "tum" açıkça tüm şehirler demektir.
  const explicitCity = /^[a-z0-9-]{1,40}$/.test(cityRaw) ? cityRaw : "";
  const preference = explicitCity
    ? null
    : await getCityPreference((await getCurrentUser())?.id);
  const preferredKey =
    preference?.key && preference.key !== ALL_CITIES ? preference.key : "";
  const query = first(params.q).trim().slice(0, 80);
  const sourceRaw = first(params.kaynak);
  const source: SourceFilter =
    realEnabled && (sourceRaw === "real" || sourceRaw === "demo")
      ? sourceRaw
      : "all";

  // Özel tarih: geçerli bir başlangıç günü yoksa tarih filtresi uygulanmaz.
  const bas = parseDay(first(params.bas));
  const bit = bas ? parseDay(first(params.bit)) : null;
  const parsedWhen = parseWhen(first(params.tarih));
  const when = parsedWhen === "custom" && !bas ? "all" : parsedWhen;

  const pageRaw = Number.parseInt(first(params.sayfa), 10);
  const page = Number.isFinite(pageRaw) && pageRaw > 0 ? pageRaw : 1;

  const baseFilters = {
    category,
    query: query || undefined,
    source,
    when,
    from: when === "custom" ? (bas ?? undefined) : undefined,
    to: when === "custom" ? (bit ?? undefined) : undefined,
  };

  // Şehir seçenekleri şehir filtresinden bağımsızdır; tercih edilen şehirde etkinlik varsa uygulanır.
  const cities = await listCities(baseFilters);
  const autoCity =
    preferredKey && cities.some((city) => city.key === preferredKey && city.total > 0)
      ? preferredKey
      : "";
  const cityKey =
    explicitCity && explicitCity !== ALL_CITIES ? explicitCity : autoCity;
  const filters = { ...baseFilters, cityKey: cityKey || undefined };
  const autoCityName = autoCity
    ? cities.find((city) => city.key === autoCity)?.name ?? null
    : null;

  const state: FilterState = {
    q: query || undefined,
    kategori: category,
    sehir: explicitCity === ALL_CITIES ? ALL_CITIES : cityKey || undefined,
    kaynak: source !== "all" ? source : undefined,
    tarih: when !== "all" ? when : undefined,
    bas: when === "custom" ? (bas ?? undefined) : undefined,
    bit: when === "custom" ? (bit ?? undefined) : undefined,
  };

  const [result, counts, dayCounts] = await Promise.all([
    listEvents({ ...filters, page }),
    countByCategory(filters),
    countByDay(filters, DAY_STRIP),
  ]);

  const navButton =
    "rounded-full border border-line bg-white px-5 py-2.5 text-sm font-bold text-ink transition-colors hover:bg-lilac";

  return (
    <main className="px-6 py-10 sm:py-20">
      <div className="mx-auto max-w-6xl">
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-6xl">
          Bugün hangi etkinliğe gidiyoruz?
        </h1>
        <p className="mt-4 max-w-xl text-lg text-muted">
          Katılacağın etkinliği seç, aynı yöne gidenlerle yolculuk planla.
        </p>
        <Link
          href="/aktiviteler"
          className="mt-3 inline-flex items-center gap-1.5 text-sm font-bold text-violet hover:underline"
        >
          Gezilecek yer mi arıyorsun?
          <PartnerLogo partner="biletcom" className="h-4 w-auto" />
          aktivitelerine bak
          <Icon name="arrow" className="h-4 w-4" />
        </Link>

        {explicitCity && <RememberCity value={explicitCity} />}

        {autoCityName && (
          <p className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl bg-lilac px-4 py-3 text-sm text-ink">
            <Icon name="pin" className="h-4 w-4 text-violet" />
            <span>
              <strong>{autoCityName}</strong> etkinliklerini gösteriyoruz
              {preference?.source === "profile" ? " (profilindeki şehir)" : " (son seçimin)"}.
            </span>
            <Link
              href={eventsHref(state, { sehir: ALL_CITIES })}
              className="font-bold text-violet hover:underline"
            >
              Tüm şehirleri göster
            </Link>
          </p>
        )}

        <EventFilters
          state={state}
          when={when}
          cities={cities}
          days={upcomingDays(new Date(), DAY_STRIP)}
          dayCounts={dayCounts}
          source={source}
          showSource={false}
        />

        <div className="mt-6">
          <CategoryChips
            active={category}
            counts={counts}
            params={{
              sehir: state.sehir,
              q: state.q,
              kaynak: state.kaynak,
              tarih: state.tarih,
              bas: state.bas,
              bit: state.bit,
            }}
          />
        </div>

        <p className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted">
          <strong className="text-ink">{result.total} etkinlik</strong> ·{" "}
          {realEnabled ? (
            <>
              Etkinlik bilgileri iş ortağımız
              <PartnerLogo partner="biletimgo" className="h-4 w-auto" />
              tarafından sağlanır ve değişebilir.
            </>
          ) : (
            "Bu sayfadaki etkinlikler demo amaçlı kurgusal verilerdir."
          )}
        </p>

        {result.items.length === 0 ? (
          <div className="mt-10 rounded-3xl bg-white p-10 text-center ring-1 ring-black/5">
            <p className="font-bold text-ink">Bu filtrelere uyan etkinlik yok</p>
            <p className="mt-1 text-sm text-muted">
              Başka bir gün ya da şehir seçebilir veya tüm etkinlikleri görebilirsin.
            </p>
            <Link
              href={`/events?sehir=${ALL_CITIES}`}
              className="mt-4 inline-block text-sm font-bold text-violet hover:underline"
            >
              Tümünü gör
            </Link>
          </div>
        ) : (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {result.items.map((event) => (
              <EventCard key={event.id} event={event} headingLevel={2} />
            ))}
          </div>
        )}

        {result.pageCount > 1 ? (
          <nav
            aria-label="Sayfalama"
            className="mt-10 flex flex-wrap items-center justify-center gap-4"
          >
            {result.page > 1 ? (
              <Link href={eventsHref(state, {}, result.page - 1)} className={navButton}>
                Önceki
              </Link>
            ) : null}
            <span className="text-sm font-bold text-ink">
              Sayfa {result.page} / {result.pageCount}
            </span>
            {result.page < result.pageCount ? (
              <Link href={eventsHref(state, {}, result.page + 1)} className={navButton}>
                Sonraki
              </Link>
            ) : null}
          </nav>
        ) : null}
      </div>
    </main>
  );
}
