import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("the home page has no live-domains strip", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".bp-domains, .bp-live")).toHaveCount(0);
});

const section = (page: import("@playwright/test").Page, heading: string) =>
  page.locator("section", { has: page.getByRole("heading", { name: heading, exact: true }) });

test("the work collage links three client sites and the full list", async ({ page }) => {
  await page.goto("/");
  const works = section(page, "Ostatnie realizacje stron internetowych");
  const tiles = works.locator(".bp-collage a");
  await expect(tiles).toHaveCount(3);
  expect(await tiles.evaluateAll((links) => links.map((a) => a.getAttribute("href")))).toEqual(["/realizacje/uniqueideas", "/realizacje/polaqua", "/realizacje/dobreprecle"]);
  await expect(tiles.first()).toHaveAttribute("href", "/realizacje/uniqueideas");
  await expect(tiles.first().locator("img")).toHaveAttribute("alt", /Unique Ideas Foundation/);
  await expect(works.getByRole("link", { name: "Wszystkie realizacje" })).toHaveAttribute("href", "/realizacje");
  await expect(tiles.first().locator(".bp-collage-shot")).toHaveCSS("border-radius", "10px");
  // every site is named under its screenshot without hovering
  await expect(tiles.first().locator(".bp-collage-cap b")).toBeVisible();
});

test("the work collage spans the full window width", async ({ page, isMobile }) => {
  test.skip(isMobile, "desktop layout only");
  await page.setViewportSize({ width: 1600, height: 900 });
  await page.goto("/");
  const box = await page.locator(".bp-collage").boundingBox();
  expect(box!.x).toBeLessThan(40);
  expect(box!.x + box!.width).toBeGreaterThan(1600 - 40);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(1600);
});

test.describe("collage drift", () => {
  const drift = async (page: import("@playwright/test").Page, reduce: boolean, testInfo: import("@playwright/test").TestInfo) => {
    test.skip(testInfo.project.name !== "desktop", "drift is desktop only");
    await page.emulateMedia({ reducedMotion: reduce ? "reduce" : "no-preference" });
    await page.goto("/");
    test.skip(!(await page.evaluate(() => CSS.supports("animation-timeline: view()"))), "no scroll-driven animations");
    return page.locator(".bp-collage-col").nth(1);
  };

  test("columns drift by default (positive control)", async ({ page }, testInfo) => {
    await expect(await drift(page, false, testInfo)).toHaveCSS("animation-name", "bp-drift");
  });

  test("columns do not move with reduced motion", async ({ page }, testInfo) => {
    await expect(await drift(page, true, testInfo)).toHaveCSS("animation-name", "none");
  });
});

test.describe("plan motion", () => {
  const plan = async (page: import("@playwright/test").Page, reduce: boolean) => {
    await page.emulateMedia({ reducedMotion: reduce ? "reduce" : "no-preference" });
    await page.goto("/");
    const fixes = page.locator(".bp-fixes");
    if (reduce) {
      await fixes.scrollIntoViewIfNeeded();
      return fixes;
    }
    // scroll again until the list reports itself on screen: a scroll before hydration can be undone by Lenis
    await expect(async () => {
      await fixes.scrollIntoViewIfNeeded();
      await expect(fixes).toHaveAttribute("data-visible", "", { timeout: 1000 });
    }).toPass();
    return fixes;
  };

  test("the fixes hand over to the next one on their own until a click", async ({ page }) => {
    // hydration under a full parallel run can take a while before the 5s stroke even starts
    test.slow();
    const fixes = await plan(page, false);
    // the 5s stroke on the open fix ends, so the second fix opens without a click
    await expect(fixes.locator("button").nth(1)).toHaveAttribute("aria-expanded", "true", { timeout: 15000 });
    await fixes.locator("button").first().click();
    await expect(fixes).not.toHaveAttribute("data-auto");
  });

  test("under reduced motion the first fix stays open", async ({ page }) => {
    const fixes = await plan(page, true);
    await page.waitForTimeout(6000);
    await expect(fixes.locator("button").first()).toHaveAttribute("aria-expanded", "true");
  });

  test("the black opens from a card over the pinned work section, and rests under reduced motion", async ({ page }) => {
    await page.goto("/");
    test.skip(!(await page.evaluate(() => CSS.supports("animation-timeline: view()"))), "no scroll-driven animations");
    const layer = page.locator(".bp-plan > .bp-sec-grain");
    const works = page.locator(".bp-works");
    await expect(layer).toHaveCSS("animation-name", "bp-card-open");
    // Plan rides over the pinned work section, which recedes under it
    await expect(works).toHaveCSS("position", "sticky");
    await expect(works.locator("> .bp-shell")).toHaveCSS("animation-name", "bp-recede");
    await page.emulateMedia({ reducedMotion: "reduce" });
    await expect(layer).toHaveCSS("animation-name", "none");
    await expect(works.locator("> .bp-shell")).toHaveCSS("animation-name", "none");
  });
});

