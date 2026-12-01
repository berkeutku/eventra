"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { isAdminEmail } from "@/lib/admin";
import { revokeDeclaration } from "@/lib/admin-tickets";
import { getCurrentUser } from "@/lib/auth";

// Her çağrıda yönetici kontrolü yapılır: form elle gönderilse bile yetkisiz kişi işlem yapamaz.
export async function revokeDeclarationAction(formData: FormData): Promise<void> {
  const user = await getCurrentUser();

  if (!user || !isAdminEmail(user.email)) {
    return;
  }

  const id = String(formData.get("id") ?? "");
  const removeFromRides = formData.get("removeFromRides") === "on";
  const back = String(formData.get("back") ?? "/yonetim/beyanlar");
  let summary = "hata";

  try {
    const result = await revokeDeclaration(id, removeFromRides);
    summary = result.revoked
      ? `kaldirildi-${result.ridesDeleted}-${result.ridesLeft}`
      : "bulunamadi";
  } catch (error) {
    console.error(
      "Bilet beyanı kaldırılamadı:",
      error instanceof Error ? error.message : "bilinmeyen hata",
    );
  }

  revalidatePath("/yonetim/beyanlar");
  const safeBack = back.startsWith("/yonetim/beyanlar") ? back : "/yonetim/beyanlar";
  redirect(`${safeBack}${safeBack.includes("?") ? "&" : "?"}sonuc=${summary}`);
}
