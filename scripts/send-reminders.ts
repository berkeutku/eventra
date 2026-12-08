import "dotenv/config";
import { writeRideReminders } from "../src/lib/ride-reminders";

// Elle deneme: yarının yolculukları için hatırlatma bildirimlerini yazar (aynı kişiye ikinci kez yazmaz).
// Telefon bildirimi göndermez; bildirimler uygulama içindeki Bildirimler sayfasında görünür.
writeRideReminders()
  .then((result) => {
    console.log(`yarınki yolculuk: ${result.rides} | yazılan bildirim: ${result.written}`);
    process.exit(0);
  })
  .catch((error) => {
    console.error("Hata:", error instanceof Error ? error.message : "bilinmeyen hata");
    process.exit(1);
  });
