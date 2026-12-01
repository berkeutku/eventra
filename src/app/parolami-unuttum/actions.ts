"use server";

import { redirect } from "next/navigation";
import { createSession } from "@/lib/auth";
import { readClientIp } from "@/lib/client-ip";
import {
  LOGIN_WINDOW_MINUTES,
  MAX_FAILED_PER_IP,
  ipThrottleKey,
  isLoginBlocked,
  recordFailedLogin,
} from "@/lib/login-throttle";
import { MAX_PASSWORD, MIN_PASSWORD } from "@/lib/password-change";
import { resetPasswordWithCode } from "@/lib/recovery-code";

export type ResetField = "email" | "code" | "next" | "confirm";

export type ResetState = {
  message?: string;
  errors?: Partial<Record<ResetField, string>>;
  values?: { email: string };
};

export async function resetPasswordAction(
  _previous: ResetState,
  formData: FormData,
): Promise<ResetState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const code = String(formData.get("code") ?? "");
  const next = String(formData.get("next") ?? "");
  const confirm = String(formData.get("confirm") ?? "");
  const values = { email };
  const errors: NonNullable<ResetState["errors"]> = {};

  if (!email) {
    errors.email = "E-posta adresini gir.";
  }

  if (!code.trim()) {
    errors.code = "Kurtarma kodunu gir.";
  }

  if (next.length < MIN_PASSWORD) {
    errors.next = `Yeni parola en az ${MIN_PASSWORD} karakter olmalı.`;
  } else if (next.length > MAX_PASSWORD) {
    errors.next = `Yeni parola en fazla ${MAX_PASSWORD} karakter olabilir.`;
  } else if (next !== confirm) {
    errors.confirm = "Parolalar aynı değil.";
  }

  if (Object.keys(errors).length > 0) {
    return { errors, values };
  }

  const ip = await readClientIp();
  const ipKey = ip ? ipThrottleKey(ip) : null;
  let userId: string | null = null;

  try {
    const result = await resetPasswordWithCode({
      email,
      code,
      newPassword: next,
      extraBlocked: ipKey
        ? () => isLoginBlocked(ipKey, MAX_FAILED_PER_IP)
        : undefined,
      extraRecord: ipKey ? () => recordFailedLogin(ipKey) : undefined,
    });

    if (result.status === "blocked") {
      return {
        message: `Çok fazla hatalı deneme yaptın. Güvenlik için ${LOGIN_WINDOW_MINUTES} dakika sonra tekrar dene.`,
        values,
      };
    }

    if (result.status !== "reset") {
      return { message: "E-posta ya da kurtarma kodu hatalı.", values };
    }

    userId = result.userId;
    await createSession(userId);
  } catch (error) {
    console.error(
      "Parola sıfırlanamadı:",
      error instanceof Error ? error.message : "bilinmeyen hata",
    );
    return {
      message: "İşlem tamamlanamadı. Lütfen biraz sonra tekrar dene.",
      values,
    };
  }

  redirect("/panel/ayarlar?kurtarma=kullanildi#kurtarma-kodu");
}
