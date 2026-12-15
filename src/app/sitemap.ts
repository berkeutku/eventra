import type { MetadataRoute } from "next";
import { listSitemapEvents } from "@/lib/events";
import { absoluteUrl } from "@/lib/site";

// Site haritası saatte bir yenilenir; yeni senkronlanan etkinlikler en geç bir saat içinde eklenir.
export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const pages: MetadataRoute.Sitemap = [
    { url: absoluteUrl("/"), lastModified: now, changeFrequency: "daily", priority: 1 },
    { url: absoluteUrl("/events"), lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: absoluteUrl("/aktiviteler"), lastModified: now, changeFrequency: "daily", priority: 0.6 },
    { url: absoluteUrl("/gizlilik"), changeFrequency: "yearly", priority: 0.2 },
    { url: absoluteUrl("/kullanim-kosullari"), changeFrequency: "yearly", priority: 0.2 },
  ];

  try {
    const events = await listSitemapEvents();

    return [
      ...pages,
      ...events.map((event) => ({
        url: absoluteUrl(`/events/${encodeURIComponent(event.id)}`),
        lastModified: event.lastSeenAt ?? now,
        changeFrequency: "daily" as const,
        priority: 0.7,
      })),
    ];
  } catch (error) {
    // Veritabanına ulaşılamazsa en azından sabit sayfalar listelenir.
    console.error("Site haritası etkinlikleri okunamadı:", error);
    return pages;
  }
}
