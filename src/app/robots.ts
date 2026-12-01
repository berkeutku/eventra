import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/lib/site";

// Arama motorları için kurallar: herkese açık sayfalar taranır, hesap ve yönetim sayfaları taranmaz.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/api/",
          "/panel",
          "/yonetim",
          "/bildirimler",
          "/hesap-silindi",
          "/paylas/",
          "/giris",
          "/kayit",
          "/parolami-unuttum",
          "/offline",
        ],
      },
    ],
    sitemap: absoluteUrl("/sitemap.xml"),
  };
}
