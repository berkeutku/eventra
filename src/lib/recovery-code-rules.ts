import { randomInt } from "node:crypto";

// Saf kurallar: veritabanı içermez, test betiğinden de içe aktarılabilir.
// Kurtarma kodu biçimi: XXXX-XXXX-XXXX-XXXX (16 karakter, 32 harfli alfabe: yaklaşık 80 bit).
// Karıştırılan karakterler (0, 1, I, O) alfabede yok.
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const RECOVERY_CODE_LENGTH = 16;

export function generateRecoveryCode(): string {
  let body = "";

  for (let i = 0; i < RECOVERY_CODE_LENGTH; i++) {
    body += ALPHABET[randomInt(ALPHABET.length)];
  }

  return formatRecoveryCode(body);
}

export function formatRecoveryCode(body: string): string {
  return body.match(/.{1,4}/g)?.join("-") ?? body;
}

// "abcd efgh-..." gibi girdileri "ABCDEFGH..." biçimine getirir, geçersizse null döner.
export function normalizeRecoveryCode(input: unknown): string | null {
  if (typeof input !== "string" || input.length > 40) {
    return null;
  }

  const cleaned = input.toUpperCase().replace(/[\s-]/g, "");

  if (cleaned.length !== RECOVERY_CODE_LENGTH) {
    return null;
  }

  for (const character of cleaned) {
    if (!ALPHABET.includes(character)) {
      return null;
    }
  }

  return cleaned;
}
