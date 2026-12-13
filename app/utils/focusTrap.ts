const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** Every focusable descendant of a dialog panel, in document order. */
export function focusableElements(container: HTMLElement | null): HTMLElement[] {
  return Array.from(container?.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR) ?? []);
}

/**
 * Keep Tab focus inside an open dialog: wrap around at both ends.
 * Non-Tab keys and an empty item list leave default behaviour untouched.
 */
export function trapTabKeyDown(event: KeyboardEvent, items: readonly HTMLElement[]): void {
  if (event.key !== "Tab" || items.length === 0) return;

  const first = items[0],
    last = items[items.length - 1];
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
}
