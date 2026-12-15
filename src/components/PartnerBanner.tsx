import Link from "next/link";
import Icon from "@/components/Icons";
import { PartnerLogo } from "@/components/PartnerLogo";

// Ana sayfadaki biletimGO iş ortaklığı afişi: bir bilet gibi tasarlandı.
// Solda ana bölüm, kesik çizginin sağında koparılabilir "koçan" (biletimGO turuncusu).
// Yalnızca gerçek etkinlikler açıkken gösterilir.

const ORANGE = "#FF560F";

function StubField({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-[10px] font-extrabold uppercase tracking-[0.22em] text-white/70">{label}</dt>
      <dd className="mt-0.5 text-[15px] font-extrabold leading-tight text-white">{value}</dd>
    </div>
  );
}

export default function PartnerBanner({ eventCount }: { eventCount: number }) {
  const rounded = eventCount >= 100 ? `${Math.floor(eventCount / 100) * 100}+` : String(eventCount);

  return (
    <section aria-label="biletimGO iş ortaklığı" className="px-4 pt-10 sm:px-6 sm:pt-14">
      <div className="mx-auto flex max-w-5xl flex-col overflow-hidden rounded-[1.75rem] bg-white shadow-[0_30px_60px_-30px_rgba(15,16,32,0.35)] ring-1 ring-black/5 md:flex-row">
        {/* Ana bölüm */}
        <div className="relative flex-1 p-7 sm:p-10">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <PartnerLogo partner="biletimgo" className="h-7 w-auto sm:h-8" />
              <span aria-hidden="true" className="text-lg font-bold text-muted/50">
                ×
              </span>
              <span className="flex items-center gap-1.5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/logo-mark.png" alt="" width={366} height={272} className="h-7 w-auto sm:h-8" />
                <span className="text-xl font-extrabold tracking-tight text-ink sm:text-2xl">eventra</span>
              </span>
            </div>
            <span className="rounded-full border border-line px-3 py-1 text-[10px] font-extrabold uppercase tracking-[0.2em] text-muted">
              Resmî iş ortaklığı
            </span>
          </div>

          <h2 className="mt-8 text-[2rem] font-extrabold leading-[1.05] tracking-tight text-ink sm:text-5xl">
            Biletin <span style={{ color: ORANGE }}>biletimGO</span>&apos;dan,
            <br />
            dönüşün <span className="text-violet">Eventra</span>&apos;dan.
          </h2>

          {/* Yolculuk çizgisi: etkinlikten eve */}
          <div className="mt-8 flex items-center gap-3" aria-hidden="true">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF1EA] px-3 py-1.5 text-xs font-extrabold" style={{ color: ORANGE }}>
              <Icon name="ticket" className="h-4 w-4" />
              Etkinlik
            </span>
            <span className="relative h-px flex-1 border-t-2 border-dashed border-line">
              <span className="absolute left-1/2 top-1/2 grid h-8 w-8 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-violet text-white shadow-md shadow-violet/30">
                <Icon name="car" className="h-4 w-4" />
              </span>
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-lilac px-3 py-1.5 text-xs font-extrabold text-violet">
              <Icon name="home" className="h-4 w-4" />
              Ev
            </span>
          </div>
          <p className="mt-4 max-w-md text-[15px] leading-relaxed text-muted">
            Konser, tiyatro, stand-up ve festival biletini biletimGO&apos;dan al; eve dönüşü aynı
            etkinlikten çıkanlarla birlikte planla.
          </p>

          <Link
            href="/events?kaynak=real"
            className="mt-7 inline-flex min-h-12 items-center gap-2 rounded-full bg-ink px-6 text-sm font-extrabold text-white transition-transform hover:-translate-y-0.5"
          >
            {rounded} gerçek etkinliği keşfet
            <Icon name="arrow" className="h-4 w-4" />
          </Link>
        </div>

        {/* Koçan */}
        <div
          className="relative border-t-2 border-dashed border-white/40 p-7 text-white sm:p-8 md:w-72 md:border-l-2 md:border-t-0"
          style={{ backgroundColor: ORANGE }}
        >
          <span aria-hidden="true" className="absolute -left-3 -top-3 h-6 w-6 rounded-full bg-surface md:-left-3 md:-top-3" />
          <span aria-hidden="true" className="absolute -right-3 -top-3 h-6 w-6 rounded-full bg-surface md:-bottom-3 md:-left-3 md:right-auto md:top-auto" />

          <p className="text-[10px] font-extrabold uppercase tracking-[0.3em] text-white/80">Biniş kartı</p>
          <dl className="mt-5 grid grid-cols-2 gap-x-4 gap-y-5 md:grid-cols-1">
            <StubField label="Gidiş" value="Bilet: biletimGO" />
            <StubField label="Dönüş" value="Yol: Eventra" />
            <StubField label="Etkinlik" value={`${rounded} etkinlik`} />
            <StubField label="Masraf" value="Paylaşılır" />
          </dl>
          <div
            aria-hidden="true"
            className="mt-7 h-12 w-full opacity-90"
            style={{
              backgroundImage:
                "repeating-linear-gradient(90deg, #fff 0 2px, transparent 2px 4px, #fff 4px 5px, transparent 5px 8px, #fff 8px 11px, transparent 11px 13px)",
            }}
          />
          <p aria-hidden="true" className="mt-2 font-mono text-[10px] tracking-[0.3em] text-white/80">
            BGO · EVT · TR
          </p>
        </div>
      </div>
    </section>
  );
}
