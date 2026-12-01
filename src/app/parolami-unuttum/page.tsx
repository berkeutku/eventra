import type { Metadata } from "next";
import { redirect } from "next/navigation";
import Icon from "@/components/Icons";
import ResetPasswordForm from "@/components/ResetPasswordForm";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Parolamı unuttum | Eventra",
  description: "Kurtarma kodunla Eventra hesabın için yeni parola belirle.",
};

export default async function ForgotPasswordPage() {
  if (await getCurrentUser()) {
    redirect("/panel/ayarlar");
  }

  return (
    <main className="px-6 py-10 sm:py-20">
      <div className="mx-auto max-w-xl">
        <span className="grid h-14 w-14 place-items-center rounded-2xl bg-violet text-white">
          <Icon name="shield" className="h-7 w-7" />
        </span>
        <h1 className="mt-5 text-3xl font-extrabold tracking-tight sm:text-5xl">
          Parolamı unuttum
        </h1>
        <p className="mt-4 text-lg text-muted">
          Ayarlar sayfasından oluşturduğun kurtarma koduyla yeni parola
          belirleyebilirsin. Kod tek kullanımlıktır; işlemden sonra diğer
          cihazlardaki oturumların kapanır.
        </p>

        <div className="mt-6 rounded-2xl bg-lilac p-4 text-sm text-muted">
          <p className="font-bold text-ink">Kurtarma kodun yok mu?</p>
          <p className="mt-1">
            Eventra e-posta göndermediği için kod olmadan parolanı sıfırlayamıyoruz.
            Bu durumda başka bir e-posta adresiyle yeni hesap açman gerekir. Hesabına girebildiğin
            zamanlarda Ayarlar &gt; Kurtarma kodu bölümünden kod oluşturmayı unutma.
          </p>
        </div>

        <ResetPasswordForm />
      </div>
    </main>
  );
}
