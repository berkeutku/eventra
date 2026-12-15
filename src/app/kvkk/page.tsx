import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "KVKK Aydınlatma Metni | Eventra",
  description:
    "6698 sayılı Kişisel Verilerin Korunması Kanunu kapsamında Eventra kullanıcılarına yönelik aydınlatma metni.",
};

// Veri sorumlusu ve başvuru adresi. Şirket kurulursa yalnızca bu iki satır değişir.
const CONTROLLER = "Berke Utku";
const CONTACT_EMAIL = "eventra.destek@gmail.com";
const LAST_UPDATED = "1 Aralık 2026";

type Section = { title: string; paragraphs?: string[]; items?: string[] };

const sections: Section[] = [
  {
    title: "1. Veri sorumlusu",
    paragraphs: [
      `Eventra platformunda işlenen kişisel verilerin veri sorumlusu ${CONTROLLER}'dur (bundan sonra "Eventra" olarak anılacaktır). Bu metin, 6698 sayılı Kişisel Verilerin Korunması Kanunu'nun ("KVKK") 10. maddesi ve Aydınlatma Yükümlülüğünün Yerine Getirilmesinde Uyulacak Usul ve Esaslar Hakkında Tebliğ uyarınca hazırlanmıştır.`,
      `İletişim: ${CONTACT_EMAIL}`,
    ],
  },
  {
    title: "2. İşlenen kişisel veriler",
    items: [
      "Kimlik ve iletişim: ad (görünen ad), e-posta adresi.",
      "Cinsiyet: kayıtta beyan ettiğin cinsiyet (kadın / erkek). Yalnızca cinsiyete göre yolculuk tercihinin çalışması için işlenir, belgeyle doğrulanmaz.",
      "Profil: isteğe bağlı profil fotoğrafı, tanıtım yazısı, şehir, ilgi alanları ve kapak rengi.",
      "Yolculuk ve etkinlik: oluşturduğun ya da katıldığın yolculuklar, yolcu talepleri, favori etkinlikler, bilet beyanın ya da (örnek etkinliklerde) bilet kodu özetin.",
      "Konum: yolculuk oluştururken seçtiğin başlangıç ve varış noktaları (yaklaşık 1 km hassasiyetle), buluşma noktası ve hesaplanan rota. Cihazının konumuna erişilmez.",
      "İletişim içerikleri: yolculuk sohbetinde yazdığın mesajlar.",
      "Değerlendirme: verdiğin ve hakkında verilen puanlar, yorumlar ve şikâyetler.",
      "İşlem güvenliği: parolanın şifrelenmiş özeti, kurtarma kodunun şifrelenmiş özeti, oturum bilgisi, hatalı giriş denemeleri, ağ (IP) adresinin tek yönlü özeti ve kötüye kullanımı önlemeye yönelik işlem kayıtları.",
      "Bildirim: telefon bildirimlerini açarsan tarayıcının verdiği abonelik bilgisi ve bildirim tercihlerin.",
      "Kullanım istatistiği: çerez kullanılmadan toplanan sayfa görüntüleme, ülke ve cihaz türü gibi toplu bilgiler.",
    ],
  },
  {
    title: "3. İşleme amaçları",
    items: [
      "Hesabının oluşturulması, oturumunun açık tutulması ve hesabının yönetilmesi.",
      "Aynı etkinliğe giden kullanıcıların ortak yolculukta buluşturulması: yolculuk oluşturma, katılma, yolcu talebi, masraf payı hesabı ve rota gösterimi.",
      "Cinsiyete göre yolculuk tercihinin (ör. yalnızca kadınlar) uygulanması.",
      "Yolculuktaki kişiler arasında sohbet ve uygulama içi ya da telefon bildirimleriyle iletişimin sağlanması.",
      "Güvenliğin sağlanması: hatalı giriş ve sahte kayıt denemelerinin sınırlanması, kötüye kullanımın önlenmesi, şikâyetlerin incelenmesi ve kurallara aykırı hesapların kısıtlanması.",
      "Hizmetin işleyişinin izlenmesi ve geliştirilmesi (kimliğe bağlanmayan toplu istatistiklerle).",
      "Hukuki uyuşmazlık ve yetkili kurum talepleri hâlinde hakların korunması ve yasal yükümlülüklerin yerine getirilmesi.",
    ],
  },
  {
    title: "4. Toplama yöntemi ve hukuki sebepler",
    paragraphs: [
      "Kişisel verilerin; kayıt, profil, yolculuk, talep, sohbet ve değerlendirme formlarına kendin girdiğin bilgilerden ve hizmeti kullanırken otomatik olarak oluşan kayıtlardan (oturum çerezi, güvenlik kayıtları) elektronik ortamda toplanır.",
      "Bu veriler KVKK'nın 5. maddesinin 2. fıkrasındaki şu hukuki sebeplere dayanılarak işlenir: (c) kullanım koşullarıyla kurulan sözleşmenin kurulması ve ifası için gerekli olması; (f) temel hak ve özgürlüklerine zarar vermemek kaydıyla Eventra'nın güvenliği sağlama ve kötüye kullanımı önleme gibi meşru menfaatleri; (e) bir hakkın tesisi, kullanılması veya korunması için zorunlu olması; (ç) Eventra'nın hukuki yükümlülüklerini yerine getirebilmesi için zorunlu olması.",
      "Profil fotoğrafı, tanıtım yazısı, şehir ve ilgi alanları gibi isteğe bağlı bilgiler, yalnızca sen eklersen ve hizmet içinde gösterilmek amacıyla işlenir.",
    ],
  },
  {
    title: "5. Kimlere aktarılır?",
    items: [
      "Diğer kullanıcılar: hizmetin doğası gereği adın, profilin, sürücü puan ortalaman ve yolculuk bilgilerin (buluşma noktası dâhil) giriş yapmış kullanıcılara; yolcu adları ve sohbet mesajları yalnızca ilgili yolculuktaki kişilere gösterilir.",
      "Hizmet sağlayıcılar (veri işleyenler): barındırma için Vercel Inc., veritabanı için Neon; harita ve rota için OpenFreeMap, OpenStreetMap Nominatim ve OSRM (bu hizmetlere kimliğin değil, yalnızca aranan metin ya da seçilen noktalar gönderilir); telefon bildirimleri için tarayıcı üreticilerinin bildirim servisleri.",
      "Yetkili kamu kurum ve kuruluşları: kanunen zorunlu olduğu hâllerde ve talep edilen ölçüde.",
      "Eventra bilet satmaz; etkinlik bilgileri biletimGO'dan, aktivite bilgileri bilet.com'dan alınır. Bu şirketlere kişisel verin aktarılmaz. Bilet bağlantılarına tıkladığında ilgili şirketin kendi koşulları geçerli olur.",
    ],
  },
  {
    title: "6. Yurt dışına aktarım",
    paragraphs: [
      "Barındırma, veritabanı ve bildirim hizmeti sağlayıcılarının sunucuları yurt dışında (ör. Amerika Birleşik Devletleri ve Avrupa Birliği ülkeleri) bulunduğundan kişisel verilerin yurt dışına aktarılır. Bu aktarım KVKK'nın 9. maddesi kapsamındadır.",
    ],
  },
  {
    title: "7. Saklama süreleri",
    items: [
      "Hesap, profil, yolculuk, favori ve değerlendirme verileri: hesabın silinene kadar. Hesabını sildiğinde birlikte silinir.",
      "Sohbet mesajları: gönderildikten en geç 60 gün sonra, yolculuk ya da hesap silindiğinde daha önce.",
      "Oturum: en fazla 7 gün. Hatalı giriş denemeleri: 15 dakika. Kötüye kullanım işlem kayıtları: en fazla 1 gün. Kayıt denemelerine ait ağ adresi özetleri: kısa süre.",
      "Telefon bildirimi aboneliği: bildirimi kapattığında ya da o cihazda çıkış yaptığında silinir.",
      "Kurtarma kodu özeti: kod kullanıldığında ya da yeni kod oluşturduğunda silinir.",
    ],
  },
  {
    title: "8. KVKK kapsamındaki hakların",
    paragraphs: ["KVKK'nın 11. maddesi uyarınca;"],
    items: [
      "Kişisel verilerinin işlenip işlenmediğini öğrenme,",
      "İşlenmişse buna ilişkin bilgi talep etme,",
      "İşlenme amacını ve amacına uygun kullanılıp kullanılmadığını öğrenme,",
      "Yurt içinde veya yurt dışında aktarıldığı üçüncü kişileri bilme,",
      "Eksik veya yanlış işlenmişse düzeltilmesini isteme,",
      "KVKK'nın 7. maddesindeki şartlar çerçevesinde silinmesini veya yok edilmesini isteme,",
      "Düzeltme, silme ve yok etme işlemlerinin verilerin aktarıldığı üçüncü kişilere bildirilmesini isteme,",
      "İşlenen verilerin münhasıran otomatik sistemlerle analiz edilmesi suretiyle aleyhine bir sonucun ortaya çıkmasına itiraz etme,",
      "Kanuna aykırı işlenmesi sebebiyle zarara uğraman hâlinde zararın giderilmesini talep etme haklarına sahipsin.",
    ],
  },
  {
    title: "9. Başvuru",
    paragraphs: [
      `Haklarına ilişkin taleplerini, kimliğini tespit etmeye yarayan bilgilerle (ad soyad, Eventra hesabında kayıtlı e-posta adresin) ve talebinin açıklamasıyla birlikte ${CONTACT_EMAIL} adresine, Eventra'da kayıtlı e-posta adresinden göndererek iletebilirsin. Başvurun, niteliğine göre en geç otuz gün içinde ücretsiz olarak sonuçlandırılır.`,
      "Bazı haklarını doğrudan uygulama içinden de kullanabilirsin: Ayarlar sayfasından verilerinin bir kopyasını indirebilir, profil bilgilerini düzeltebilir ve hesabını tüm verileriyle birlikte silebilirsin.",
      "Başvurun reddedilir, verilen cevabı yetersiz bulur ya da süresinde cevap verilmezse Kişisel Verileri Koruma Kurulu'na şikâyette bulunabilirsin.",
    ],
  },
];

