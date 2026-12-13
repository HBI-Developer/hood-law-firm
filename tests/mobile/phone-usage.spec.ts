import { dismissDisclaimer, expect, gotoMobile, test, waitForAppReady } from "../fixtures";

/**
 * Regression coverage for the phone usage test findings:
 * disclaimer/WhatsApp stacking, stuck drawer cover after a language switch,
 * clipped hero, awards touch drag, team carousel images/dots/card size,
 * and the careers dialog covering the WhatsApp button.
 */

for (const locale of ["en", "ar"] as const) {
  test(`disclaimer keeps its position and stacks above WhatsApp (${locale})`, async ({ page }) => {
    await gotoMobile(page, "/", locale);

    const state = await page.evaluate(() => {
      const bannerEl = [...document.querySelectorAll<HTMLElement>("section")].find((section) =>
        /important disclaimer|تنويه هام/i.test(section.textContent || ""),
      );
      const whatsapp = [...document.querySelectorAll<HTMLElement>("button")].find((button) =>
        /whatsapp|واتساب/i.test(button.getAttribute("aria-label") || ""),
      );
      if (!bannerEl || !whatsapp) return null;
      const bannerRect = bannerEl.getBoundingClientRect();
      const whatsappRect = whatsapp.getBoundingClientRect();
      const overlaps = !(
        bannerRect.right <= whatsappRect.left ||
        whatsappRect.right <= bannerRect.left ||
        bannerRect.bottom <= whatsappRect.top ||
        whatsappRect.bottom <= bannerRect.top
      );

      // Where the two boxes intersect, hit-testing must land on the
      // disclaimer, not on the WhatsApp button underneath it.
      let bannerOnTop: boolean | null = null;
      if (overlaps) {
        const cx =
          (Math.max(bannerRect.left, whatsappRect.left) +
            Math.min(bannerRect.right, whatsappRect.right)) /
          2;
        const cy =
          (Math.max(bannerRect.top, whatsappRect.top) +
            Math.min(bannerRect.bottom, whatsappRect.bottom)) /
          2;
        const stack = document.elementsFromPoint(cx, cy);
        const bannerIndex = stack.findIndex((el) => el === bannerEl || bannerEl.contains(el));
        const whatsappIndex = stack.findIndex((el) => el === whatsapp || whatsapp.contains(el));
        bannerOnTop = bannerIndex !== -1 && (whatsappIndex === -1 || bannerIndex < whatsappIndex);
      }

      const style = getComputedStyle(bannerEl);
      return {
        overlaps,
        bannerOnTop,
        bottomPx: Number.parseFloat(style.bottom),
        hasBottom6: bannerEl.classList.contains("bottom-6"),
        hasMobileLift: bannerEl.className.includes("max-md:bottom"),
        zIndex: style.zIndex,
      };
    });

    expect(state, "disclaimer and WhatsApp button must both render").not.toBeNull();
    // Previous position restored: bottom-6, not lifted above the button.
    // (Computed px varies with the root font size, so check class + range.)
    expect(state?.hasBottom6, "disclaimer must keep its bottom-6 position").toBe(true);
    expect(state?.hasMobileLift, "disclaimer must not be lifted on mobile").toBe(false);
    expect(state?.bottomPx).toBeGreaterThan(16);
    expect(state?.bottomPx).toBeLessThan(40);
    const width = page.viewportSize()?.width ?? 0;
    if (width < 768) {
      expect(state?.zIndex, "disclaimer must stack above the z-50 WhatsApp button").toBe("55");
      if (state?.overlaps) {
        expect(state?.bannerOnTop, "disclaimer must win hit-testing over WhatsApp").toBe(true);
      }
    } else {
      expect(state?.zIndex, "desktop disclaimer stacking stays unchanged").toBe("40");
    }
  });

  test(`hero content is not clipped (${locale})`, async ({ page }) => {
    await gotoMobile(page, "/", locale);

    const hero = await page.evaluate(() => {
      const section = document.querySelector<HTMLElement>("#hero");
      const title = section?.querySelector<HTMLElement>("h1");
      if (!section || !title) return null;
      const sectionRect = section.getBoundingClientRect();
      const titleRect = title.getBoundingClientRect();
      return {
        scrollOverflow: section.scrollHeight > section.clientHeight + 1,
        titleAboveSection: titleRect.top < sectionRect.top - 1,
        titleBelowSection: titleRect.bottom > sectionRect.bottom + 1,
      };
    });

    expect(hero).not.toBeNull();
    expect(hero?.scrollOverflow).toBe(false);
    expect(hero?.titleAboveSection).toBe(false);
    expect(hero?.titleBelowSection).toBe(false);
  });
}

