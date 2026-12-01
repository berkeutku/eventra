import Image from "next/image";
import Link from "next/link";
import Icon from "@/components/Icons";

// Ana sayfadaki biletimGO iş ortaklığı afişi. Yalnızca gerçek etkinlikler açıkken gösterilir.
// biletimGO logosu public/partners klasöründen gelir (biletimgo.com'daki turuncu logo).

export default function PartnerBanner({ eventCount }: { eventCount: number }) {
  const rounded = eventCount >= 100 ? `${Math.floor(eventCount / 100) * 100}+` : String(eventCount);

  return (
    <section aria-label="biletimGO iş ortaklığı" className="px-6 pt-10 sm:pt-14">
      <div className="relative mx-auto max-w-5xl overflow-hidden rounded-[2rem] bg-linear-to-br from-violet via-[#3F8CFF] to-[#2BD3F0] p-1 shadow-xl shadow-violet/20">
        <div className="relative grid gap-10 overflow-hidden rounded-[1.75rem] bg-linear-to-br from-night via-[#17103F] to-[#2B1773] p-7 text-white sm:p-12 lg:grid-cols-[1.25fr_1fr] lg:items-center">
          <span aria-hidden="true" className="absolute -right-20 -top-24 h-72 w-72 rounded-full bg-violet/40 blur-3xl" />
          <span aria-hidden="true" className="absolute -bottom-28 left-6 h-64 w-64 rounded-full bg-[#2BB5F5]/25 blur-3xl" />
          <span
            aria-hidden="true"
            className="absolute inset-0 opacity-[0.07] [background-image:radial-gradient(white_1px,transparent_1px)] [background-size:18px_18px]"
          />

          <div className="relative">
            <p className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-extrabold uppercase tracking-widest text-white/90 ring-1 ring-white/20">
              <Icon name="star" className="h-3.5 w-3.5" />
              Resmî iş ortaklığı
            </p>
            <h2 className="mt-5 text-3xl font-extrabold leading-[1.1] tracking-tight sm:text-4xl lg:text-5xl">
              <span className="block lg:whitespace-nowrap">
                Biletin <span className="text-[#FF560F]">biletimGO</span>&apos;dan,
              </span>
              <span className="block lg:whitespace-nowrap">
                dönüşün <span className="bg-linear-to-r from-[#9B4DFF] via-[#3F8CFF] to-[#BDEBFF] bg-clip-text text-transparent">Eventra</span>&apos;dan.
              </span>
            </h2>
            <p className="mt-5 max-w-md text-base leading-relaxed text-white/85">
              Konser, tiyatro, stand-up ve festivaller artık Eventra&apos;da. Biletini
              biletimGO&apos;dan al, eve dönüşünü aynı etkinlikten çıkanlarla birlikte planla.
            </p>
            <Link
              href="/events?kaynak=real"
              className="mt-7 inline-flex min-h-12 items-center gap-2 rounded-full bg-white px-6 text-sm font-extrabold text-violet shadow-lg shadow-black/20 transition-transform hover:-translate-y-0.5"
            >
              {rounded} gerçek etkinliği keşfet
              <Icon name="arrow" className="h-4 w-4" />
            </Link>
          </div>

          {/* Logolu bilet kartı */}
          <div className="relative mx-auto w-full max-w-sm lg:rotate-2">
            <div className="relative rounded-3xl bg-white px-10 py-9 text-ink shadow-2xl shadow-black/30">
              <div className="flex items-center justify-center gap-3 sm:gap-5">
                <Image
                  src="/logo-mark.png"
                  alt="Eventra"
                  width={366}
                  height={272}
                  className="h-12 w-auto sm:h-20"
                />
                <span aria-hidden="true" className="text-2xl font-extrabold text-muted/60">
                  ×
                </span>
                <Image
                  src="/partners/biletimgo-logo.png"
                  alt="biletimGO"
                  width={320}
                  height={70}
                  className="h-9 w-auto max-w-[7rem] object-contain sm:h-12 sm:max-w-[9rem]"
                />
              </div>

              <span aria-hidden="true" className="absolute -left-3.5 top-1/2 h-7 w-7 -translate-y-1/2 rounded-full bg-[#14102F]" />
              <span aria-hidden="true" className="absolute -right-3.5 top-1/2 h-7 w-7 -translate-y-1/2 rounded-full bg-[#1E1452]" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
