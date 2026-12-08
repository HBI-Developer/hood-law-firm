// Stryker disable ArrayDeclaration: React compares dependency values, so a constant non-empty array behaves like []
import { useEffect, useState } from "react";
import type { Country } from "react-phone-number-input";
import { ignorePromise } from "~/utils/promises";

const CACHE_KEY = "user_country_code",
  CACHE_EXPIRES_KEY = "user_country_code_expires_at",
  CACHE_TTL_MS = 24 * 60 * 60 * 1000,
  DEFAULT_COUNTRY: Country = "SD";

export function useGetUserCountry() {
  const [country, setCountry] = useState<Country>(DEFAULT_COUNTRY);

  useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;

    const fetchCountry = async () => {
      const cached = sessionStorage.getItem(CACHE_KEY),
        expiresAt = Number(sessionStorage.getItem(CACHE_EXPIRES_KEY));

      if (cached && expiresAt > Date.now()) {
        // No await runs before this point, so the effect cannot have been
        // cleaned up yet and `cancelled` is always false here.
        setCountry(cached as Country);
        return;
      }

      if (cached) {
        sessionStorage.removeItem(CACHE_KEY);
        sessionStorage.removeItem(CACHE_EXPIRES_KEY);
      }

      try {
        const response = await fetch("https://ipapi.co/json/", { signal: controller.signal });
        if (!response.ok) throw new Error("Failed to fetch country");
        const data = await response.json(),
          countryCode = data.country_code;

        // Stryker disable next-line ConditionalExpression: any falsy countryCode also fails the string and length checks
        if (countryCode && typeof countryCode === "string" && countryCode.length === 2) {
          if (cancelled) return;
          setCountry(countryCode as Country);
          sessionStorage.setItem(CACHE_KEY, countryCode);
          sessionStorage.setItem(CACHE_EXPIRES_KEY, String(Date.now() + CACHE_TTL_MS));
        }
      } catch (error) {
        if (cancelled) return;
        console.warn("Failed to detect user country, using default:", error);
      }
    };

    // Stryker disable next-line StringLiteral: this context is only used if the async function rejects, which it never does
    ignorePromise(fetchCountry(), "country detection");
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, []);

  return country;
}
