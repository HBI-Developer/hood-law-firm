# Keyboard / focus suite — NOT RUN

The baseline has no keyboard/focus test harness and the target's keyboard suite was not ported in this audit.

Related evidence that does exist:
- `../axe/` includes form-label and select-name violations.
- `../edge/` records the careers dialog probe (no `role="dialog"` found).
- The static finding A11Y-02 documents missing dialog semantics, focus trap and Escape handling.

To complete: port `tests/accessibility/keyboard.spec.ts` from the target, adapt selectors to the baseline routes, and store per-project findings here.
