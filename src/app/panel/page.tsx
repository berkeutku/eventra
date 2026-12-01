import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import PanelGate from "@/components/PanelGate";
import ProfileHome from "@/components/ProfileHome";
import { getCurrentUser } from "@/lib/auth";
import { listFavoriteEvents } from "@/lib/favorites";
import { getOnboardingData } from "@/lib/onboarding";
import { legacyTabPath } from "@/lib/panel-tabs";
import { getProfileData, getProfileStats } from "@/lib/profile";
import { getRecoveryCodeDate } from "@/lib/recovery-code";
import { getRidesForDriver, getRidesForPassenger } from "@/lib/ride-queries";
import { buildStats } from "@/lib/stats";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Profilim | Eventra",
  description: "Eventra profilin: yolculukların, favorilerin ve hesap ayarların.",
};

type Props = {
  searchParams: Promise<{ sekme?: string | string[] }>;
};

export default async function PanelPage({ searchParams }: Props) {
  const { sekme } = await searchParams;
  const legacy = legacyTabPath(sekme);

  if (legacy) {
    redirect(legacy);
  }

  const user = await getCurrentUser();

  if (!user) {
    return <PanelGate next="/panel" />;
  }

  const [driverRides, passengerRides, favorites, onboarding, profile, profileStats, recoveryDate] =
    await Promise.all([
      getRidesForDriver(user.id),
      getRidesForPassenger(user.id),
      listFavoriteEvents(user.id),
      getOnboardingData(user.id),
      getProfileData(user.id),
      getProfileStats(user.id),
      getRecoveryCodeDate(user.id),
    ]);

  if (!profile) {
    return <PanelGate next="/panel" />;
  }

  const stats = buildStats(driverRides, passengerRides);
  const earned = stats.badges.filter((badge) => badge.earned).length;

  return (
    <main className="px-6 py-10 sm:py-16">
      <div className="mx-auto max-w-2xl">
        {!recoveryDate && (
          <div
            role="status"
            className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-sun/20 p-4 ring-1 ring-sun/40"
          >
            <p className="text-sm text-ink">
              <strong>Kurtarma kodun yok.</strong> Parolanı unutursan hesabına
              ancak bu kodla geri dönebilirsin.
            </p>
            <Link
              href="/panel/ayarlar#kurtarma-kodu"
              className="rounded-full bg-violet px-4 py-2 text-sm font-bold text-white hover:bg-sky"
            >
              Kod oluştur
            </Link>
          </div>
        )}
        <ProfileHome
          user={user}
          profile={profile}
          profileStats={profileStats}
          driverRides={driverRides}
          passengerRides={passengerRides}
          favoritesCount={favorites.length}
          earnedBadges={earned}
          totalBadges={stats.badges.length}
          verifiedCount={onboarding.verifiedCount}
          latestVerified={onboarding.latestVerified}
          pushEnabled={onboarding.pushEnabled}
        />
      </div>
    </main>
  );
}
