import { NextResponse } from "next/server";
import { checkCronAuth } from "@/lib/cron-auth";
import { sendPendingPush } from "@/lib/push";
import { writeRideReminders } from "@/lib/ride-reminders";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const HEADERS = { "Cache-Control": "no-store" };

// Günlük yolculuk hatırlatması. Yalnızca Vercel Cron (ya da CRON_SECRET'ı bilen biri) çağırabilir.
export async function GET(request: Request) {
  const auth = checkCronAuth(
    request.headers.get("authorization"),
    process.env.CRON_SECRET,
  );

  if (auth === "not_configured") {
    return NextResponse.json({ error: "not_configured" }, { status: 503, headers: HEADERS });
  }

  if (auth === "unauthorized") {
    return NextResponse.json({ error: "unauthorized" }, { status: 401, headers: HEADERS });
  }

  try {
    const result = await writeRideReminders();
    const pushed = result.written > 0 ? await sendPendingPush() : 0;

    // Yalnızca sayılar döner; kişi ya da yolculuk bilgisi döndürülmez.
    return NextResponse.json({ ...result, pushed }, { status: 200, headers: HEADERS });
  } catch (error) {
    console.error(
      "Yolculuk hatırlatmaları yazılamadı:",
      error instanceof Error ? error.message : "bilinmeyen hata",
    );
    return NextResponse.json({ error: "internal" }, { status: 500, headers: HEADERS });
  }
}
