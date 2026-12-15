// İş ortaklarının gerçek logoları. biletimGO logosu projede (public/partners), bilet.com logosu
// bilet.com'un kendi sunucusundan (static.bilet.com) gelir. Logolar yalnızca bilginin ve
// bilet satışının hangi ortaktan geldiğini göstermek için kullanılır.

export type Partner = "biletimgo" | "biletcom";

const LOGOS: Record<Partner, { name: string; light: string; dark: string; ratio: number }> = {
  biletimgo: {
    name: "biletimGO",
    light: "/partners/biletimgo-logo.png",
    dark: "/partners/biletimgo-logo.png",
    ratio: 320 / 70,
  },
  biletcom: {
    name: "bilet.com",
    light: "https://static.bilet.com/www.bilet.com.svg",
    dark: "https://static.bilet.com/www.bilet.com-white.svg",
    ratio: 5787 / 1600,
  },
};

export function partnerName(partner: Partner): string {
  return LOGOS[partner].name;
}

// tone="light": açık zemin üzerinde (koyu logo), tone="dark": koyu zemin üzerinde (beyaz logo).
export function PartnerLogo({
  partner,
  tone = "light",
  className = "h-5 w-auto",
}: {
  partner: Partner;
  tone?: "light" | "dark";
  className?: string;
}) {
  const logo = LOGOS[partner];
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={tone === "dark" ? logo.dark : logo.light}
      alt={logo.name}
      width={Math.round(40 * logo.ratio)}
      height={40}
      loading="lazy"
      decoding="async"
      className={`object-contain ${className}`}
    />
  );
}

// Kartların köşesindeki beyaz rozet: "Bu bilgi/bilet şu ortaktan".
export function PartnerBadge({
  partner,
  className = "",
  size = "sm",
}: {
  partner: Partner;
  className?: string;
  size?: "sm" | "md";
}) {
  return (
    <span
      className={`inline-flex items-center rounded-full bg-white shadow-sm ring-1 ring-black/5 ${
        size === "md" ? "px-3.5 py-1.5" : "px-2.5 py-1"
      } ${className}`}
      title={`Kaynak: ${partnerName(partner)}`}
    >
      <PartnerLogo partner={partner} className={size === "md" ? "h-5 w-auto" : "h-4 w-auto"} />
    </span>
  );
}