test("the plan accordion opens one fix at a time and lights its part of the plan", async ({ page }) => {
  await page.goto("/");
  const plan = section(page, "Planujemy stronę, zanim ją zaprojektujemy");
  await plan.scrollIntoViewIfNeeded();
  const triggers = plan.locator(".bp-fixes button");
  await expect(triggers).toHaveText(["Nie widać Cię w Google", "Strona ładuje się wieki", "Nikt się nie kontaktuje"]);
  await expect(triggers.first()).toHaveAttribute("aria-expanded", "true");
  await expect(plan.getByText("Struktura i treść pisane pod wyszukiwanie lokalne")).toBeVisible();
  await expect(plan.getByText("Formularz i ścieżka kontaktu w centrum układu")).toBeHidden();
  await expect(plan.locator("[data-focus]")).toHaveAttribute("data-focus", "google");

  await triggers.nth(1).click();
  await expect(plan.locator("[data-focus]")).toHaveAttribute("data-focus", "speed");
  expect((await plan.locator(".bp-plan-load").boundingBox())!.width).toBeGreaterThan(100);

  await triggers.nth(2).focus();
  await page.keyboard.press("Enter");
  await expect(triggers.nth(2)).toHaveAttribute("aria-expanded", "true");
  await expect(triggers.first()).toHaveAttribute("aria-expanded", "false");
  await expect(plan.getByText("Formularz i ścieżka kontaktu w centrum układu")).toBeVisible();
  await expect(plan.getByText("Struktura i treść pisane pod wyszukiwanie lokalne")).toBeHidden();
  await expect(plan.locator("[data-focus]")).toHaveAttribute("data-focus", "contact");
  await expect(plan.getByRole("img", { name: /Schemat strony/ })).toBeVisible();
  // the draw is triggered by scrolling in
  await plan.scrollIntoViewIfNeeded();
  await expect(plan.locator(".bp-plan-draw")).toHaveAttribute("data-in", "");
});

test("the plan route ends fully drawn", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const route = section(page, "Planujemy stronę, zanim ją zaprojektujemy").locator(".bp-route");
  expect(await route.evaluate((el) => Math.abs(parseFloat(getComputedStyle(el).strokeDashoffset)))).toBeLessThan(0.5);
});