test("language switch from drawer leaves no cover behind", async ({ page }) => {
  const viewport = page.viewportSize();
  expect(viewport, "page viewport must be configured").not.toBeNull();
  if (!viewport) throw new Error("page viewport is not configured");
  const width = viewport.width;
  test.skip(width >= 768, "drawer is only used below the md breakpoint");
  await gotoMobile(page, "/");

  await page.getByRole("button", { name: /open menu/i }).click();
  await expect(page.locator('[role="dialog"]')).toBeVisible();

  const linksState = await page.evaluate(() => {
    const dialog = document.querySelector('[role="dialog"]');
    const links = [...document.querySelectorAll('[role="dialog"] nav a')];
    if (!dialog) return { count: links.length, visible: 0 };
    const dialogRect = dialog.getBoundingClientRect();
    return {
      count: links.length,
      visible: links.filter((link) => {
        const rect = link.getBoundingClientRect();
        return (
          rect.top >= dialogRect.top &&
          rect.bottom <= dialogRect.bottom &&
          rect.left >= dialogRect.left &&
          rect.right <= dialogRect.right
        );
      }).length,
    };
  });
  expect(linksState.visible, "every drawer link must be visible").toBe(linksState.count);
  expect(linksState.count).toBeGreaterThanOrEqual(6);

  const languageInView = await page
    .locator('[role="dialog"] button')
    .filter({ hasText: /عربي/ })
    .first()
    .evaluate((element) => {
      const rect = element.getBoundingClientRect();
      return rect.top >= 0 && rect.bottom <= window.innerHeight;
    });
  expect(languageInView, "drawer language button must stay in the viewport").toBe(true);

  await page.locator('[role="dialog"] button').filter({ hasText: /عربي/ }).first().click();
  await expect(page).toHaveURL(/\/ar(\/|$)/);
  await waitForAppReady(page);

  await expect(page.locator('[role="dialog"]')).toBeHidden();
  await expect(page.locator('[class*="z-100"]')).toBeHidden();
});

test("awards carousel follows a held touch and resumes after release", async ({ page }) => {
  const browser = page.context().browser()?.browserType().name();
  test.skip(browser !== "chromium", "CDP touch events are Chromium-only");
  const viewport = page.viewportSize();
  expect(viewport, "page viewport must be configured").not.toBeNull();
  if (!viewport) throw new Error("page viewport is not configured");
  const width = viewport.width;
  test.skip(width >= 1024, "touch marquee check targets phones");

  await gotoMobile(page, "/");
  // The fixed disclaimer can cover the marquee in short landscape; a real
  // user dismisses it before dragging, so do the same here.
  await dismissDisclaimer(page);
  await page.locator(".awards-section").scrollIntoViewIfNeeded();

  const box = await page.locator(".awards-section .embla").boundingBox();
  expect(box).not.toBeNull();
  if (!box) throw new Error("awards carousel is not visible");
  const session = await page.context().newCDPSession(page);
  const y = Math.round(box.y + box.height / 2);
  const xStart = Math.round(box.x + box.width * 0.8);
  const xEnd = Math.round(box.x + box.width * 0.25);
  const getTranslateX = () =>
    page.evaluate(() => {
      const container = document.querySelector(".awards-section .embla__container");
      const match = container
        ? getComputedStyle(container).transform.match(/matrix\(([^)]+)\)/)
        : null;
      return match ? Number.parseFloat(match[1].split(",")[4]) : 0;
    });

  await session.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [{ x: xStart, y }],
  });
  for (let step = 1; step <= 8; step++) {
    await session.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [{ x: Math.round(xStart + ((xEnd - xStart) * step) / 8), y }],
    });
    await page.waitForTimeout(30);
  }

  // Finger held still: auto-scroll must not keep dragging the marquee.
  await page.waitForTimeout(300);
  const heldAt = await getTranslateX();
  await page.waitForTimeout(400);
  const heldLater = await getTranslateX();
  expect(
    Math.abs(heldLater - heldAt),
    "auto-scroll must stop while a touch drag is held",
  ).toBeLessThan(6);

  await session.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await page.waitForTimeout(600);
  const settledAt = await getTranslateX();

  // Auto-scroll resumes a few seconds after the gesture settles.
  await expect
    .poll(async () => Math.abs((await getTranslateX()) - settledAt), { timeout: 8_000 })
    .toBeGreaterThan(10);
});

