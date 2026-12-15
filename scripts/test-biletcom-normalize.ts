import {
  normalizeActivity,
  safeBiletcomUrl,
  withReferrer,
} from "../src/lib/biletcom/normalize";
import { dropGuardTriggered } from "../src/lib/biletcom/sync-rules";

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

const listItem = { id: 7, name: "Forest Kemerburgaz", slug: "forest-kemerburgaz", description: "Kısa", min_price: 499, max_price: 1899 };
const detail = {
  status: "success",
  data: {
    activity: {
      name: "Forest Kemerburgaz",
      slug: "forest-kemerburgaz",
      url: "https://www.bilet.com/etkinlik/forest-kemerburgaz",
      affiliate_url: "https://www.bilet.com/etkinlik/forest-kemerburgaz?referrer=ONLYEVENTCO",
      logo: "https://static.bilet.com/images/logo.png",
      photos: ["https://static.bilet.com/images/ana.webp", "https://static.bilet.com/images/2.webp"],
      categories: ["Macera Parkı", "Tema Park", "Macera Parkı", "Aktivite", "Fazla"],
      firm: { name: "Firma", email: "gizli@ornek.com", phone: "05550000000" },
      description: "Forest Kemerburgaz kapılarını açıyor. Doğanın içinde macera parkuru ve daha fazlası.",
      details: "<h2>Başlık</h2><p>Ayrıntı</p>",
      min_price: 499,
    },
    options: [
      {
        name: "Seans",
        dates: { single_date: null, start_date: null },
        venue: { name: "Forest Kemerburgaz", city: "İstanbul", latitude: "41.1", longitude: "28.9" },
        prices: [{ amount: 499, commission: 74.85, third_party_commission: 37.42, currency: "TRY" }],
      },
    ],
  },
};

const result = normalizeActivity(listItem, detail);
check("geçerli kayıt dönüşür", result.ok);
if (result.ok) {
  const row = result.row;
  check("kimlik bc- önekli", row.id === "bc-7" && row.externalId === "7");
  check("başlık ve şehir", row.title === "Forest Kemerburgaz" && row.city === "İstanbul" && row.cityKey === "istanbul");
  check("mekan alınır", row.venue === "Forest Kemerburgaz");
  check("ortaklık bağlantısı kullanılır", row.ticketUrl.includes("referrer=ONLYEVENTCO"));
  check("ilk fotoğraf görsel olur", row.imageUrl === "https://static.bilet.com/images/ana.webp");
  check("kategoriler tekil ve en fazla 4", row.categories === "Macera Parkı · Tema Park · Aktivite · Fazla");
  check("en düşük fiyat", row.minPrice === 499);
  check("açıklama kısa metinden", row.description.startsWith("Forest Kemerburgaz kapılarını"));
  const stored = JSON.stringify(row);
  check("firma e-posta/telefonu saklanmaz", !stored.includes("gizli@ornek.com") && !stored.includes("05550000000"));
  check("komisyon saklanmaz", !stored.includes("74.85") && !stored.includes("37.42"));
}

const withCode = normalizeActivity(listItem, detail, "EVENTRA");
check("Eventra yönlendirme kodu varsa referrer değişir", withCode.ok && withCode.row.ticketUrl.endsWith("referrer=EVENTRA"));
check("geçersiz yönlendirme kodu yok sayılır", withReferrer("https://www.bilet.com/x?referrer=A", "kötü kod!") === "https://www.bilet.com/x?referrer=A");

check("başka alan adı reddedilir", safeBiletcomUrl("https://evil.com/x", "www.bilet.com") === null);
check("http reddedilir", safeBiletcomUrl("http://www.bilet.com/x", "www.bilet.com") === null);
check("javascript: reddedilir", safeBiletcomUrl("javascript:alert(1)", "www.bilet.com") === null);
check("kullanıcı adı içeren adres reddedilir", safeBiletcomUrl("https://a@www.bilet.com/x", "www.bilet.com") === null);

const noCity = normalizeActivity(listItem, { data: { ...detail.data, options: [] } });
check("şehri olmayan atlanır", !noCity.ok && noCity.reason === "no_city");

const badUrl = normalizeActivity(listItem, {
  data: { ...detail.data, activity: { ...detail.data.activity, url: "https://evil.com", affiliate_url: "https://evil.com" } },
});
check("güvenli bağlantısı olmayan atlanır", !badUrl.ok && badUrl.reason === "no_url");

const badImage = normalizeActivity(listItem, {
  data: { ...detail.data, activity: { ...detail.data.activity, photos: ["https://evil.com/a.png"], logo: "https://static.bilet.com/l.png" } },
});
check("yabancı görsel yerine logo kullanılır", badImage.ok && badImage.row.imageUrl === "https://static.bilet.com/l.png");

check("geçersiz kimlik atlanır", (() => { const r = normalizeActivity({ id: "abc" }, detail); return !r.ok && r.reason === "no_id"; })());
check("nesne olmayan girdi atlanır", !normalizeActivity(null, null).ok);
check("başlık HTML/boşluk temizlenir", (() => {
  const r = normalizeActivity(listItem, { data: { ...detail.data, activity: { ...detail.data.activity, name: "  Çamlıca   Kulesi &amp; Seyir " } } });
  return r.ok && r.row.title === "Çamlıca Kulesi & Seyir";
})());

check("düşüş koruması: 70'ten 20'ye düşüş durdurulur", dropGuardTriggered(70, 20));
check("düşüş koruması: normal değişim geçer", !dropGuardTriggered(70, 66));
check("düşüş koruması: ilk çalıştırmada devre dışı", !dropGuardTriggered(0, 0));

console.log(`\n${passed} test geçti, ${failed} test başarısız.`);
process.exit(failed === 0 ? 0 : 1);