test("pricing shows three packages from the price list and the dedicated project", async ({ page }, testInfo) => {
  await page.goto("/");
  const pricing = section(page, "Trzy pakiety. Cena znana przed startem.");
  await pricing.scrollIntoViewIfNeeded();

  const plans = pricing.locator("article.bp-plan-col");
  await expect(plans.locator("h3")).toHaveText(["Strona start", "Strona Pro", "Sklep online"]);
  await expect(plans.locator(".bp-price")).toHaveText([/^od2\s500\szł$/, /^od3\s900\szł$/, /^od4\s900\szł$/]);
  await expect(plans.locator(".bp-days")).toHaveText(["od 7 dni roboczych", "od 14 dni roboczych", "od 21 dni roboczych"]);
  await expect(pricing.locator(".bp-is-top .bp-pick")).toHaveText("Najczęściej wybierany");
  await expect(pricing.locator(".bp-custom")).toContainText("Projekt dedykowany");
  await expect(pricing.locator(".bp-sec-head").getByRole("link", { name: "Umów rozmowę" }).first()).toHaveAttribute("href", "/kontakt");
  await expect(pricing.getByRole("link", { name: "Pełny cennik" })).toHaveAttribute("href", "/cennik");
  await expect(plans.getByRole("link", { name: "Umów rozmowę" })).toHaveCount(3);
  await expect(plans.nth(2).getByRole("link", { name: "Umów rozmowę" })).toHaveAttribute("href", "/kontakt?temat=sklep");
  await expect(pricing.locator(".bp-custom").getByRole("link", { name: "Umów rozmowę" })).toHaveAttribute("href", "/kontakt?temat=dedykowany");
  const cells = pricing.locator(".bp-plans > *");
  await expect(cells).toHaveCount(4);
  await expect(cells.nth(3)).toHaveClass(/bp-custom/);
  if (testInfo.project.name === "desktop") {
    const heights = await cells.evaluateAll((els) => els.map((el) => el.getBoundingClientRect().height));
    expect(Math.max(...heights) - Math.min(...heights)).toBeLessThanOrEqual(1);
    const sizes = await cells.evaluateAll((els) => els.map((el) => getComputedStyle(el.querySelector(".bp-row-act")!).fontSize));
    expect(sizes[3]).toBe(sizes[2]);
    expect(await cells.nth(3).locator("h3").count()).toBe(1);
  }
});

test("the offer section links the four services and the hub", async ({ page }) => {
  await page.goto("/");
  const offer = section(page, "Strony, sklepy, reklamy i AI dla małych firm");
  await expect(offer.locator('a[href^="/oferta/"]')).toHaveCount(4);
  for (const slug of ["strony-www", "sklepy-internetowe", "reklamy-meta-google", "wdrozenia-ai"]) {
    await expect(offer.locator(`a[href="/oferta/${slug}"]`)).toHaveCount(1);
  }
  await expect(offer.getByRole("link", { name: "Cała oferta" })).toHaveAttribute("href", "/oferta");
  await expect(offer).not.toContainText("zł");
});

test("the offer list keeps exactly one active service while scrolling and on focus", async ({ page, isMobile }) => {
  test.skip(isMobile, "pinned layout is desktop only");
  await page.goto("/");
  const offer = section(page, "Strony, sklepy, reklamy i AI dla małych firm");
  const items = offer.locator(".bp-offer-item");
  await offer.scrollIntoViewIfNeeded();
  const activeIndex = () => items.evaluateAll((els) => els.findIndex((el) => el.hasAttribute("data-active")));
  for (let i = 0; i < 4; i++) {
    await expect(offer.locator(".bp-offer-item[data-active]")).toHaveCount(1);
    await page.mouse.wheel(0, 250);
  }
  // scroll drives the index: down the list a later service takes over, back up the first one returns
  await expect.poll(activeIndex).toBeGreaterThanOrEqual(2);
  for (let i = 0; i < 8; i++) {
    await expect(offer.locator(".bp-offer-item[data-active]")).toHaveCount(1);
    await page.mouse.wheel(0, -250);
  }
  await expect.poll(activeIndex).toBe(0);
  await items.nth(3).locator("a").focus();
  await expect(items.nth(3)).toHaveAttribute("data-active", "");
  await expect(offer.locator('.bp-offer-art[data-active]')).toHaveAttribute("data-slug", "wdrozenia-ai");
});

test("without JS every offer row shows its name and problem line", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  await page.goto("/");
  const last = page.locator(".bp-offer-item").nth(3);
  await expect(last.locator("span")).toHaveCSS("opacity", "1");
  await expect(last.locator("b")).toHaveCSS("color", "rgb(238, 241, 245)");
  await context.close();
});

