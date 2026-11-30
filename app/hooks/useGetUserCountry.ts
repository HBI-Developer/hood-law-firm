import { useEffect, useState } from "react";
import type { Country } from "react-phone-number-input";
import { ignorePromise } from "~/utils/promises";

const CACHE_KEY = "user_country_code",
  DEFAULT_COUNTRY: Country = "SD";

export function useGetUserCountry() {
  const [country, setCountry] = useState<Country>(DEFAULT_COUNTRY);

  useEffect(() => {
    const fetchCountry = async () => {
      const cached = sessionStorage.getItem(CACHE_KEY);
      if (cached) {
        setCountry(cached as Country);
        return;
      }

      try {
        const response = await fetch("https://ipapi.co/json/");
        if (!response.ok) throw new Error("Failed to fetch country");
        const data = await response.json(),
          countryCode = data.country_code;

        if (countryCode && typeof countryCode === "string" && countryCode.length === 2) {
          setCountry(countryCode as Country);
          sessionStorage.setItem(CACHE_KEY, countryCode);
        }
      } catch (error) {
        console.warn("Failed to detect user country, using default:", error);
      }
    };

    // Stryker disable next-line StringLiteral: this context is only used if the async function rejects, which it never does
    ignorePromise(fetchCountry(), "country detection");
    // Stryker disable next-line ArrayDeclaration: a stable empty dependency list is intentional
  }, []);

  return country;
}
