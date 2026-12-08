// Veritabanı içermez: hem sunucu hem tarayıcı bileşenlerinden güvenle içe aktarılabilir.

export const PREF_TYPES = [
  "ride_joined",
  "ride_left",
  "ride_cancelled",
  "ride_updated",
  "ride_message",
  "ride_request_match",
  "ride_status",
  "event_new_ride",
  "ride_reminder",
] as const;

export type PrefType = (typeof PREF_TYPES)[number];

export const prefLabels: Record<PrefType, { title: string; text: string }> = {
  ride_joined: {
    title: "Yolcu katıldı",
    text: "Oluşturduğun yolculuğa biri katıldığında.",
  },
  ride_left: {
    title: "Yolcu ayrıldı",
    text: "Yolculuğundan biri ayrıldığında.",
  },
  ride_cancelled: {
    title: "Yolculuk iptal edildi",
    text: "Katıldığın bir yolculuk iptal edildiğinde.",
  },
  ride_updated: {
    title: "Yolculuk güncellendi",
    text: "Katıldığın yolculuğun saati, güzergâhı ya da masrafı değiştiğinde.",
  },
  ride_message: {
    title: "Yeni sohbet mesajı",
    text: "Yolculuk sohbetine yeni mesaj yazıldığında (mesajın içeriği bildirimde görünmez).",
  },
  ride_request_match: {
    title: "Talebine uyan yolculuk",
    text: "Yolcu talebi verdiğin etkinlikte, varış yerine uyan yeni bir yolculuk açıldığında.",
  },
  ride_status: {
    title: "Yolculuk yola çıktı / tamamlandı",
    text: "Katıldığın yolculukta sürücü yola çıktığını ya da vardığını işaretlediğinde.",
  },
  event_new_ride: {
    title: "Gideceğin etkinliğe yolculuk açıldı",
    text: "Favorilediğin ya da biletin olduğunu onayladığın bir etkinliğe yeni yolculuk açıldığında.",
  },
  ride_reminder: {
    title: "Yolculuk hatırlatması",
    text: "Sürücüsü ya da yolcusu olduğun yolculuktan bir gün önce, buluşma saati ve yeriyle.",
  },
};