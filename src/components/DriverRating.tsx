// Sürücünün güven bilgisi: puan (varsa), kaç yolculuk açtığı ya da "Yeni sürücü".
export default function DriverRating({
  rating,
  count,
  trips,
  tone = "dark",
}: {
  rating?: number | null;
  count?: number;
  trips?: number;
  tone?: "dark" | "light";
}) {
  const hasRating = Boolean(count) && rating !== null && rating !== undefined;
  const chip = `inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold`;
  const neutral = tone === "light" ? "bg-white/20 text-white" : "bg-lilac text-violet";

  return (
    <>
      {hasRating ? (
        <span
          aria-label={`Sürücü puanı 5 üzerinden ${rating!.toFixed(1).replace(".", ",")}, ${count} değerlendirme`}
          className={`${chip} ${tone === "light" ? "bg-white/20 text-white" : "bg-[#fff3d6] text-[#7a4b00]"}`}
        >
          <span aria-hidden="true">★</span>
          {rating!.toFixed(1).replace(".", ",")}
          <span aria-hidden="true" className="font-normal opacity-80">
            ({count})
          </span>
        </span>
      ) : null}
      {trips !== undefined && trips > 1 ? (
        <span className={`${chip} ${neutral}`}>{trips} yolculuk</span>
      ) : trips !== undefined && !hasRating ? (
        <span className={`${chip} ${neutral}`}>Yeni sürücü</span>
      ) : null}
    </>
  );
}
