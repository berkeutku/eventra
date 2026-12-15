import Link from "next/link";
import CategoryChips from "@/components/CategoryChips";
import CostCalculator from "@/components/CostCalculator";
import EventCard from "@/components/EventCard";
import HeroScroller from "@/components/HeroScroller";
import HowItWorks from "@/components/HowItWorks";
import PartnerBanner from "@/components/PartnerBanner";
import ActivitiesBanner from "@/components/ActivitiesBanner";
import Icon, { type IconName } from "@/components/Icons";
import type { EventItem } from "@/data/events";
import { getCurrentUser } from "@/lib/auth";
import { getCityPreference } from "@/lib/city-preference";
import { ALL_CITIES, withLocative } from "@/lib/city-preference-rules";
import { countByCategory, getEvents, listEvents } from "@/lib/events";
import { getShowRealEvents } from "@/lib/app-settings";

export const dynamic = "force-dynamic";

const valueStrip: { title: string; text: string; icon: IconName; tint: string }[] =
  [
    {
      title: "Aynı etkinlik",
      text: "Yalnızca aynı etkinliğe gidenlerle planla.",
      icon: "ticket",
      tint: "bg-lilac text-violet",
    },
    {
      title: "Aynı yön",
      text: "Gideceğin yöne giden bir yolculuk bul.",
      icon: "route",
      tint: "bg-peach text-coral-ink",
    },
    {
      title: "Paylaşılan masraf",
      text: "Yol masrafı herkes arasında eşit bölünür.",
      icon: "wallet",
      tint: "bg-sea text-mint-ink",
    },
  ];

const problems: { title: string; text: string; icon: IconName }[] = [
  {
    title: "Taksi bulmak zor",
    text: "Etkinlik çıkışında taksi kuyrukları uzar ve fiyatlar yükselir.",
    icon: "car",
  },
  {
    title: "Toplu taşıma dolu",
    text: "Aynı anda binlerce kişi aynı duraklara yönelir.",
    icon: "bus",
  },
  {
    title: "Otopark çıkışı bitmiyor",
    text: "Özel aracı olanlar bile otoparktan çıkmak için bekler.",
    icon: "parking",
  },
  {
    title: "Herkes birbirinden habersiz",
    text: "Aynı yöne giden insanlar, ayrı ayrı araçlarla yola çıkar.",
    icon: "users",
  },
];

type FeatureStatus = "live" | "soon";

type Feature = {
  title: string;
  text: string;
  icon: IconName;
  status: FeatureStatus;
};

const features: Feature[] = [
  {
    title: "Etkinliğe özel yolculuklar",
    text: "Her yolculuk bir etkinliğe bağlı. Plan yalnızca o etkinliğe gidenler arasında yapılır.",
    icon: "ticket",
    status: "live",
  },
  {
    title: "Şeffaf masraf paylaşımı",
    text: "Toplam masraf sürücü dahil herkese eşit bölünür. Tahmini tutarı baştan görürsün.",
    icon: "wallet",
    status: "live",
  },
  {
    title: "Yolculuğa katılma",
    text: "Yolcular boş koltuklu yolculuklara katılır. Koltuk kapasitesi sunucuda kontrol edilir, yolculuk dolunca katılım durur.",
    icon: "users",
    status: "live",
  },
  {
    title: "Bildirimler (uygulama içi ve telefon)",
    text: "Yolculuğuna biri katıldığında, ayrıldığında ya da katıldığın yolculuk iptal edildiğinde bildirim alırsın. Telefon bildirimi tarayıcı iznine bağlıdır ve desteklenen cihazlarda çalışır.",
    icon: "bell",
    status: "live",
  },
  {
    title: "Buluşma noktası ve varış tahmini",
    text: "Sürücü buluşma noktasını ve kalkış saatini belirler, tahmini varış saati hesaplanır.",
    icon: "pin",
    status: "live",
  },
  {
    title: "Tahmini tasarruf ve rozetler",
    text: "Profilinde yolculuklarından hesaplanan tahmini tasarruf özeti ve gerçek kayıtlara dayanan rozetler görünür. Tutarlar tahmindir, ödeme alınmaz.",
    icon: "wallet",
    status: "live",
  },
];

