import Icon from "@/components/Icons";
import { PartnerBadge } from "@/components/PartnerLogo";
import type { ActivityItem } from "@/lib/activities";

// bilet.com aktivite kartı. Bilet satışı bilet.com'da yapılır; bağlantı yeni sekmede açılır.
export default function ActivityCard({ activity }: { activity: ActivityItem }) {
  return (
    <article className="group flex flex-col overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-black/5">
      <div className="relative h-44 overflow-hidden bg-lilac">
        {activity.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={activity.imageUrl}
            alt=""
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="grid h-full place-items-center text-violet">
            <Icon name="map" className="h-10 w-10" />
          </div>
        )}
        <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-white/95 px-3 py-1 text-xs font-extrabold text-ink shadow">
          <Icon name="pin" className="h-3.5 w-3.5 text-violet" />
          {activity.city}
        </span>
        <PartnerBadge partner="biletcom" className="absolute right-3 top-3" />
      </div>

      <div className="flex flex-1 flex-col p-5">
        {activity.categories.length > 0 ? (
          <p className="text-xs font-bold uppercase tracking-wide text-violet">
            {activity.categories.slice(0, 2).join(" · ")}
          </p>
        ) : null}
        <h2 className="mt-1 text-lg font-extrabold leading-snug text-ink">{activity.title}</h2>
        {activity.venue && activity.venue !== activity.title ? (
          <p className="mt-1 text-sm text-muted">{activity.venue}</p>
        ) : null}
        {activity.description ? (
          <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-muted">{activity.description}</p>
        ) : null}

        <div className="mt-auto flex items-center justify-between gap-3 pt-5">
          <p className="text-sm text-muted">
            {activity.minPrice ? (
              <>
                <span className="block text-xs">Başlangıç</span>
                <strong className="text-base text-ink">{activity.minPrice.toLocaleString("tr-TR")} TL</strong>
              </>
            ) : (
              "Fiyat bilet.com'da"
            )}
          </p>
          <a
            href={activity.ticketUrl}
            target="_blank"
            rel="noopener sponsored"
            className="inline-flex min-h-11 items-center gap-2 rounded-full bg-violet px-5 text-sm font-extrabold text-white shadow-md shadow-violet/25 transition-colors hover:bg-sky"
          >
            Bilet al
            <Icon name="arrow" className="h-4 w-4" />
          </a>
        </div>
      </div>
    </article>
  );
}
