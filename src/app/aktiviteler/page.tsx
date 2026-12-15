import type { Metadata } from "next";
import Link from "next/link";
import ActivityCard from "@/components/ActivityCard";
import Icon from "@/components/Icons";
import { PartnerLogo } from "@/components/PartnerLogo";
import { listActivities, listActivityCities, type ActivityCity, type ActivityItem } from "@/lib/activities";

export const metadata: Metadata = {
  title: "Gezilecek yerler ve aktiviteler | Eventra",
  description:
    "Tema parkları, akvaryumlar, müzeler, turlar ve atölyeler. Aktivite biletleri bilet.com üzerinden satılır.",
  alternates: { canonical: "/aktiviteler" },
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function ActivitiesPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const rawCity = typeof params.sehir === "string" ? params.sehir : "";
  const cityKey = /^[a-z0-9-]{1,40}$/.test(rawCity) ? rawCity : "";

  let items: ActivityItem[] = [];
  let cities: ActivityCity[] = [];
  let failed = false;

  try {
    [items, cities] = await Promise.all([listActivities(cityKey || undefined), listActivityCities()]);
  } catch (error) {
    console.error("Aktiviteler okunamadı:", error);
    failed = true;
  }

  const total = cities.reduce((sum, city) => sum + city.total, 0);
  const chip = (active: boolean) =>
    `inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-bold transition-colors ${
      active ? "bg-violet text-white" : "bg-white text-ink ring-1 ring-black/5 hover:bg-lilac"
    }`;

  return (
    <main className="px-6 py-10 sm:py-20">
      <div className="mx-auto max-w-6xl">
        <p className="inline-flex items-center gap-2.5 rounded-full bg-white px-4 py-2 text-xs font-extrabold uppercase tracking-widest text-muted shadow-sm ring-1 ring-black/5">
          <PartnerLogo partner="biletcom" className="h-5 w-auto" />
          <span aria-hidden="true" className="h-4 w-px bg-line" />
          aktiviteleri
        </p>
        <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-6xl">
          Gezilecek yerler ve aktiviteler
        </h1>
        <p className="mt-4 max-w-2xl text-lg text-muted">
          Tema parkları, akvaryumlar, müzeler, turlar ve atölyeler. Biletler bilet.com üzerinden satılır;
          &quot;Bilet al&quot; seni bilet.com&apos;a götürür.
        </p>

        {cities.length > 1 ? (
          <nav aria-label="Şehre göre filtrele" className="mt-8 flex flex-wrap gap-2">
            <Link href="/aktiviteler" className={chip(!cityKey)} aria-current={!cityKey ? "page" : undefined}>
              Tümü <span className="opacity-70">{total}</span>
            </Link>
            {cities.map((city) => (
              <Link
                key={city.key}
                href={`/aktiviteler?sehir=${city.key}`}
                className={chip(cityKey === city.key)}
                aria-current={cityKey === city.key ? "page" : undefined}
              >
                {city.name} <span className="opacity-70">{city.total}</span>
              </Link>
            ))}
          </nav>
        ) : null}

        {failed ? (
          <div className="mt-10 rounded-3xl bg-white p-10 text-center ring-1 ring-black/5">
            <p className="font-bold text-ink">Aktiviteler şu an yüklenemedi</p>
            <p className="mt-1 text-sm text-muted">Birazdan tekrar dene.</p>
          </div>
        ) : items.length === 0 ? (
          <div className="mt-10 rounded-3xl bg-white p-10 text-center ring-1 ring-black/5">
            <p className="font-bold text-ink">Henüz aktivite yok</p>
            <p className="mt-1 text-sm text-muted">Liste her gün güncellenir.</p>
            <Link href="/events" className="mt-4 inline-block text-sm font-bold text-violet hover:underline">
              Etkinliklere göz at
            </Link>
          </div>
        ) : (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((activity) => (
              <ActivityCard key={activity.id} activity={activity} />
            ))}
          </div>
        )}

        <div className="mt-12 flex flex-col gap-3 rounded-3xl bg-night p-6 text-white sm:flex-row sm:items-center sm:justify-between sm:p-8">
          <div>
            <p className="text-lg font-extrabold">Şehir dışına mı gidiyorsun?</p>
            <p className="mt-1 text-sm text-white/70">
              Tema parkı ve kayak merkezi gibi yerlere ortak yolculuk özelliği yakında Eventra&apos;da.
            </p>
          </div>
          <Link
            href="/events"
            className="inline-flex min-h-11 shrink-0 items-center gap-2 self-start rounded-full bg-white px-5 text-sm font-extrabold text-violet sm:self-auto"
          >
            Etkinliklere dönüş yolculuğu bul
            <Icon name="arrow" className="h-4 w-4" />
          </Link>
        </div>

        <p className="mt-6 text-xs text-muted">
          Aktivite bilgileri bilet.com&apos;dan alınır ve değişebilir. Fiyat, seans ve satış koşulları için
          bilet.com sayfası geçerlidir. Eventra bilet satmaz ve ödeme almaz.
        </p>
      </div>
    </main>
  );
}
