"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

// Bir bağlantıya dokunulduğu anda ekranın üstünde ince bir ilerleme çubuğu gösterir.
// Yeni sayfa açılınca (adres değişince) çubuk kendiliğinden kaybolur.
// Telefonda "dokundum ama bir şey olmuyor" hissini ortadan kaldırır.
const MAX_WAIT_MS = 10_000;

function currentKey(): string {
  return window.location.pathname + window.location.search;
}

function isInternalPageLink(anchor: HTMLAnchorElement): boolean {
  if (anchor.target && anchor.target !== "_self") return false;
  if (anchor.hasAttribute("download")) return false;

  const raw = anchor.getAttribute("href");
  if (!raw || raw.startsWith("#") || raw.startsWith("mailto:") || raw.startsWith("tel:")) {
    return false;
  }

  const url = new URL(anchor.href, window.location.href);
  if (url.origin !== window.location.origin) return false;
  if (url.pathname.startsWith("/api/") || url.pathname.endsWith("/takvim")) return false;

  return url.pathname + url.search !== currentKey();
}

export default function NavProgress() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [startedFrom, setStartedFrom] = useState<string | null>(null);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;

    function onClick(event: MouseEvent) {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
        return;
      }

      const target = event.target as Element | null;
      const anchor = target?.closest?.("a");
      if (!anchor || !isInternalPageLink(anchor)) return;

      setStartedFrom(currentKey());
      clearTimeout(timer);
      timer = setTimeout(() => setStartedFrom(null), MAX_WAIT_MS);
    }

    document.addEventListener("click", onClick);
    return () => {
      document.removeEventListener("click", onClick);
      clearTimeout(timer);
    };
  }, []);

  const query = searchParams.toString();
  const routeKey = pathname + (query ? `?${query}` : "");

  // Adres değiştiyse yükleme bitmiştir: çubuk kendiliğinden gizlenir.
  if (startedFrom === null || startedFrom !== routeKey) {
    return null;
  }

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-0 z-[90] h-[3px]"
    >
      <div className="nav-progress h-full w-full rounded-r-full bg-linear-to-r from-violet via-coral to-mint shadow-[0_0_10px_rgba(108,77,255,0.6)]" />
    </div>
  );
}
