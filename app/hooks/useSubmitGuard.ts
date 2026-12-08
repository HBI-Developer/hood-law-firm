import { useEffect, useRef, useState } from "react";

type FetcherState = "idle" | "submitting" | "loading";

/**
 * Synchronous latch for form submissions. `fetcher.state` stays "idle" during
 * async pre-work (reCAPTCHA), so two rapid clicks would submit twice. A ref
 * claims the submit immediately; React state only drives the disabled UI.
 * The latch is released when the fetcher settles.
 */
export function useSubmitGuard(fetcherState: FetcherState) {
  // Stryker disable next-line BooleanLiteral: the idle effect overwrites this initial value on mount
  const claimed = useRef(false),
    // Stryker disable next-line BooleanLiteral: the idle effect overwrites this initial value on mount
    [isSending, setIsSending] = useState(false);

  useEffect(() => {
    if (fetcherState === "idle") {
      claimed.current = false;
      setIsSending(false);
    }
  }, [fetcherState]);

  const begin = () => {
    if (claimed.current) return false;
    claimed.current = true;
    setIsSending(true);
    return true;
  };

  const cancel = () => {
    claimed.current = false;
    setIsSending(false);
  };

  return { isSending, begin, cancel };
}
