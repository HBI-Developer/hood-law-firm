import { useCallback, useEffect, useRef } from "react";
import type { FieldValues, UseFormReset, UseFormWatch } from "react-hook-form";
import { useLocation } from "react-router";

const WRITE_DEBOUNCE_MS = 300;

/**
 * Persists form values to sessionStorage so a crashed/reloaded form (network
 * failure, accidental reload) restores the user's typed input. The caller
 * selects which fields are persistable (e.g. File inputs are excluded).
 * Drafts are scoped to the current path and cleared on successful submit.
 */
export function useFormDraft<T extends FieldValues>({
  storageKey,
  watch,
  reset,
  select,
}: {
  storageKey: string;
  watch: UseFormWatch<T>;
  reset: UseFormReset<T>;
  select?: (values: T) => Record<string, unknown>;
}) {
  const { pathname } = useLocation(),
    keyRef = useRef(`draft:${storageKey}:${pathname}`),
    timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Restore once on mount.
  // Stryker disable ArrayDeclaration: a constant-string dep never changes, so mount-only effects/callbacks still run once
  // biome-ignore lint/correctness/useExhaustiveDependencies: mount-only restore; watch/reset identities are stable for this form's lifetime
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(keyRef.current);
      // Stryker disable next-line ConditionalExpression: a falsy raw also fails JSON.parse or the draft check below
      if (!raw) return;
      const draft = JSON.parse(raw) as Record<string, unknown>;
      if (draft && Object.keys(draft).length > 0) {
        // Drafts are partial by design (persistable fields only); RHF merges
        // them over defaultValues at runtime.
        reset(draft as unknown as T);
      }
    } catch {
      // Corrupt draft: ignore and start clean.
    }
  }, []);

  useEffect(() => {
    const subscription = watch((values) => {
      // Stryker disable next-line ConditionalExpression: clearTimeout(null) is a no-op
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => {
        try {
          sessionStorage.setItem(
            keyRef.current,
            JSON.stringify(select ? select(values as T) : values),
          );
        } catch {
          // Storage full/unavailable: drafts are best-effort only.
        }
      }, WRITE_DEBOUNCE_MS);
    });
    return () => {
      subscription.unsubscribe();
      // Stryker disable next-line ConditionalExpression: clearTimeout(null) is a no-op
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [watch, select]);

  const clearDraft = useCallback(() => {
    // Cancel any pending debounced write first, or it would resurrect the
    // just-cleared (submitted) values into storage moments later.
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = null;
    try {
      sessionStorage.removeItem(keyRef.current);
    } catch {
      // Best-effort cleanup.
    }
  }, []);

  // Stryker restore ArrayDeclaration
  return { clearDraft };
}