test("the process lists five steps with their days", async ({ page }) => {
  await page.goto("/");
  const process = section(page, "Od zapytania do publikacji w pięciu krokach");
  await expect(process.locator(".bp-steps h3")).toHaveText([
    "Piszesz albo dzwonisz",
    "Doprecyzowujemy",
    "Projekt i wdrożenie",
    "Testy i poprawki",
    "Publikacja i szkolenie",
  ]);
  await expect(process.locator(".bp-day")).toHaveText(["Dzień 0", "Dzień 1", "Dzień 2–10", "Przed startem", "Start"]);
});

test("the quotes carousel moves with its arrows", async ({ page, isMobile }) => {
  test.skip(isMobile, "desktop layout only");
  await page.goto("/");
  const quotes = section(page, "Opinie klientów");
  const track = quotes.locator(".bp-quote-track");
  const prev = quotes.getByRole("button", { name: "Poprzednia opinia" });
  await expect(prev).toBeDisabled();
  await quotes.getByRole("button", { name: "Następna opinia" }).click();
  await expect.poll(() => track.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0);
  await expect(prev).toBeEnabled();
});

test.describe("quotes carousel behaviour", () => {
  test.beforeEach(async ({ page, isMobile }) => {
    test.skip(isMobile, "desktop layout only");
    await page.goto("/");
  });
  const get = (page: import("@playwright/test").Page) => {
    const quotes = section(page, "Opinie klientów");
    return {
      quotes,
      track: quotes.locator(".bp-quote-track"),
      prev: quotes.getByRole("button", { name: "Poprzednia opinia" }),
      next: quotes.getByRole("button", { name: "Następna opinia" }),
    };
  };

  test("a vertical wheel over the track still scrolls the page", async ({ page }) => {
    const { track } = get(page);
    await track.scrollIntoViewIfNeeded();
    await track.hover();
    const before = await page.evaluate(() => window.scrollY);
    await page.mouse.wheel(0, 600);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(before);
  });

  test("the arrows disable at the ends and go back", async ({ page }) => {
    const { track, prev, next } = get(page);
    // wait for each smooth scroll to land before reading the button again, or a click can hit a button that just disabled
    const settled = async () => {
      let last = -1;
      await expect.poll(async () => { const now = await track.evaluate((el) => el.scrollLeft); const still = now === last; last = now; return still; }, { intervals: [150] }).toBe(true);
    };
    for (let i = 0; i < 4 && (await next.isEnabled()); i++) {
      await next.click();
      await settled();
    }
    await expect(next).toBeDisabled();
    await expect(prev).toBeEnabled();
    const end = await track.evaluate((el) => el.scrollLeft);
    await prev.click();
    await expect.poll(() => track.evaluate((el) => el.scrollLeft)).toBeLessThan(end);
  });

  test("the disabled state follows a manual scroll", async ({ page }) => {
    const { track, next } = get(page);
    await track.evaluate((el) => { el.scrollLeft = el.scrollWidth; });
    await expect(next).toBeDisabled();
  });

  test("the track pans with the keyboard", async ({ page }) => {
    const { track } = get(page);
    await track.focus();
    await page.keyboard.press("ArrowRight");
    await expect.poll(() => track.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0);
  });
});

test("testimonials quote three named clients over the three facts", async ({ page }) => {
  await page.goto("/");
  const quotes = section(page, "Opinie klientów");
  await expect(quotes.locator("blockquote")).toHaveCount(3);
  await expect(quotes.locator("figcaption b")).toHaveText(["Kamil Głogowski", "Igor Romanowski", "Andrzej Szymko"]);
  await expect(quotes.locator(".bp-facts b")).toHaveText(["10+", "1–2", "24 h"]);
});

