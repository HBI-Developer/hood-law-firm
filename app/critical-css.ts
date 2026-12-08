/**
 * Minimal first-paint CSS inlined in <head>: preflight-equivalent resets plus
 * the loading overlay geometry. Without it, slow connections paint with the
 * UA stylesheet (body margin 8px, unstyled overlay) and the full stylesheet
 * arriving seconds later causes a large layout shift. The CSP hash for this
 * exact string is computed in csp.server.ts at runtime.
 *
 * Every preflight-equivalent reset lives in `@layer base` (like Tailwind's
 * own preflight): as unlayered rules they would beat every layered utility —
 * the img/video reset collapsed sized images (header logo, WhatsApp QR code)
 * to zero height, and the heading/paragraph `margin:0` reset silently
 * nullified every `mb-*`/`mt-*` utility on those elements.
 *
 * `html.js-css-pending{visibility:hidden}` gates first paint until the real
 * stylesheets have loaded (see CSS_REVEAL_SCRIPT in root.tsx), so the
 * late-CSS restyle happens off-screen instead of shifting the already-painted
 * layout. The gate class is only ever added by that script, so no-JS clients
 * never see it; the script also has a 3s failsafe timeout. Toggling a class
 * on <html> (rather than removing DOM nodes) avoids React hydration
 * structural mismatches.
 */
export const CRITICAL_CSS = [
  "@layer base{",
  "*,::before,::after{box-sizing:border-box}",
  "html{line-height:1.5;-webkit-text-size-adjust:100%;scrollbar-gutter:stable}",
  "body{margin:0;line-height:inherit}",
  "h1,h2,h3,h4,h5,h6,p,figure,blockquote,dl,dd{margin:0}",
  "img,video{max-width:100%;height:auto}",
  "img{display:block}",
  "}",
  "html.js-css-pending{visibility:hidden}",
  ":root{font-family:'Sakkal Majalla',sans-serif;font-size:18px;line-height:1.6}",
  "[data-loading-overlay]{position:fixed;inset:0;z-index:200;display:flex;align-items:center;justify-content:center;background:#e9dfcf}",
].join("\n");

/**
 * Runs in <head> after the stylesheet <link>s: adds the gate class, then
 * removes it once every linked stylesheet is loaded or errored, with a 3s
 * failsafe. If no stylesheet links exist (e.g. dev CSS injection), reveals
 * immediately.
 */
export const CSS_REVEAL_SCRIPT =
  "(function(){var h=document.documentElement;h.classList.add('js-css-pending');var done=false;function reveal(){if(done)return;done=true;h.classList.remove('js-css-pending');}var links=Array.prototype.slice.call(document.querySelectorAll('link[rel=\"stylesheet\"]'));setTimeout(reveal,3000);if(!links.length){reveal();return;}var pending=links.length;links.forEach(function(l){function onDone(){if(--pending<=0)reveal();}if(l.sheet){onDone();}else{l.addEventListener('load',onDone);l.addEventListener('error',onDone);}});})();";