const moreFeatures: Feature[] = [
  {
    title: "Uygulama olarak yüklenebilir (PWA)",
    text: "Eventra telefonuna ana ekran uygulaması olarak eklenebilir. Çevrimdışıyken yalnızca bir bilgi sayfası açılır, yolculuk verisi cihazda saklanmaz.",
    icon: "home",
    status: "live",
  },
  {
    title: "Bilet onayı",
    text: "Yolculuk için etkinliğe biletin olduğunu onaylarsın; onay verenler \"doğrulanmadı\" etiketiyle görünür. biletimGO ile PNR doğrulaması hazırlanıyor.",
    icon: "shield",
    status: "live",
  },
  {
    title: "Rota özeti ve buluşma önerisi (demo)",
    text: "Şematik rota çizimi ve kurallı buluşma noktası önerisi. Gerçek harita ya da navigasyon verisi yok, kurgusal demo verisiyle çalışır.",
    icon: "map",
    status: "live",
  },
];

const driverPerks = [
  "Boş koltuklarını yol masrafına katkıya çevir.",
  "Buluşma noktasını ve kalkış saatini sen belirle.",
  "Aynı etkinliğe giden insanlarla yolculuk et.",
];

const passengerPerks = [
  "Taksi kuyruğuna ve kalabalığa girmeden dön.",
  "Kişi başı tahmini masrafı baştan gör.",
  "Buluşma noktası ve varış saati önceden belli olsun.",
];

function buildFaqs(showReal: boolean) {
  return [
  {
    q: "Eventra nedir?",
    a: "Aynı etkinliğe katılan kişileri etkinlik sonrası ortak yolculuklarda buluşturmayı hedefleyen bir yolculuk paylaşım platformu. Şu an beta (erken erişim) sürümünde.",
  },
  {
    q: "Gerçek ödeme alınıyor mu?",
    a: "Hayır. Masraf paylaşımı yalnızca tahmini bir hesaplama. Eventra para toplamaz, ödeme havuzu veya emanet sistemi yoktur.",
  },
  {
    q: "Bilet ve kimlik doğrulaması var mı?",
    a: showReal
      ? "Kimlik doğrulaması yok. Bilet için biletimGO ile PNR doğrulaması hazırlanıyor; o zamana kadar yolculuk oluşturan ve katılan kişiler etkinliğe biletleri olduğunu kendileri beyan eder ve adlarının yanında \"doğrulanmadı\" etiketi görünür."
      : "Gerçek bir doğrulama yok. Etkinlik sayfasındaki bilet doğrulaması simüle edilmiş bir demo: kod yalnızca biçim ve sağlama karakteri açısından kontrol edilir. Gerçek bir e-Devlet ya da bilet sağlayıcı entegrasyonu bulunmuyor.",
  },
  {
    q: "Giriş bilgilerim nerede saklanıyor?",
    a: "E-posta ve parolayla hesap oluşturabilirsin. Parolan şifrelenerek saklanır ve oturumun sunucuda tutulur. E-posta doğrulama yok; parolanı unutursan Ayarlar'dan önceden oluşturduğun kurtarma koduyla yeni parola belirleyebilirsin.",
  },
  {
    q: "Hangi etkinlikler listeleniyor?",
    a: showReal
      ? "Etkinlik bilgileri iş ortağımız biletimGO'dan alınır ve değişebilir; biletleri Eventra değil biletimGO satar."
      : "Listelenen etkinlikler, mekanlar ve takımlar tamamen kurgusal demo verileridir.",
  },
  {
    q: "Yolculuğa katılmadan önce sürücü hakkında ne öğrenebilirim?",
    a: "Sürücünün fotoğrafını, tanıtım yazısını, şehrini, ilgi alanlarını, aldığı puanları ve yolculuğun cinsiyet tercihini görebilirsin. Eventra sürücünün ehliyetini veya aracını doğrulamaz; kararı bu bilgilere göre sen verirsin.",
  },
  {
    q: "Yolculuk kaç kişiyle yapılıyor, masraf nasıl bölünüyor?",
    a: "Kişi başı pay, toplam masrafın (boş koltuk sayısı + 1)'e bölünmesiyle bulunur; sürücü de payın içindedir. Örneğin 600 TL ve 3 boş koltuk için kişi başı 150 TL. Bu yalnızca tahmindir, ödemeyi yolculuktakiler kendi aralarında yapar.",
  },
  {
    q: "Yalnızca kadınlarla yolculuk yapabilir miyim?",
    a: "Evet. Sürücüler yolculuğu karışık, yalnızca kadınlar ya da yalnızca erkekler olarak açabilir. Cinsiyet kayıtta kullanıcının kendi beyanıdır, belgeyle doğrulanmaz ve sonradan değiştirilemez.",
  },
  {
    q: "Yolculuk günü bir sorun çıkarsa ne olur?",
    a: "Yolculuk sohbetinden iletişim kurabilir, güvenli paylaşım bağlantısıyla yakınına haber verebilirsin. Sonrasında sorunu bildirebilirsin; bildirimler elle incelenir. Eventra canlı destek sunmaz, acil durumda 112'yi ara.",
  },
  {
    q: "Plan değişirse yolculuktan ayrılabilir miyim?",
    a: "Evet, yolculuktan ayrılabilirsin; koltuğun hemen başkasına açılır. Sürücü de yolculuk bilgilerini değiştirebilir, bu durumda katılanlar bilgilendirilir.",
  },
  ];
}

