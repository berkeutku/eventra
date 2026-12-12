import type { Metadata, Viewport } from "next";
import { unstable_rethrow } from "next/navigation";
import { Caveat, Plus_Jakarta_Sans } from "next/font/google";
import AuthProvider from "@/components/AuthProvider";
import BottomNav from "@/components/BottomNav";
import Footer from "@/components/Footer";
import Header from "@/components/Header";
import NavProgress from "@/components/NavProgress";
import { Suspense } from "react";
import { Analytics } from "@vercel/analytics/next";
import ServiceWorkerRegister from "@/components/ServiceWorkerRegister";
import SplashScreen from "@/components/SplashScreen";
import ToastProvider from "@/components/Toast";
import UnreadProvider from "@/components/UnreadProvider";
import { getCurrentUser, type AuthUser } from "@/lib/auth";
import { SITE_URL } from "@/lib/site";
import { countUnread } from "@/lib/notifications";
import { SPLASH_INLINE_SCRIPT } from "@/lib/splash-rules";
import "./globals.css";

const SITE_TITLE = "Eventra | Your Event. Your Route.";
const SITE_DESCRIPTION =
  "Konser, tiyatro, stand-up ve festivale giden insanları ortak yolculukta buluşturan platform. Biletin biletimGO'dan, dönüşün Eventra'dan: yol masrafını paylaş, eve birlikte dön.";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin", "latin-ext"],
  variable: "--font-jakarta",
});

const caveat = Caveat({
  subsets: ["latin", "latin-ext"],
  variable: "--font-caveat",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: SITE_TITLE,
  description: SITE_DESCRIPTION,
  icons: {
    icon: [{ url: "/icon.png?v=3", type: "image/png", sizes: "512x512" }],
    apple: "/icons/apple-touch-icon.png?v=3",
  },
  appleWebApp: {
    title: "Eventra",
  },
  openGraph: {
    type: "website",
    url: SITE_URL,
    siteName: "Eventra",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    locale: "tr_TR",
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
  },
};

export const viewport: Viewport = {
  themeColor: "#6c4dff",
};

async function loadUser(): Promise<AuthUser | null> {
  try {
    return await getCurrentUser();
  } catch (error) {
    unstable_rethrow(error);
    console.error("Oturum okunamadı:", error);
    return null;
  }
}

async function loadUnread(user: AuthUser | null): Promise<number> {
  if (!user) {
    return 0;
  }

  try {
    return await countUnread(user.id);
  } catch (error) {
    unstable_rethrow(error);
    console.error("Bildirim sayısı okunamadı:", error);
    return 0;
  }
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await loadUser();
  const unread = await loadUnread(user);

  return (
    <html lang="tr" data-scroll-behavior="smooth" suppressHydrationWarning className={`${jakarta.variable} ${caveat.variable}`}>
      <body className="flex min-h-screen flex-col pb-[calc(4.75rem_+_env(safe-area-inset-bottom))] antialiased sm:pb-0">
        <script dangerouslySetInnerHTML={{ __html: SPLASH_INLINE_SCRIPT }} />
        <SplashScreen />
        <Suspense fallback={null}>
          <NavProgress />
        </Suspense>
        <AuthProvider user={user}>
          <UnreadProvider initial={unread}>
            <ToastProvider>
              <Header />
              <div className="flex-1">{children}</div>
              <Footer />
              <BottomNav />
            </ToastProvider>
          </UnreadProvider>
        </AuthProvider>
        <ServiceWorkerRegister />
        <Analytics />
      </body>
    </html>
  );
}