export default function KvkkPage() {
  return (
    <main className="px-6 py-10 sm:py-16">
      <div className="mx-auto max-w-3xl">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm font-bold text-violet hover:underline"
        >
          &larr; Ana sayfa
        </Link>

        <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-5xl">
          KVKK Aydınlatma Metni
        </h1>
        <p className="mt-3 max-w-2xl text-muted">
          Kişisel verilerinin hangi amaçla, hangi hukuki sebeple işlendiğini,
          kimlere aktarıldığını ve haklarını bu metinde bulabilirsin. Daha kısa
          ve gündelik bir anlatım için{" "}
          <Link href="/gizlilik" className="font-bold text-violet hover:underline">
            Gizlilik ve veri notu
          </Link>{" "}
          sayfasına bakabilirsin.
        </p>
        <p className="mt-2 text-sm text-muted">Son güncelleme: {LAST_UPDATED}</p>

        <div className="mt-8 space-y-4">
          {sections.map((section) => (
            <section
              key={section.title}
              className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-black/5 sm:p-8"
            >
              <h2 className="text-xl font-extrabold tracking-tight">{section.title}</h2>
              {section.paragraphs?.map((text) => (
                <p key={text} className="mt-3 leading-relaxed text-ink">
                  {text}
                </p>
              ))}
              {section.items && (
                <ul className="mt-3 list-disc space-y-2 pl-5 leading-relaxed text-ink">
                  {section.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              )}
            </section>
          ))}
        </div>
      </div>
    </main>
  );
}
