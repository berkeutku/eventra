"use client";

import { useActionState, useState } from "react";
import {
  createRecoveryCodeAction,
  type RecoveryCodeState,
} from "@/app/panel/recovery-actions";

const initialState: RecoveryCodeState = {};

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("tr-TR", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Europe/Istanbul",
  });
}

export default function RecoveryCodeCard({
  createdAt,
  justUsed = false,
}: {
  createdAt: string | null;
  justUsed?: boolean;
}) {
  const [state, formAction, pending] = useActionState(
    createRecoveryCodeAction,
    initialState,
  );
  const [copied, setCopied] = useState(false);

  async function copy(code: string) {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <section
      id="kurtarma-kodu"
      className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-black/5 sm:p-8"
    >
      <h2 className="text-xl font-extrabold tracking-tight">Kurtarma kodu</h2>
      <p className="mt-2 text-sm text-muted">
        Parolanı unutursan bu kodla yeni parola belirleyebilirsin. Eventra
        e-posta göndermediği için hesabına geri dönmenin tek yolu budur. Kodu
        ekran görüntüsü alarak ya da not ederek güvenli bir yerde sakla.
      </p>

      {justUsed && !state.code && (
        <p role="status" className="mt-4 rounded-2xl bg-sun/20 p-4 text-sm font-bold text-ink">
          Kurtarma kodunla yeni parola belirledin. Kod tek kullanımlıktı;
          şimdi yeni bir kod oluştur.
        </p>
      )}

      {state.code ? (
        <div className="mt-5 rounded-2xl border-2 border-dashed border-violet/40 bg-lilac/50 p-5">
          <p className="text-sm font-bold text-ink">Yeni kurtarma kodun:</p>
          <p className="mt-3 select-all break-all font-mono text-2xl font-extrabold tracking-wider text-violet">
            {state.code}
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => copy(state.code as string)}
              className="rounded-full bg-violet px-5 py-2.5 text-sm font-bold text-white hover:bg-sky"
            >
              {copied ? "Kopyalandı" : "Kodu kopyala"}
            </button>
          </div>
          <p className="mt-4 text-sm text-coral-ink">
            Bu kod bir daha gösterilmeyecek. Sayfadan çıkmadan önce kaydet.
            Eski kodun (varsa) artık geçersiz.
          </p>
        </div>
      ) : (
        <>
          <p className="mt-4 text-sm font-bold text-ink">
            {createdAt
              ? `Geçerli bir kurtarma kodun var (${formatDate(createdAt)}). Yeni kod oluşturursan eskisi geçersiz olur.`
              : "Henüz kurtarma kodun yok."}
          </p>
          <form action={formAction} className="mt-4 space-y-4">
            <div>
              <label htmlFor="rc-password" className="block text-sm font-bold text-ink">
                Mevcut parola
              </label>
              <input
                id="rc-password"
                name="password"
                type="password"
                autoComplete="current-password"
                required
                className="mt-2 w-full rounded-xl border border-line bg-white px-4 py-3 text-base text-ink"
              />
            </div>
            {state.message && (
              <p role="alert" className="text-sm font-medium text-coral-ink">
                {state.message}
              </p>
            )}
            <button
              type="submit"
              disabled={pending}
              className="rounded-full bg-violet px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-sky disabled:cursor-not-allowed disabled:opacity-60"
            >
              {pending
                ? "Oluşturuluyor…"
                : createdAt
                  ? "Yeni kod oluştur"
                  : "Kurtarma kodu oluştur"}
            </button>
          </form>
        </>
      )}
    </section>
  );
}
