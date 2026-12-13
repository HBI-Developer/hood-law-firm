import { dismissDisclaimer, expect, test } from "../fixtures";

/** The marquee must stay paused for the whole hover (even past the 3s resume
 * timer) so the user can drag it; it resumes once the cursor leaves. */
test("awards carousel pauses on hover, drags while hovered, resumes on leave", async ({ page }) => {
  await page.goto("/en", { waitUntil: "domcontentloaded" });
  await expect(page.locator("[data-loading-overlay]")).toBeHidden({ timeout: 20_000 });

  const carousel = page.locator(".awards-section .embla");
  await carousel.scrollIntoViewIfNeeded();
  await dismissDisclaimer(page);

  const getTranslateX = () =>
    page.evaluate(() => {
      const container = document.querySelector(".awards-section .embla__container");
      const match = container
        ? getComputedStyle(container).transform.match(/matrix\(([^)]+)\)/)
        : null;
      return match ? Number.parseFloat(match[1].split(",")[4]) : 0;
    });

  const box = await carousel.boundingBox();
  expect(box, "awards carousel must be visible").not.toBeNull();
  if (!box) return;
  const centerX = Math.round(box.x + box.width / 2);
  const centerY = Math.round(box.y + box.height / 2);

  // Hover: pause must hold past the 3s settle-resume timer.
  await page.mouse.move(centerX, centerY);
  await page.waitForTimeout(500);
  const hoverStartX = await getTranslateX();
  await page.waitForTimeout(4_000);
  const hoverHeldX = await getTranslateX();
  expect(
    Math.abs(hoverHeldX - hoverStartX),
    "auto-scroll must stay paused while hovered",
  ).toBeLessThan(6);

  // Drag while still hovered: the track follows the pointer.
  await page.mouse.move(Math.round(box.x + box.width * 0.8), centerY);
  await page.mouse.down();
  for (let step = 1; step <= 8; step++) {
    await page.mouse.move(Math.round(box.x + box.width * (0.8 - (0.55 * step) / 8)), centerY, {
      steps: 2,
    });
  }
  await page.mouse.up();
  await page.waitForTimeout(600);
  const afterDragX = await getTranslateX();
  expect(
    Math.abs(afterDragX - hoverHeldX),
    "drag must move the carousel while hovered",
  ).toBeGreaterThan(20);

  // Leave: auto-scroll resumes.
  await page.mouse.move(10, 10);
  await page.waitForTimeout(1_500);
  const resumedFromX = await getTranslateX();
  await page.waitForTimeout(1_500);
  const resumedToX = await getTranslateX();
  expect(
    Math.abs(resumedToX - resumedFromX),
    "auto-scroll must resume after the cursor leaves",
  ).toBeGreaterThan(10);
});
