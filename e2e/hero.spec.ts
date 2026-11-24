import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

import { HERO_WIRES } from "../src/constants/heroWires";
import { HERO_WORK } from "../src/constants/work";

test("home hero carries the offer, the timeline and the two actions", async ({ page }) => {
  await page.goto("/");
  const hero = page.locator("section#hero");

  await expect(hero.getByRole("heading", { level: 1 })).toHaveText(/^Strony internetowe .*Szczecina/);
  await expect(hero.getByText("1–2 tygodnie po akceptacji projektu", { exact: false })).toBeVisible();
  await expect(hero.getByRole("link", { name: "Umów rozmowę" })).toHaveAttribute("href", "/kontakt");
  await expect(hero.getByRole("link", { name: "Zobacz ofertę" })).toHaveAttribute("href", "/oferta");
});

/* the build timeline reaches stage 3 at 3760ms after hydration (src/lib/hero/buildTimeline.ts) */
/* CI has no GPU: the page-wide Silk renders in software there and delays the timers, so wait well past that */
const STAGE_3_TIMEOUT_MS = 20000;

test("the hero builds a page on the grid and reveals a real client site", async ({ page }) => {
  await page.goto("/");
  const pane = page.locator("section#hero .bp-pane");
  const url = page.locator("section#hero .bp-url");

  await expect(url).toHaveText("nowa-strona.pl");
  await expect(pane).toHaveAttribute("data-stage", "3", { timeout: STAGE_3_TIMEOUT_MS });
  await expect(url).toHaveText("uniqueideasfoundation.pl");
  await expect(page.locator("section#hero .bp-build-steps li.bp-on")).toHaveCount(4);
});

test.describe("reduced motion build", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });

  test("shows the finished site straight away", async ({ page }) => {
    await page.goto("/");
    /* well under the ~3760ms the animated cycle needs, so "instant" stays distinct from "animated" */
    await expect(page.locator("section#hero .bp-pane")).toHaveAttribute("data-stage", "3", { timeout: 3000 });
    // the first hero site's own wireframe, every box drawn
    await expect(page.locator("section#hero .bp-bw.bp-in")).toHaveCount(HERO_WIRES[HERO_WORK[0].slug]?.length ?? 0);
  });
});

test("the mobile menu opens, lists the pages and closes on Escape", async ({ page, isMobile }) => {
  test.skip(!isMobile, "the menu button only shows below 1024px");
  await page.goto("/");
  const button = page.getByRole("button", { name: "Otwórz menu" });
  await button.click();
  const sheet = page.locator("#bp-sheet");
  await expect(sheet).toBeVisible();
  await expect(sheet.getByRole("link")).toHaveText(["Oferta", "Realizacje", "Proces", "O nas", "Kontakt", "Cennik", "FAQ"]);
  await page.keyboard.press("Escape");
  await expect(sheet).toBeHidden();
  await expect(page.getByRole("button", { name: "Otwórz menu" })).toBeFocused();
});

test("home hero, header and footer have no axe violations", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("section#hero .bp-pane")).toHaveAttribute("data-stage", "3", { timeout: STAGE_3_TIMEOUT_MS });

  const results = await new AxeBuilder({ page })
    .include("header.bp-top")
    .include("section#hero")
    .include("footer#site-footer")
    .analyze();

  expect(results.violations).toEqual([]);
});

test("the build frame stays inside the grid, the editor runs to the window edge, no sideways scroll", async ({ page, isMobile }) => {
  test.skip(isMobile, "desktop layout only");
  for (const width of [1024, 1280, 1600]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    const code = page.locator("section#hero .bp-code-win");
    const build = page.locator("section#hero .bp-build");
    const shell = await page.locator("section#hero .bp-shell").boundingBox();
    await expect(code).toBeVisible();
    await expect(build).toHaveCSS("border-radius", "10px");
    const [c, b] = [await code.boundingBox(), await build.boundingBox()];
    expect(Math.round(c!.x + c!.width)).toBeGreaterThanOrEqual(width - 1);
    expect(Math.round(b!.x + b!.width)).toBeLessThanOrEqual(Math.round(shell!.x + shell!.width));
    expect(b!.y).toBeGreaterThan(c!.y);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  }
});