// Tercih edilen şehir varsa önce o şehrin etkinlikleri gösterilir; üçten azsa genel listeyle tamamlanır.
async function loadUpcomingEvents(
  cityKey: string | null,
): Promise<{ items: EventItem[]; cityName: string | null }> {
  try {
    const local =
      cityKey && cityKey !== ALL_CITIES
        ? (await listEvents({ cityKey, page: 1 })).items.slice(0, 3)
        : [];

    if (local.length >= 3) {
      return { items: local, cityName: local[0].city };
    }

    const seen = new Set(local.map((event) => event.id));
    const rest = (await getEvents()).filter((event) => !seen.has(event.id));

    return {
      items: [...local, ...rest].slice(0, 3),
      cityName: local.length > 0 ? local[0].city : null,
    };
  } catch {
    return { items: [], cityName: null };
  }
}

function Sparkle({ className }: { className: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.6"
      strokeLinecap="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7" />
    </svg>
  );
}

function StatusBadge({ status }: { status: FeatureStatus }) {
  return status === "live" ? (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-sea px-3 py-1 text-xs font-bold text-mint-ink">
      <span className="h-1.5 w-1.5 rounded-full bg-mint" aria-hidden="true" />
      Çalışıyor
    </span>
  ) : (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-peach px-3 py-1 text-xs font-bold text-coral-ink">
      <span className="h-1.5 w-1.5 rounded-full bg-coral" aria-hidden="true" />
      Yakında
    </span>
  );
}

function FeatureCard({ feature }: { feature: Feature }) {
  return (
    <article className="flex flex-col rounded-3xl bg-white p-5 shadow-sm ring-1 ring-black/5 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <span className="grid h-12 w-12 place-items-center rounded-2xl bg-lilac text-violet">
          <Icon name={feature.icon} className="h-6 w-6" />
        </span>
        <StatusBadge status={feature.status} />
      </div>
      <h3 className="mt-4 text-lg font-extrabold leading-snug">
        {feature.title}
      </h3>
      <p className="mt-2 text-sm leading-relaxed text-muted">{feature.text}</p>
    </article>
  );
}

