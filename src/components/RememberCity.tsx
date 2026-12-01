"use client";

import { useEffect } from "react";
import { CITY_COOKIE, isCityValue } from "@/lib/city-preference-rules";

const ONE_YEAR = 60 * 60 * 24 * 365;

// Kullanıcı şehir seçtiğinde (ya da "tüm şehirler" dediğinde) seçimi bir sonraki ziyaret için hatırlar.
export default function RememberCity({ value }: { value: string }) {
  useEffect(() => {
    if (isCityValue(value)) {
      document.cookie = `${CITY_COOKIE}=${value}; max-age=${ONE_YEAR}; path=/; samesite=lax`;
    }
  }, [value]);

  return null;
}
