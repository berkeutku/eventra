// Saf kurallar: veritabanı içermez, bu yüzden hem tarayıcı bileşenlerinden hem betiklerden içe aktarılabilir.

export type GateEvent = { source?: "demo" | "biletimgo" };

// ok: işlem serbest.
// verify_required: demo etkinlik, önce örnek bilet kodu doğrulanmalı.
// declare_required: gerçek (biletimGO) etkinlik, önce "biletim var" beyanı verilmeli.
// unavailable: bu etkinlik için bilet adımı şu an mümkün değil (yedek durum).
export type TicketGate = "ok" | "verify_required" | "declare_required" | "unavailable";

// Bilet kaydının nasıl oluştuğu. Gerçek PNR doğrulaması geldiğinde "provider" kullanılacak.
export type TicketMethod = "code" | "self_declared" | "provider";

export function gateFor(event: GateEvent, hasTicket: boolean): TicketGate {
  if (hasTicket) {
    return "ok";
  }

  // Gerçek etkinliklerde biletimGO'dan PNR doğrulaması gelene kadar beyan alınır.
  return event.source === "biletimgo" ? "declare_required" : "verify_required";
}

type BlockedGate = Exclude<TicketGate, "ok">;

export const gateMessages: Record<"create" | "join", Record<BlockedGate, string>> = {
  create: {
    verify_required:
      "Yolculuk oluşturmak için önce bu etkinliğin biletini doğrulamalısın. Etkinlik sayfasındaki bilet doğrulama bölümüne bilet kodunu gir.",
    declare_required:
      "Yolculuk oluşturmak için önce bu etkinliğe biletin olduğunu onaylamalısın.",
    unavailable: "Bu etkinlikte yolculuk oluşturma şu an kapalı.",
  },
  join: {
    verify_required:
      "Yolculuğa katılmak için önce bu etkinliğin biletini doğrulamalısın. Etkinlik sayfasındaki bilet doğrulama bölümüne bilet kodunu gir.",
    declare_required:
      "Yolculuğa katılmak için önce bu etkinliğe biletin olduğunu onaylamalısın.",
    unavailable: "Bu etkinlikte yolculuğa katılma şu an kapalı.",
  },
};

// Kapı kapalıyken etkinlik sayfasındaki bilet bölümüne (#bilet) giden bağlantının metni.
export function gateLinkLabel(gate: TicketGate): string | null {
  if (gate === "verify_required") {
    return "Bileti doğrula";
  }

  if (gate === "declare_required") {
    return "Biletin olduğunu onayla";
  }

  return null;
}
