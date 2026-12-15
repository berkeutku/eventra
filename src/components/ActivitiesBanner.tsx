import Link from "next/link";
import Icon from "@/components/Icons";
import { PartnerLogo } from "@/components/PartnerLogo";
import { countActivities } from "@/lib/activities";

// Ana sayfada bilet.com aktivitelerine kısa bir bağlantı. Aktivite yoksa ya da okunamazsa hiç görünmez.
export default async function ActivitiesBanner() {
  let total = 0;
  try {
    total = await countActivities();
  } catch {
    return null;
  }

  if (total === 0) return null;

  return (
    <section aria-label="bilet.com aktiviteleri" className="px-6 pt-6">
      <Link
        href="/aktiviteler"
        className="mx-auto flex max-w-5xl items-center gap-4 rounded-3xl bg-white p-5 shadow-sm ring-1 ring-black/5 transition-colors hover:bg-lilac sm:p-6"
      >
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-sea text-mint-ink">
          <Icon name="map" className="h-6 w-6" />
        </span>
        <span className="flex-1">
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1 font-extrabold text-ink">
            {total} gezilecek yer ve aktivite
            <PartnerLogo partner="biletcom" className="h-5 w-auto" />
          </span>
          <span className="block text-sm text-muted">
            Tema parkları, akvaryumlar, müzeler, turlar ve atölyeler.
          </span>
        </span>
        <Icon name="arrow" className="h-5 w-5 shrink-0 text-violet" />
      </Link>
    </section>
  );
}
