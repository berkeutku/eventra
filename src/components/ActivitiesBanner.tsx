import Link from "next/link";
import Icon from "@/components/Icons";
import { PartnerLogo } from "@/components/PartnerLogo";
import { getActivityShowcase, type ActivityItem } from "@/lib/activities";

// Ana sayfadaki bilet.com afişi: gerçek aktivite fotoğraflarından kartpostal kolajı.
// Aktivite yoksa ya da okunamazsa hiç görünmez.

const BILETCOM_ORANGE = "#F5821F";
const NAVY = "#0E1A36";

const POSITIONS = [
  "left-[4%] top-[14%] -rotate-[7deg] group-hover:-rotate-[10deg] group-hover:-translate-x-2 md:left-[8%] md:top-[18%]",
  "left-[30%] top-[4%] z-10 rotate-[4deg] group-hover:rotate-[6deg] group-hover:-translate-y-1 md:left-[33%] md:top-[8%]",
  "left-[52%] top-[24%] -rotate-[2deg] group-hover:rotate-[1deg] group-hover:translate-x-2 md:left-[40%] md:top-[44%]",
];

function Postcard({ activity, index }: { activity: ActivityItem; index: number }) {
  return (
    <figure
      className={`absolute w-40 rounded-md bg-white p-2 pb-1 shadow-[0_18px_30px_-12px_rgba(0,0,0,0.55)] transition-transform duration-500 sm:w-48 md:w-56 ${POSITIONS[index]}`}
    >
      <div className="relative aspect-[4/3] overflow-hidden rounded-sm bg-lilac">
        {activity.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={activity.imageUrl} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" />
        ) : null}
        <span
          aria-hidden="true"
          className="absolute right-1.5 top-1.5 grid h-7 w-6 place-items-center rounded-[3px] border-2 border-dotted bg-white/90"
          style={{ borderColor: BILETCOM_ORANGE }}
        >
          <span className="h-2 w-2 rounded-full" style={{ backgroundColor: BILETCOM_ORANGE }} />
        </span>
      </div>
      <figcaption className="truncate px-1 pt-1 font-hand text-xl leading-tight text-ink">
        {activity.city}
      </figcaption>
    </figure>
  );
}

export default async function ActivitiesBanner() {
  let showcase: Awaited<ReturnType<typeof getActivityShowcase>>;
  try {
    showcase = await getActivityShowcase();
  } catch {
    return null;
  }

  const { total, cities, picks } = showcase;
  if (total === 0) return null;

  return (
    <section aria-label="bilet.com aktiviteleri" className="px-4 pt-6 sm:px-6">
      <Link
        href="/aktiviteler"
        className="group relative mx-auto grid max-w-5xl overflow-hidden rounded-[1.75rem] text-white shadow-[0_30px_60px_-30px_rgba(14,26,54,0.6)] md:grid-cols-[1.05fr_1fr]"
        style={{ backgroundColor: NAVY }}
      >
        {/* Harita eş yükselti çizgileri */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-60"
          style={{
            backgroundImage:
              "repeating-radial-gradient(circle at 88% 20%, rgba(255,255,255,0.06) 0 1px, transparent 1px 28px)",
          }}
        />

        <div className="relative p-7 sm:p-10">
          <PartnerLogo partner="biletcom" tone="dark" className="h-8 w-auto sm:h-9" />
          <p className="mt-6 text-[11px] font-extrabold uppercase tracking-[0.25em] text-white/60">
            Gezilecek yerler ve aktiviteler
          </p>
          <h2 className="mt-2 text-[2rem] font-extrabold leading-[1.05] tracking-tight sm:text-5xl">
            Bu hafta sonu{" "}
            <span
              className="underline decoration-dotted decoration-[3px] underline-offset-[10px]"
              style={{ textDecorationColor: BILETCOM_ORANGE }}
            >
              nereye
            </span>
            ?
          </h2>
          <p className="mt-5 max-w-md text-[15px] leading-relaxed text-white/75">
            Tema parkları, akvaryumlar, müzeler, turlar ve atölyeler. {total} aktivite,{" "}
            {cities.length} şehirde. Biletler bilet.com&apos;da.
          </p>

          <ul className="mt-6 flex flex-wrap gap-2" aria-label="Şehirler">
            {cities.slice(0, 4).map((city) => (
              <li
                key={city.key}
                className="rounded-full border border-dashed border-white/30 px-3 py-1 text-xs font-bold text-white/85"
              >
                {city.name} <span className="text-white/50">{city.total}</span>
              </li>
            ))}
          </ul>

          <span className="mt-7 inline-flex min-h-12 items-center gap-2 rounded-full bg-white px-6 text-sm font-extrabold transition-transform group-hover:-translate-y-0.5" style={{ color: NAVY }}>
            Aktivitelere göz at
            <Icon name="arrow" className="h-4 w-4" />
          </span>
        </div>

        {/* bilet.com logosundaki noktalı çizgiye selam */}
        <span
          aria-hidden="true"
          className="absolute bottom-10 top-10 hidden border-l-[3px] border-dotted md:left-[51.2%] md:block"
          style={{ borderColor: BILETCOM_ORANGE }}
        />

        <div className="relative h-60 sm:h-72 md:h-auto md:min-h-[320px]">
          {picks.slice(0, 3).map((activity, index) => (
            <Postcard key={activity.id} activity={activity} index={index} />
          ))}
        </div>
      </Link>
    </section>
  );
}