test("careers dialog covers the WhatsApp button", async ({ page }) => {
  await gotoMobile(page, "/careers");
  await dismissDisclaimer(page);
  await page
    .getByRole("button", { name: /^apply$/i })
    .first()
    .click();
  await expect(page.locator('[role="dialog"]').first()).toBeVisible();

  const state = await page.evaluate(() => {
    const panel = document.querySelector('[role="dialog"]');
    const outer = panel?.parentElement;
    const whatsapp = [...document.querySelectorAll<HTMLElement>("button")].find((button) =>
      /whatsapp|واتساب/i.test(button.getAttribute("aria-label") || ""),
    );
    if (!panel || !outer || !whatsapp) return null;
    const rect = whatsapp.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const stack = document.elementsFromPoint(cx, cy);
    const dialogIndex = stack.findIndex((el) => el === outer || outer.contains(el));
    const whatsappIndex = stack.findIndex((el) => el === whatsapp || whatsapp.contains(el));
    return {
      zIndex: getComputedStyle(outer).zIndex,
      dialogOnTop: dialogIndex !== -1 && (whatsappIndex === -1 || dialogIndex < whatsappIndex),
    };
  });

  expect(state, "careers dialog and WhatsApp button must both render").not.toBeNull();
  expect(state?.zIndex, "dialog must stack above the z-50/z-60 WhatsApp layers").toBe("70");
  expect(state?.dialogOnTop, "dialog must win hit-testing over WhatsApp").toBe(true);
});

test("team images use object-cover", async ({ page }) => {
  await gotoMobile(page, "/about");

  const fits = await page.evaluate(() =>
    [...document.querySelectorAll<HTMLImageElement>(".team-card img")].map(
      (img) => getComputedStyle(img).objectFit,
    ),
  );
  expect(fits.length, "team card images must render").toBeGreaterThan(0);
  expect(fits.every((fit) => fit === "cover")).toBe(true);
});

test("team dots stay inside the viewport", async ({ page }) => {
  await gotoMobile(page, "/about");

  const result = await page.evaluate(() => {
    const dots = [...document.querySelectorAll<HTMLButtonElement>("button[aria-label]")].filter(
      (button) =>
        /—/.test(button.getAttribute("aria-label") || "") &&
        button.getBoundingClientRect().width > 0,
    );
    return {
      count: dots.length,
      outside: dots.filter((button) => {
        const rect = button.getBoundingClientRect();
        return rect.left < 0 || rect.right > window.innerWidth;
      }).length,
    };
  });

  if (result.count > 0) {
    expect(result.outside, "every team dot must be on screen").toBe(0);
  }
});

test("team card fits a short landscape viewport", async ({ page }) => {
  const viewport = page.viewportSize();
  expect(viewport, "page viewport must be configured").not.toBeNull();
  if (!viewport) throw new Error("page viewport is not configured");
  const { width, height } = viewport;
  test.skip(!(width > height && height <= 600 && width < 1024), "short landscape phones only");

  await gotoMobile(page, "/about");

  const cardHeight = await page
    .locator(".team-card")
    .first()
    .evaluate((element) => element.getBoundingClientRect().height);
  expect(cardHeight, "team card must fit within the landscape viewport height").toBeLessThanOrEqual(
    height,
  );
});