test("the close asks for a call and points to the offer", async ({ page }) => {
  await page.goto("/");
  const close = page.locator("section.bp-close");
  await expect(close.getByRole("heading", { level: 2 })).toHaveText("Opowiedz, czego potrzebuje Twoja firma.");
  await expect(close.getByRole("link", { name: "Umów rozmowę" })).toHaveAttribute("href", "/kontakt");
  await expect(close.getByRole("link", { name: "Zobacz ofertę" })).toHaveAttribute("href", "/oferta");
});

test("the home page follows the section order and nothing else", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("main h2")).toHaveText([
    "Ostatnie realizacje stron internetowych",
    "Planujemy stronę, zanim ją zaprojektujemy",
    "Strony, sklepy, reklamy i AI dla małych firm",
    "Trzy pakiety. Cena znana przed startem.",
    "Od zapytania do publikacji w pięciu krokach",
    "Opinie klientów",
    "Najczęstsze pytania o stronę dla firmy",
    "Opowiedz, czego potrzebuje Twoja firma.",
  ]);
});

test("the whole home page has no axe violations", async ({ page }) => {
  await page.goto("/");
  // generous wait: CI renders the Silk in software, which slows the hero timers (see hero.spec.ts)
  await expect(page.locator("section#hero .bp-pane")).toHaveAttribute("data-stage", "3", { timeout: 20000 });
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations).toEqual([]);
});

test("the process reads left to right on desktop", async ({ page, isMobile }) => {
  test.skip(isMobile, "desktop layout only");
  await page.goto("/");
  const steps = section(page, "Od zapytania do publikacji w pięciu krokach").locator(".bp-steps li");
  const [a, b] = [await steps.nth(0).boundingBox(), await steps.nth(1).boundingBox()];
  expect(b!.x).toBeGreaterThan(a!.x);
  expect(Math.abs(b!.y - a!.y)).toBeLessThan(2);
});

test("the process line is drawn horizontally by scroll (positive control)", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "desktop only");
  await page.goto("/");
  test.skip(!(await page.evaluate(() => CSS.supports("animation-timeline: view()"))), "no scroll-driven animations");
  const name = await page.locator(".bp-steps").evaluate((el) => getComputedStyle(el, "::before").animationName);
  expect(name).toBe("bp-grow-x");
});

test.describe("reduced motion process", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });
  test("the process line is fully drawn", async ({ page }) => {
    await page.goto("/");
    const line = await page.locator(".bp-steps").evaluate((el) => {
      const s = getComputedStyle(el, "::before");
      return { animation: s.animationName, transform: s.transform };
    });
    expect(line.animation).toBe("none");
    expect(line.transform === "none" || line.transform === "matrix(1, 0, 0, 1, 0, 0)").toBe(true);
  });
});

test("SVG bp-dim bars stay visible on the home Plan drawing and the /oferta hero", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop");
  const opacities = (sel: string) => page.locator(sel).evaluateAll((els) => els.map((e) => +getComputedStyle(e).opacity));
  await page.goto("/");
  const plan = await opacities(".bp-plan-art rect.bp-dim");
  expect(plan.length).toBeGreaterThan(0);
  expect(plan.every((o) => o > 0)).toBe(true);
  await page.goto("/oferta");
  const hero = await opacities(".bp-offer-art rect.bp-dim");
  expect(hero.length).toBeGreaterThan(0);
  expect(hero.every((o) => o > 0)).toBe(true);
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });
  test("testimonials and all Plan answers are visible", async ({ page }) => {
    await page.goto("/");
    const lis = page.locator(".bp-quote-reveal li");
    await expect(lis).toHaveCount(3);
    for (const li of await lis.all()) await expect(li).toHaveCSS("opacity", "1");
    for (const t of ["Struktura i treść pisane pod wyszukiwanie lokalne", "Optymalizacja szybkości przed publikacją", "Formularz i ścieżka kontaktu w centrum układu"])
      await expect(page.getByText(t)).toBeVisible();
  });
});
