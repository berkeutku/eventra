import "dotenv/config";
import { eq } from "drizzle-orm";
import { db } from "../src/db";
import { sessions, users } from "../src/db/schema";
import { clearFailedLogins } from "../src/lib/login-throttle";
import { hashPassword, verifyPassword } from "../src/lib/password";
import { createRecoveryCode, getRecoveryCodeDate, resetPasswordWithCode } from "../src/lib/recovery-code";
import { generateRecoveryCode, normalizeRecoveryCode } from "../src/lib/recovery-code-rules";

let passed = 0;
let failed = 0;

function check(name: string, ok: boolean) {
  if (ok) {
    passed += 1;
    console.log(`  geçti: ${name}`);
  } else {
    failed += 1;
    console.log(`  BAŞARISIZ: ${name}`);
  }
}

async function main() {
  const sample = generateRecoveryCode();
  check("kod biçimi XXXX-XXXX-XXXX-XXXX", /^[A-Z2-9]{4}(-[A-Z2-9]{4}){3}$/.test(sample));
  check("küçük harf ve boşluklu girdi kabul edilir", normalizeRecoveryCode(sample.toLowerCase().replace(/-/g, " ")) === sample.replace(/-/g, ""));
  check("eksik karakterli kod reddedilir", normalizeRecoveryCode("ABCD-EFGH") === null);
  check("alfabede olmayan karakter reddedilir", normalizeRecoveryCode("ABCD-EFGH-JKLM-NPQ0") === null);
  check("metin olmayan girdi reddedilir", normalizeRecoveryCode(42) === null);
  check("iki kod farklıdır", generateRecoveryCode() !== generateRecoveryCode());

  const email = `recovery-${Date.now()}@recovery-test.invalid`;
  const [user] = await db
    .insert(users)
    .values({ name: "Kurtarma Test", email, passwordHash: await hashPassword("eski-parola-123"), role: "passenger" })
    .returning({ id: users.id });

  try {
    check("başta kod yok", (await getRecoveryCodeDate(user.id)) === null);

    const none = await resetPasswordWithCode({ email, code: sample, newPassword: "yeni-parola-123" });
    check("kod oluşturulmadan sıfırlama reddedilir", none.status === "invalid");
    await clearFailedLogins(email);

    const code = await createRecoveryCode(user.id);
    check("kod oluşturulunca tarihi görünür", (await getRecoveryCodeDate(user.id)) !== null);

    const [stored] = await db.select({ hash: users.recoveryCodeHash }).from(users).where(eq(users.id, user.id));
    check("kodun kendisi saklanmaz", Boolean(stored.hash) && !(stored.hash ?? "").includes(code.replace(/-/g, "")));

    const wrong = await resetPasswordWithCode({ email, code: generateRecoveryCode(), newPassword: "yeni-parola-123" });
    check("yanlış kod reddedilir", wrong.status === "invalid");

    const short = await resetPasswordWithCode({ email, code, newPassword: "kisa" });
    check("kısa parola reddedilir", short.status === "too_short");

    const other = await resetPasswordWithCode({ email: "yok@recovery-test.invalid", code, newPassword: "yeni-parola-123" });
    check("başka e-postayla aynı kod çalışmaz", other.status === "invalid");
    await clearFailedLogins("yok@recovery-test.invalid");
    await clearFailedLogins(email);

    await db.insert(sessions).values({ id: `recovery-test-${Date.now()}`, userId: user.id, expiresAt: new Date(Date.now() + 3_600_000) });

    const ok = await resetPasswordWithCode({ email: email.toUpperCase(), code: code.toLowerCase(), newPassword: "yeni-parola-123" });
    check("doğru kodla parola değişir (büyük/küçük harf fark etmez)", ok.status === "reset");

    const [after] = await db.select({ passwordHash: users.passwordHash, hash: users.recoveryCodeHash }).from(users).where(eq(users.id, user.id));
    check("yeni parola geçerli", await verifyPassword("yeni-parola-123", after.passwordHash));
    check("kod kullanıldıktan sonra silinir", after.hash === null);

    const left = await db.select({ id: sessions.id }).from(sessions).where(eq(sessions.userId, user.id));
    check("tüm oturumlar kapatılır", left.length === 0);

    const again = await resetPasswordWithCode({ email, code, newPassword: "baska-parola-123" });
    check("aynı kod ikinci kez kullanılamaz", again.status === "invalid");
  } finally {
    await clearFailedLogins(email);
    await db.delete(users).where(eq(users.id, user.id));
  }

  console.log(`\n${passed} test geçti, ${failed} test başarısız.`);

  if (failed > 0) {
    process.exitCode = 1;
  }
}

main()
  .catch((error) => {
    console.error("Test çalışırken hata oluştu:", error instanceof Error ? error.message : "bilinmeyen hata");
    process.exitCode = 1;
  })
  .finally(() => {
    process.exit(process.exitCode ?? 0);
  });
