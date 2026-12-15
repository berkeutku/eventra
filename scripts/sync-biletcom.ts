import "dotenv/config";
import { runBiletcomSync } from "../src/lib/biletcom/sync";

// Kullanım:
//   npx tsx scripts/sync-biletcom.ts           -> DENEME MODU (veritabanına hiçbir şey yazmaz)
//   npx tsx scripts/sync-biletcom.ts --apply   -> gerçekten yazar
// Kimlik bilgileri yalnızca .env'den okunur ve hiçbir yerde yazdırılmaz.

async function main() {
  const apply = process.argv.includes("--apply");
  console.log(apply ? "bilet.com MOD: GERÇEK YAZMA (--apply)" : "bilet.com MOD: deneme (hiçbir şey yazılmaz)");

  const result = await runBiletcomSync({ apply });

  console.log("durum:", result.status, result.errorCode ? `(${result.errorCode})` : "");
  console.log("listelenen:", result.listed, "| ayrıntısı alınamayan:", result.failedDetails, "| geçerli:", result.valid);
  console.log("atlama nedenleri:", JSON.stringify(result.skipped));
  console.log("eklenecek/eklenen:", result.inserted, "| güncellenecek/güncellenen:", result.updated, "| pasifleşecek/pasifleşen:", result.deactivated);

  if (result.status === "no_config") {
    console.log(".env içinde BILETCOM_API_URL, BILETCOM_CLIENT_ID ve BILETCOM_CLIENT_SECRET olmalı.");
  }

  if (result.status !== "dry_run" && result.status !== "success") {
    process.exitCode = 1;
  }
}

main()
  .catch(() => {
    console.log("Beklenmeyen hata.");
    process.exitCode = 1;
  })
  .finally(() => {
    process.exit(process.exitCode ?? 0);
  });
