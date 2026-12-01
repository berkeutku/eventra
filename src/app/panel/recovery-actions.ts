"use server";

import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import {
  LOGIN_WINDOW_MINUTES,
  isLoginBlocked,
  recordFailedLogin,
} from "@/lib/login-throttle";
import { verifyPassword } from "@/lib/password";
import { createRecoveryCode } from "@/lib/recovery-code";

export type RecoveryCodeState = {
  code?: string;
  message?: string;
};

// Kod oluşturmak için mevcut parola istenir: açık kalmış bir oturumu ele geçiren biri kod üretemesin.
export async function createRecoveryCodeAction(
  _previous: RecoveryCodeState,
  formData: FormData,
): Promise<RecoveryCodeState> {
  const user = await getCurrentUser();

  if (!user) {
    return { message: "Oturum bulunamadı. Lütfen tekrar giriş yap." };
  }

  const password = String(formData.get("password") ?? "");

  if (!password || password.length > 128) {
    return { message: "Mevcut parolanı gir." };
  }

  try {
    if (await isLoginBlocked(user.email)) {
      return {
        message: `Çok fazla hatalı deneme yaptın. Güvenlik için ${LOGIN_WINDOW_MINUTES} dakika sonra tekrar dene.`,
      };
    }

    const [row] = await db
      .select({ passwordHash: users.passwordHash })
      .from(users)
      .where(eq(users.id, user.id))
      .limit(1);

    if (!row || !(await verifyPassword(password, row.passwordHash))) {
      await recordFailedLogin(user.email);
      return { message: "Parola hatalı." };
    }

    return { code: await createRecoveryCode(user.id) };
  } catch (error) {
    console.error(
      "Kurtarma kodu oluşturulamadı:",
      error instanceof Error ? error.message : "bilinmeyen hata",
    );
    return { message: "Kod oluşturulamadı. Lütfen biraz sonra tekrar dene." };
  }
}
