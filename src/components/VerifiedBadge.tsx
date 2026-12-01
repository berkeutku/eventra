import Icon from "@/components/Icons";

// declared: gerçek etkinlikte kullanıcının kendi beyanı (biletimGO doğrulaması henüz yok).
export default function VerifiedBadge({
  label,
  declared = false,
}: {
  label?: string;
  declared?: boolean;
}) {
  if (declared) {
    return (
      <span
        title="Kullanıcı bu etkinliğe bileti olduğunu beyan etti. Bilet henüz biletimGO üzerinden doğrulanmadı."
        className="inline-flex items-center gap-1 rounded-full bg-sun/25 px-2.5 py-0.5 text-xs font-bold text-[#6b3d00]"
      >
        <Icon name="ticket" className="h-3 w-3" />
        {label ?? "Bilet beyanı · doğrulanmadı"}
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-sea px-2.5 py-0.5 text-xs font-bold text-mint-ink">
      <Icon name="check" className="h-3 w-3" />
      {label ?? "Bilet doğrulandı (demo)"}
    </span>
  );
}
