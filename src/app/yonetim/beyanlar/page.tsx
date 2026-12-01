import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { isAdminEmail } from "@/lib/admin";
import { listDeclarations } from "@/lib/admin-tickets";
import { getCurrentUser } from "@/lib/auth";
import { revokeDeclarationAction } from "./actions";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Bilet beyanları | Eventra",
  robots: { index: false, follow: false },
};

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const methodLabels: Record<string, string> = {
  self_declared: "Beyan",
  code: "Örnek kod (demo)",
  provider: "biletimGO doğrulaması",
};

function formatDate(date: Date): string {
  return date.toLocaleString("tr-TR", {
    day: "numeric",
    month: "long",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Europe/Istanbul",
  });
}

function resultMessage(raw: string | undefined): string | null {
  if (!raw) {
    return null;
  }

  const match = /^kaldirildi-(\d+)-(\d+)$/.exec(raw);

  if (match) {
    const parts = ["Kayıt kaldırıldı ve kullanıcıya bildirim gönderildi."];

    if (match[1] !== "0") {
      parts.push(`${match[1]} yolculuğu silindi (yolculara iptal bildirimi gitti).`);
    }

    if (match[2] !== "0") {
      parts.push(`${match[2]} yolculuktan çıkarıldı.`);
    }

    return parts.join(" ");
  }

  return raw === "bulunamadi"
    ? "Kayıt bulunamadı, daha önce kaldırılmış olabilir."
    : "İşlem tamamlanamadı. Sunucu kayıtlarına bak.";
}

export default async function DeclarationsAdminPage({
  searchParams,
}: {
  searchParams: Promise<{ kullanici?: string; sonuc?: string }>;
}) {
  const user = await getCurrentUser();

  // Yönetici olmayanlar sayfanın varlığını bile görmez.
  if (!user || !isAdminEmail(user.email)) {
    notFound();
  }

  const { kullanici, sonuc } = await searchParams;
  const userFilter = kullanici && UUID_PATTERN.test(kullanici) ? kullanici : undefined;
  const rows = await listDeclarations(userFilter);
  const back = userFilter ? `/yonetim/beyanlar?kullanici=${userFilter}` : "/yonetim/beyanlar";
  const message = resultMessage(sonuc);

  return (
    <main className="px-6 py-10 sm:py-16">
      <div className="mx-auto max-w-4xl">
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
          Bilet beyanları
        </h1>
        <p className="mt-2 text-muted">
          {userFilter
            ? "Bu kullanıcının tüm bilet kayıtları."
            : "Gerçek etkinliklerde verilen en yeni 100 beyan."}{" "}
          Sahte beyan şikâyeti geldiğinde kaydı buradan kaldırabilirsin. Kaldırılan
          kullanıcıya uygulama içi bildirim gider.
        </p>
        <div className="mt-3 flex flex-wrap gap-4">
          <Link
            href="/yonetim/raporlar"
            className="inline-flex min-h-11 items-center text-sm font-bold text-violet hover:underline"
          >
            &larr; Şikâyetler
          </Link>
          {userFilter && (
            <Link
              href="/yonetim/beyanlar"
              className="inline-flex min-h-11 items-center text-sm font-bold text-violet hover:underline"
            >
              Tüm beyanlar
            </Link>
          )}
        </div>

        {message && (
          <p role="status" className="mt-6 rounded-2xl bg-sea p-4 text-sm font-bold text-mint-ink">
            {message}
          </p>
        )}

        {rows.length === 0 ? (
          <p className="mt-8 rounded-3xl bg-white p-8 text-center text-muted ring-1 ring-black/5">
            Kayıt yok.
          </p>
        ) : (
          <ul className="mt-8 space-y-4">
            {rows.map((row) => (
              <li key={row.id} className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-black/5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-sun/25 px-3 py-1 text-xs font-extrabold text-ink">
                    {methodLabels[row.method] ?? row.method}
                  </span>
                  <span className="ml-auto text-xs text-muted">{formatDate(row.verifiedAt)}</span>
                </div>
                <p className="mt-3 text-sm text-ink">
                  <Link
                    href={`/profil/${row.userId}`}
                    className="font-bold text-violet hover:underline"
                  >
                    {row.userName}
                  </Link>{" "}
                  ·{" "}
                  <Link href={`/events/${row.eventId}`} className="font-bold hover:underline">
                    {row.eventTitle}
                  </Link>{" "}
                  <span className="text-muted">({formatDate(row.startsAt)})</span>
                </p>
                <p className="mt-1 text-sm text-muted">
                  Bu etkinlikte {row.drivingCount} yolculuğu var, {row.ridingCount} yolculuğa katılmış.
                  {!userFilter && (
                    <>
                      {" "}
                      <Link
                        href={`/yonetim/beyanlar?kullanici=${row.userId}`}
                        className="font-bold text-violet hover:underline"
                      >
                        Kişinin tüm kayıtları
                      </Link>
                    </>
                  )}
                </p>

                <form action={revokeDeclarationAction} className="mt-4 flex flex-wrap items-center gap-4">
                  <input type="hidden" name="id" value={row.id} />
                  <input type="hidden" name="back" value={back} />
                  <label className="flex items-center gap-2 text-sm text-ink">
                    <input
                      type="checkbox"
                      name="removeFromRides"
                      className="h-5 w-5 accent-violet"
                    />
                    Bu etkinlikteki yolculuklarından da çıkar
                  </label>
                  <button
                    type="submit"
                    className="inline-flex min-h-11 items-center rounded-full bg-coral px-5 text-sm font-bold text-white transition-colors hover:bg-coral-ink"
                  >
                    Kaydı kaldır
                  </button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </div>
    </main>
  );
}
