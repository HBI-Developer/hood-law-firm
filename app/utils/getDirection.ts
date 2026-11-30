const RTL_SCRIPT =
  /[\p{Script=Arabic}\p{Script=Hebrew}\p{Script=Syriac}\p{Script=Thaana}\p{Script=Nko}\p{Script=Samaritan}\p{Script=Mandaic}\p{Script=Adlam}]/u;
const ANY_LETTER = /\p{Letter}/u;

/**
 * Detect the direction of the first strong character in a string.
 * Replacement for the unmaintained `direction` package.
 */
export function getDirection(value: string): "rtl" | "ltr" | "neutral" {
  for (const char of value) {
    if (RTL_SCRIPT.test(char)) return "rtl";
    if (ANY_LETTER.test(char)) return "ltr";
  }

  return "neutral";
}

/** Content with no letters has no direction; documents render it as LTR. */
export function resolveDirection(value: string): "rtl" | "ltr" {
  const direction = getDirection(value);
  return direction === "neutral" ? "ltr" : direction;
}
