import type { Metadata } from "next";
import Link from "next/link";
import { extraSections } from "@/lib/privacy-extra";

export const metadata: Metadata = {
  title: "Gizlilik ve veri notu | Eventra",
  description: "Eventra hangi verileri neden saklar, kısaca.",
};

const sections: { title: string; text: string }[] = [
  {
    title: "Hesap bilgilerin",
    text: "Görünen adın, e-posta adresin, kayıtta belirttiğin cinsiyetin (Kadın ya da Erkek), aktif rolün ve hesabının oluşturulma zamanı saklanır. Cinsiyet bilgisi yalnızca “sadece kadınlar” ve “sadece erkekler” yolculuklarını sağlamak için kullanılır; profilinde görünür, sürücüysen yolculuk sayfanda, yolcuysan katıldığın yolculuğun sürücüsü ve yolcuları tarafından görülür. Bu bilgi senin beyanına dayanır, Eventra kimlikle doğrulamaz. Parolan düz metin olarak değil, tek yönlü şifrelenmiş özet (scrypt) olarak saklanır; biz de parolanı göremeyiz. Parolanı Ayarlar sayfasından değiştirebilir ve diğer cihazlardaki açık oturumlarını kapatabilirsin. Açık oturumların kaydı, oturum anahtarının tek yönlü özetiyle tutulur.",
  },
  {
    title: "Profil fotoğrafı ve tanıtım bilgilerin",
    text: "İstersen profiline bir fotoğraf, kısa bir “hakkımda” metni, şehir, ilgi alanları ve kapak rengi ekleyebilirsin. Fotoğraf tarayıcında 320 x 320 piksellik küçük bir JPEG kopyaya çevrilir ve yalnızca bu küçük kopya veritabanımızda saklanır; özgün fotoğrafın bize gönderilmez. Bu bilgiler yalnızca giriş yapmış kullanıcılara gösterilir, arama motorlarına açık değildir. Hakkımda metnine telefon, e-posta, kullanıcı adı ya da bağlantı yazılamaz. Fotoğrafını ve metinlerini istediğin zaman değiştirebilir ya da silebilirsin; hesabını silersen hepsi birlikte silinir. Kendine ait olmayan fotoğraf yükleme.",
  },
  {
    title: "Yolculuk ve etkinlik verilerin",
    text: "Oluşturduğun ya da katıldığın yolculuklar, favori etkinliklerin, bildirimlerin ve bilet kaydın saklanır. Yolculuk oluşturmak ve yolculuğa katılmak için o etkinliğe biletin olduğunu onaylaman gerekir. biletimGO etkinliklerinde bu onay şu an senin beyanındır: biletimGO'ya sorulmaz, yalnızca yolculuklarda adının yanında \"doğrulanmadı\" etiketi olarak görünür. Örnek etkinliklerdeki bilet kodu doğrulaması bir simülasyondur; kodun kendisi değil yalnızca özeti tutulur. Yolcu adları yalnızca ilgili yolculuğun sürücüsüne ve o yolculuğa katılan yolculara gösterilir.",
  },
  {
    title: "Harita ve konum bilgisi",
    text: "Yolculuk oluştururken ya da düzenlerken haritadan nokta seçersen, seçtiğin noktaların koordinatları ve hesaplanan rota (mesafe, süre, çizgi) yolculukla birlikte saklanır. Başlangıç ve varış noktaları yaklaşık 1 km hassasiyetle kaydedilir ve gösterilir, ev adresin tam olarak görünmez. Buluşma noktası tam konumla saklanır ve yolculuk sayfasını gören herkese gösterilir, bu yüzden herkese açık bir yer seç. Cihazının konumuna erişmeyiz.",
  },
  {
    title: "Yolculuk sohbeti",
    text: "Bir yolculuğun sürücüsü ve o yolculuğa katılan yolcular, yolculuğa özel bir grup sohbetinde yazışabilir. Mesajlarını yalnızca bu kişiler görür ve yalnızca ilk adlar gösterilir. Mesajlarda bağlantı paylaşılamaz. Telefon numarası gibi bilgileri paylaşmak sana kalmıştır, gerekmedikçe paylaşma. Mesajlar, yolculuk silinince, gönderenin hesabı silinince ya da gönderildikten 60 gün sonra silinir, kendi mesajını istediğin zaman silebilirsin. Yolculuktan ayrılan kişi sohbeti göremez ve yazamaz, eski mesajları diğerlerinde kalır. Etkinlik bittikten 24 saat sonra sohbet yalnızca okunabilir. Yeni mesaj bildirimi, mesajın içeriğini taşımaz. Şikâyetler şu an proje sahibi tarafından elle incelenir ve sohbet içeriği otomatik taranmaz.",
  },
  {
    title: "Yolcu talepleri",
    text: "Yolcu talebi verirsen varış yerin, tercih ettiğin saat, kişi sayın ve notun saklanır. Talep yalnızca bilet onayı vermiş, giriş yapmış kullanıcılara ve yalnızca ilk adınla gösterilir. Başkalarına yalnızca talep sayısı görünür. Talebe telefon, e-posta ya da bağlantı yazılamaz. Talebini istediğin zaman silebilirsin, bir yolculuğa katılınca da kendiliğinden silinir.",
  },
  {
    title: "Puanlama ve şikâyetler",
    text: "Aynı yolculukta olduğun kişileri puanlayabilir (1-5 yıldız, isteğe bağlı kısa yorum) ya da bir sorun yaşadıysan bildirebilirsin. Sürücülerin ortalama puanı ve değerlendirme sayısı herkese görünür, yorumlar ve şikâyetler görünmez. Şikâyetler şu an proje sahibi tarafından elle incelenir. Yolculuk silinse bile verilmiş puanlar kalır, böylece puan silinerek temizlenemez. Hesabını silersen senin verdiğin ve hakkındaki puanlar ile şikâyetler de silinir.",
  },
  {
    title: "Çerezler ve istatistik",
    text: "Tek çerez, oturumunu açık tutan eventra_session çerezidir (JavaScript ile okunamaz, 7 gün geçerlidir). Reklam ya da takip çerezi kullanmıyoruz. Ziyaret istatistikleri çerez kullanılmadan toplanır (sayfa görüntüleme, ülke, cihaz türü gibi).",
  },
  {
    title: "Güvenlik için tuttuklarımız",
    text: "Hatalı giriş denemeleri (e-posta adresi ve zaman) kısa süre tutulur ve temizlenir. Kurtarma kodu oluşturursan kodun kendisi değil yalnızca şifrelenmiş özeti saklanır; kod kullanıldığında silinir. Sahte kayıtları sınırlamak için kayıt sırasında ağ adresinin kendisi değil tek yönlü özeti kısa süre saklanır. Yolculuğa katılma, talep verme, mesaj gönderme, adres arama ve rota hesabı gibi işlemlerde kötüye kullanımı sınırlamak için hangi kullanıcının hangi işlemi ne zaman yaptığı en fazla bir gün tutulur.",
  },
  {
    title: "Telefon bildirimi",
    text: "Bildirimleri açarsan tarayıcının verdiği abonelik bilgisi saklanır; kapatınca ya da çıkış yapınca bu cihazın aboneliği silinir. Hangi bildirim türlerinin telefona gönderileceği tercihin olarak saklanır. Bildirim metni yolcu adını içerebilir ve kilit ekranında görünebilir.",
  },
  {
    title: "Üçüncü taraflar",
    text: "Site Vercel üzerinde barındırılır, veriler Neon veritabanında tutulur; bu sağlayıcılar kendi sistem kayıtlarını tutabilir. Harita görüntüsü OpenFreeMap'ten, harita verisi OpenStreetMap katkıcılarından gelir: haritayı açtığında tarayıcın doğrudan bu hizmete bağlanır ve ağ adresin onlara ulaşır. Yer araması için yazdığın metin sunucumuz üzerinden OpenStreetMap'in Nominatim hizmetine, rota hesabı için seçtiğin noktalar OSRM (ya da yapılandırılmışsa OpenRouteService) hizmetine gönderilir, kim olduğun gönderilmez. Arama sonuçları ve rotalar, kullanıcıyla ilişkilendirilmeden bir süre önbellekte tutulur. Telefon bildirimleri tarayıcı üreticilerinin bildirim servisleri üzerinden iletilir. Gerçek etkinlikler gösterildiğinde etkinlik bilgileri biletimGO'dan alınır ve bilet bağlantısına tıkladığında biletimGO'nun kendi koşulları geçerli olur. Aktiviteler sayfasındaki bilgiler ve görseller bilet.com'dan alınır; görseller doğrudan bilet.com sunucularından yüklendiği için bu sayfayı açtığında tarayıcın bilet.com'a bağlanır. \"Bilet al\" bağlantısı seni bilet.com'a yönlendirir ve orada bilet.com'un kendi koşulları geçerli olur.",
  },
  {
    title: "Verilerini indirme",
    text: "Ayarlar sayfasındaki \"Verilerimi indir\" düğmesiyle sana ait verilerin bir kopyasını JSON dosyası olarak indirebilirsin: profilin, yolculukların, katılımların, bilet doğrulamaların, favorilerin, taleplerin, verdiğin ve hakkındaki puanlar, mesajların ve bildirimlerin. Parola özeti, bilet kodu özeti, cihaz bildirim anahtarları ve diğer kullanıcıların kimlik bilgileri dosyaya konmaz. Saatte en fazla 3 kez indirebilirsin.",
  },
  {
    title: "Hesabını silme",
    text: "Profil, Ayarlar sayfasından parolanla hesabını silebilirsin. Hesabın, yolculukların ve harita bilgileri, katılımların, sohbet mesajların, yolcu talepların, favorilerin, bildirimlerin, bildirim tercihlerin, verdiğin ve hakkındaki puanlar ile şikâyetler ve bildirim abonelikleri birlikte silinir. Yolculuğuna katılmış kişilere iptal bildirimi gider.",
  },
  {
    title: "Beta sürümü",
    text: "Eventra şu an beta (erken erişim) sürümündedir. E-posta doğrulama yok. Parolanı unutursan, Ayarlar sayfasından önceden oluşturduğun kurtarma koduyla yeni parola belirleyebilirsin; kodu güvenli bir yerde sakla. Bu sayfa kısa bir bilgilendirmedir; resmî metin için KVKK Aydınlatma Metni sayfasına bak.",
  },
];

export default function PrivacyPage() {
  return (
    <main className="px-6 py-10 sm:py-16">
      <div className="mx-auto max-w-2xl">
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-5xl">
          Gizlilik ve veri notu
        </h1>
        <p className="mt-3 text-lg text-muted">
          Eventra hangi verileri neden saklar, kısaca.
        </p>

        <div className="mt-8 space-y-4">
          {[...sections.slice(0, -1), ...extraSections, ...sections.slice(-1)].map((section) => (
            <section
              key={section.title}
              className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-black/5"
            >
              <h2 className="text-lg font-extrabold tracking-tight">
                {section.title}
              </h2>
              <p className="mt-2 leading-relaxed text-muted">{section.text}</p>
            </section>
          ))}
        </div>

        <Link
          href="/"
          className="mt-8 inline-block text-sm font-bold text-violet hover:underline"
        >
          &larr; Ana sayfaya dön
        </Link>
      </div>
    </main>
  );
}