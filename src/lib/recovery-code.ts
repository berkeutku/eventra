import { eq } from "drizzle-orm";
import { db } from "../db";
import { sessions, users } from "../db/schema";
import {
  clearFailedLogins,
  isLoginBlocked,
  recordFailedLogin,
} from "./login-throttle";
import { hashPassword, verifyPassword } from "./password";
import { MAX_PASSWORD, MIN_PASSWORD } from "./password-change";
import { generateRecoveryCode, normalizeRecoveryCode } from "./recovery-code-rules";

// Bu dosya hem uygulamadan hem test betiğinden çağrıldığı için göreli içe aktarımlar kullanıyor.
// E-posta gönderilmez: kullanıcı kodu kendisi saklar, unutursa kodla yeni parola belirler.

// Yeni kod üretir, eskisini geçersiz kılar ve kodu (yalnızca bir kez) döndürür.
export async function createRecoveryCode(userId: string): Promise<string> {
  const code = generateRecoveryCode();
  const recoveryCodeHash = await hashPassword(normalizeRecoveryCode(code) as string);

  await db
    .update(users)
    .set({ recoveryCodeHash, recoveryCodeCreatedAt: new Date() })
    .where(eq(users.id, userId));

  return code;
}

export async function getRecoveryCodeDate(userId: string): Promise<Date | null> {
  const [row] = await db
    .select({ createdAt: users.recoveryCodeCreatedAt, hash: users.recoveryCodeHash })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  return row?.hash ? (row.createdAt ?? null) : null;
}

export type RecoveryResetStatus =
  | { status: "reset"; userId: string }
  | { status: "invalid" | "blocked" | "too_short" | "too_long" };

let dummyHash: Promise<string> | undefined;

function getDummyHash(): Promise<string> {
  dummyHash ??= hashPassword("EVENTRADUMMYCODE");
  return dummyHash;
}

// extraBlocked / extraRecord: e-posta dışındaki ek sayaç (ör. IP özeti). Hatalı denemeler giriş sayacına yazılır.
export async function resetPasswordWithCode(input: {
  email: string;
  code: unknown;
  newPassword: unknown;
  extraBlocked?: () => Promise<boolean>;
  extraRecord?: () => Promise<void>;
}): Promise<RecoveryResetStatus> {
  const email = input.email.trim().toLowerCase();
  const next = input.newPassword;

  if (typeof next !== "string" || next.length < MIN_PASSWORD) {
    return { status: "too_short" };
  }

  if (next.length > MAX_PASSWORD) {
    return { status: "too_long" };
  }

  if (
    (await isLoginBlocked(email)) ||
    (input.extraBlocked ? await input.extraBlocked() : false)
  ) {
    return { status: "blocked" };
  }

  const recordFailure = async () => {
    await recordFailedLogin(email);

    if (input.extraRecord) {
      await input.extraRecord();
    }
  };

  const code = normalizeRecoveryCode(input.code);
  const [user] =
    email.length > 0 && email.length <= 254
      ? await db
          .select({ id: users.id, hash: users.recoveryCodeHash })
          .from(users)
          .where(eq(users.email, email))
          .limit(1)
      : [];

  // Kullanıcı ya da kod yoksa da aynı sürede bir özet hesabı yapılır (hangi hesapların var olduğu sızmasın).
  if (!user?.hash || !code) {
    await verifyPassword(code ?? "X", await getDummyHash());
    await recordFailure();
    return { status: "invalid" };
  }

  if (!(await verifyPassword(code, user.hash))) {
    await recordFailure();
    return { status: "invalid" };
  }

  const passwordHash = await hashPassword(next);

  // Kod tek kullanımlıktır; parola değişir ve tüm açık oturumlar kapanır.
  await db
    .update(users)
    .set({ passwordHash, recoveryCodeHash: null, recoveryCodeCreatedAt: null })
    .where(eq(users.id, user.id));
  await db.delete(sessions).where(eq(sessions.userId, user.id));
  await clearFailedLogins(email);

  return { status: "reset", userId: user.id };
}