export default async function HomePage() {
  const showReal = await getShowRealEvents();
  const faqs = buildFaqs(showReal);
  const realCounts = showReal ? await countByCategory({ source: "real" }) : {};
  const realEventCount = Object.values(realCounts).reduce((sum, n) => sum + (n ?? 0), 0);
  const user = await getCurrentUser().catch(() => null);
  const preference = await getCityPreference(user?.id).catch(() => null);
  const { items: upcoming, cityName } = await loadUpcomingEvents(
    preference?.key ?? null,
  );

  return (
    <main>
      <HeroScroller />

      <section className="relative z-10 -mt-14 px-6">
        <div className="mx-auto grid max-w-5xl gap-2 rounded-3xl bg-white p-3 shadow-xl shadow-violet/10 ring-1 ring-black/5 sm:grid-cols-3">
          {valueStrip.map((item) => (
            <div key={item.title} className="flex items-center gap-4 p-4">
              <span
                className={`grid h-12 w-12 shrink-0 place-items-center rounded-2xl ${item.tint}`}
              >
                <Icon name={item.icon} className="h-6 w-6" />
              </span>
              <div>
                <p className="font-extrabold">{item.title}</p>
                <p className="text-sm text-muted">{item.text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {showReal && realEventCount > 0 ? (
        <PartnerBanner eventCount={realEventCount} />
      ) : null}

      <ActivitiesBanner />

      <section aria-label="Etkinlik ara" className="px-6 pt-10 sm:pt-14">
        <form
          action="/events"
          method="get"
          className="mx-auto flex max-w-2xl items-center gap-2 rounded-full bg-white p-2 shadow-sm ring-1 ring-black/10 focus-within:ring-2 focus-within:ring-violet"
        >
          <label htmlFor="home-search" className="sr-only">
            Etkinlik, mekan veya şehir ara
          </label>
          <input
            id="home-search"
            type="search"
            name="q"
            maxLength={80}
            autoComplete="off"
            placeholder="Etkinlik, mekan veya şehir ara"
            className="min-w-0 flex-1 bg-transparent px-4 py-3 text-base text-ink placeholder:text-muted/70 focus:outline-none"
          />
          <button
            type="submit"
            className="rounded-full bg-violet px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-sky"
          >
            Ara
          </button>
        </form>
      </section>

      <section className="px-6 pb-12 pt-10 sm:pb-20 sm:pt-14">
        <div className="reveal mx-auto max-w-6xl">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h2 className="text-2xl font-extrabold tracking-tight sm:text-4xl">
              {cityName ? `${withLocative(cityName)} yaklaşan etkinlikler` : "Yaklaşan etkinlikler"}
            </h2>
            <Link
              href="/events"
              className="inline-flex items-center gap-2 font-bold text-violet hover:underline"
            >
              Tüm etkinlikleri gör
              <Icon name="arrow" className="h-4 w-4" />
            </Link>
          </div>
          <p className="mt-2 max-w-xl text-muted">
            Katılacağın etkinliği seç, aynı yöne gidenlerle yolculuk planla.
          </p>
          <div className="mt-5">
            <CategoryChips />
          </div>

          {upcoming.length > 0 && (
            <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {upcoming.map((event) => (
                <EventCard key={event.id} event={event} />
              ))}
            </div>
          )}
        </div>
      </section>

      <HowItWorks />

      <section className="px-6 py-12 sm:py-20">
        <div className="reveal mx-auto max-w-6xl">
          <p className="text-sm font-bold uppercase tracking-widest text-violet">
            sorun tanıdık mı?
          </p>
          <h2 className="mt-2 max-w-2xl text-2xl font-extrabold tracking-tight sm:text-4xl">
            Çıkış kapısında herkes aynı şeyi arıyor.
          </h2>
          <p className="mt-3 max-w-xl text-muted">
            Etkinlik biter, binlerce kişi aynı anda eve dönmeye çalışır. Bu
            kaosu yolculuk planına çevirmek için Eventra doğdu.
          </p>

          <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {problems.map((item) => (
              <li
                key={item.title}
                className="flex items-start gap-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-black/5"
              >
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-peach text-coral-ink">
                  <Icon name={item.icon} className="h-5 w-5" />
                </span>
                <div>
                  <p className="font-extrabold leading-snug">{item.title}</p>
                  <p className="mt-1 text-sm leading-relaxed text-muted">
                    {item.text}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="bg-soft px-6 py-12 sm:py-24">
        <div className="reveal mx-auto max-w-6xl">
          <h2 className="max-w-2xl text-2xl font-extrabold tracking-tight sm:text-4xl">
            Neler yapabiliyorsun?
          </h2>
          <p className="mt-3 max-w-xl text-muted">
            Hangi özellikler bugün çalışıyor, hangileri hazırlanıyor. Hiçbirini
            olduğundan farklı göstermiyoruz.
          </p>

          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((feature) => (
              <FeatureCard key={feature.title} feature={feature} />
            ))}
          </div>

          <details className="group mt-4">
            <summary className="inline-flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-bold text-violet ring-1 ring-line hover:bg-lilac [&::-webkit-details-marker]:hidden">
              Daha fazla özellik
              <span
                aria-hidden="true"
                className="transition-transform group-open:rotate-45"
              >
                +
              </span>
            </summary>
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {moreFeatures.map((feature) => (
                <FeatureCard key={feature.title} feature={feature} />
              ))}
            </div>
          </details>
        </div>
      </section>

      <section className="px-6 py-12 sm:py-24">
        <div className="reveal mx-auto grid max-w-6xl items-center gap-10 lg:grid-cols-2">
          <div>
            <p className="text-sm font-bold uppercase tracking-widest text-violet">
              kendin dene
            </p>
            <h2 className="mt-2 text-2xl font-extrabold tracking-tight sm:text-4xl">
              Masrafı paylaşınca yol hafifler.
            </h2>
            <p className="mt-3 max-w-md text-lg text-muted">
              Toplam masrafı ve boş koltuk sayısını ayarla, kişi başı tutarın
              nasıl değiştiğini gör. Sürücü dahil herkes eşit öder.
            </p>
          </div>
          <CostCalculator />
        </div>
      </section>

      <section className="bg-soft px-6 py-12 sm:py-24">
        <div className="reveal mx-auto max-w-6xl">
          <h2 className="mx-auto max-w-3xl text-center text-2xl font-extrabold tracking-tight sm:text-4xl">
            Tek hesap, istediğin zaman sürücü ya da yolcu
          </h2>

          <div className="mt-8 grid gap-6 lg:grid-cols-2">
            <article className="rounded-3xl bg-linear-to-br from-violet to-[#9a6bff] p-8 text-white sm:p-10">
              <span className="grid h-14 w-14 place-items-center rounded-2xl bg-white/15">
                <Icon name="car" className="h-7 w-7" />
              </span>
              <h3 className="mt-5 text-2xl font-extrabold">Sürücüysen</h3>
              <ul className="mt-5 space-y-3 text-white/90">
                {driverPerks.map((perk) => (
                  <li key={perk} className="flex gap-3">
                    <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-white/20">
                      <Icon name="check" className="h-3.5 w-3.5" />
                    </span>
                    {perk}
                  </li>
                ))}
              </ul>
              <Link
                href={user ? "/panel" : "/kayit"}
                className="mt-8 inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-bold text-violet transition-transform hover:-translate-y-0.5"
              >
                {user
                  ? "Profilinden Sürücü rolüne geç"
                  : "Kayıt ol, sonra Sürücü rolüne geç"}
                <Icon name="arrow" className="h-4 w-4" />
              </Link>
            </article>

            <article className="rounded-3xl bg-white p-8 shadow-sm ring-1 ring-black/5 sm:p-10">
              <span className="grid h-14 w-14 place-items-center rounded-2xl bg-sea text-mint-ink">
                <Icon name="user" className="h-7 w-7" />
              </span>
              <h3 className="mt-5 text-2xl font-extrabold">Yolcuysan</h3>
              <ul className="mt-5 space-y-3 text-muted">
                {passengerPerks.map((perk) => (
                  <li key={perk} className="flex gap-3">
                    <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-sea text-mint-ink">
                      <Icon name="check" className="h-3.5 w-3.5" />
                    </span>
                    {perk}
                  </li>
                ))}
              </ul>
              <Link
                href={user ? "/events" : "/kayit"}
                className="mt-8 inline-flex items-center gap-2 rounded-full bg-night px-6 py-3 text-sm font-bold text-white transition-transform hover:-translate-y-0.5"
              >
                {user ? "Etkinliklere göz at" : "Hesap oluştur"}
                <Icon name="arrow" className="h-4 w-4" />
              </Link>
            </article>
          </div>
        </div>
      </section>

      <section className="px-6 py-12 sm:py-24">
        <div className="reveal mx-auto max-w-3xl">
          <h2 className="text-center text-2xl font-extrabold tracking-tight sm:text-4xl">
            Sık sorulan sorular
          </h2>
          <div className="mt-8 space-y-3">
            {faqs.map((faq) => (
              <details
                key={faq.q}
                className="group rounded-2xl bg-white p-5 ring-1 ring-black/5"
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-bold [&::-webkit-details-marker]:hidden">
                  {faq.q}
                  <span
                    aria-hidden="true"
                    className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-lilac text-lg text-violet transition-transform group-open:rotate-45"
                  >
                    +
                  </span>
                </summary>
                <p className="mt-3 leading-relaxed text-muted">{faq.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="px-6 pb-4">
        <div className="reveal relative mx-auto max-w-5xl overflow-hidden rounded-3xl bg-linear-to-br from-violet to-[#9a6bff] px-8 py-12 text-center text-white sm:py-20">
          <Sparkle className="absolute right-8 top-8 h-8 w-8 text-white/40" />
          <Sparkle className="absolute bottom-8 left-10 h-6 w-6 text-mint" />
          <p className="font-hand text-3xl sm:text-4xl">
            iyi müzik, iyi insanlar, daha iyi yolculuklar.
          </p>
          <h2 className="mx-auto mt-4 max-w-2xl text-2xl font-extrabold tracking-tight sm:text-5xl">
            Boş koltuğun birine yol olsun.
          </h2>
          <p className="mx-auto mt-4 max-w-lg text-white/80">
            Sürücüysen yolculuğunu oluştur, yolcuysan sana uygun olanı bul.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <Link
              href="/events"
              className="rounded-full bg-white px-8 py-4 text-base font-bold text-violet transition-transform hover:-translate-y-0.5"
            >
              Etkinlikleri Keşfet
            </Link>
            <Link
              href={user ? "/panel" : "/giris"}
              className="rounded-full px-8 py-4 text-base font-bold text-white ring-1 ring-white/40 transition-colors hover:bg-white/10"
            >
              {user ? "Profilime git" : "Giriş Yap"}
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}