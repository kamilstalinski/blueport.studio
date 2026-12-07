# Rytm sekcji strony głównej i navbar w stylu Payload — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Każda sekcja strony głównej dostaje własną kompozycję na siatce 4 kolumn (wzór: payloadcms.com), hero ma dwa nakładające się ekrany, a otwarty panel „Oferta” przyciemnia stronę.

**Architecture:** Zmieniamy istniejące komponenty w `src/components/sections/home/`, `HeroHome`, `Navbar`, `Footer` i ich style w `src/styles/bp.css` (sekcje „works”, „plan”, „pricing”, „process”, „quotes”, „close + footer”, „header”, „hero”, „Motion”, media 1023px). Przypinanie przez CSS `position: sticky`. Ruch zależny od scrolla: tam, gdzie wystarcza czysty CSS, używamy wzorca już obecnego w repo (`animation-timeline: view()` w `@supports`, jak dzisiejsza linia procesu); tam, gdzie scroll musi zmienić stan Reacta (aktywna usługa w Ofercie), `useScroll` + `useMotionValueEvent` z framer-motion. Bez nowych zależności.

**Tech Stack:** Next 16, React 19, framer-motion 12 (`LazyMotion strict` → tylko `m.*`), Lenis, Playwright e2e (+ `@axe-core/playwright`), Vitest.

**Spec:** `docs/superpowers/specs/2026-11-24-home-rytm-sekcji-design.md` — czytaj razem z planem, zwłaszcza „Mapa sekcji” i „Decyzje doprecyzowane po przeglądzie”.

## Global Constraints

- Bez nowych zależności w `package.json`.
- Klasy z prefiksem `bp-`, tokeny tylko z `.bp-scope` (`--tusz`, `--tusz-2`, `--line`, `--line-2`, `--kobalt`, `--kobalt-ink`, `--sygnal`, `--papier`, `--muted`, `--faint`, `--ease`).
- Animujemy tylko `transform`, `clip-path`, `filter`, `opacity` (zasada z bloku „Motion” w `bp.css`).
- Każdy efekt ma stan spoczynkowy przy `prefers-reduced-motion: reduce` (dopisz selektor do istniejącego bloku `@media (prefers-reduced-motion: reduce)` w sekcji Motion) i treść czytelną bez JS.
- Żadnego nowego copy z obietnicami; nagłówki h2 sekcji bez zmian (test kolejności `main h2` w `e2e/home.spec.ts` ma zostać zielony).
- Zero naruszeń axe na `/` (test „the whole home page has no axe violations”).
- Poniżej 1024px: jedna kolumna, wszystkie przypięcia i parallax wyłączone, mobile menu bez zmian.
- Testy e2e: `npx playwright test <plik> --project=desktop --project=mobile`; wizualne tylko w Task 11.
- Pracujemy na nowej gałęzi `feat/home-rytm` od `main` (nie na `fix/deploy-fail-fast`; niezacommitowane zmiany w `design/social` nie są częścią tej pracy).

## Review Focus

1. **Przewijanie Lenisem przez przypiętą Ofertę** — aktywna usługa ma się zmieniać płynnie, w obie strony, i nigdy nie zostać „pomiędzy” (zawsze dokładnie jedna aktywna). Test w Task 6.
2. **Klawiatura w nowych kontrolkach** (akordeon Planu, strzałki karuzeli, lista Oferty, zamknięcie panelu) — Tab dochodzi do każdego linku, fokus widoczny, Esc zamyka panel i nie zostawia przyciemnienia. Testy w Task 2, 5, 6, 9.
3. **Szerokość 1024–1280px** — ekrany hero wychodzące poza `bp-shell` nie mogą tworzyć poziomego scrolla strony. Test w Task 3.
4. **Reduced motion** — linia procesu od razu pełna, kolaż bez przesunięć, przyciemnienie bez fade. Testy w Task 4, 8.
5. **Przyciemnienie nie blokuje strony po zamknięciu** — po zamknięciu panelu warstwa nie łapie kliknięć (`pointer-events: none`). Test w Task 2.

---

### Task 0: Gałąź i dokumenty

**Files:**
- Modify: `.gitignore` (już ma `.superpowers/`)
- Add: spec i ten plan

- [ ] **Step 1:** `git switch -c feat/home-rytm main` (zachowując niezacommitowane zmiany użytkownika w `design/social` w drzewie roboczym — nie dodawaj ich do commitów; jeśli `switch` odmówi przez konflikt, użyj worktree przez superpowers:using-git-worktrees).
- [ ] **Step 2:** Commit:

```bash
git add .gitignore docs/superpowers/specs/2026-11-24-home-rytm-sekcji-design.md docs/superpowers/plans/2026-11-24-home-rytm-sekcji.md
git commit -m "docs(home): design and plan for the section rhythm"
```

---

### Task 1: Usunięcie sekcji domen

**Files:**
- Modify: `src/app/page.tsx` (usuń import i `<LiveDomains />`)
- Delete: `src/components/sections/home/LiveDomains.tsx`, `src/components/sections/home/DomainMarquee.tsx`
- Modify: `src/constants/seoCopy.test.ts:21` (usuń wpis `LiveDomains.tsx`)
- Modify: `src/styles/bp.css` (blok „live sites” oraz wszystkie selektory `.bp-live`, `.bp-domains` w hover/media)
- Test: `e2e/home.spec.ts`

- [ ] **Step 1:** W `e2e/home.spec.ts` zastąp test „the client domains link out…” testem:

```ts
test("the home page has no live-domains strip", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".bp-domains, .bp-live")).toHaveCount(0);
});
```
Usuń stałe `DOMAINS` i `HREFS`.
- [ ] **Step 2:** `npx playwright test e2e/home.spec.ts -g "live-domains" --project=desktop` → FAIL (count 1).
- [ ] **Step 3:** Usuń komponenty, import, wpis w teście SEO i CSS.
- [ ] **Step 4:** `npx playwright test e2e/home.spec.ts --project=desktop && npm test` → PASS.
- [ ] **Step 5:** `git commit -am "feat(home): drop the live domains strip"` (+ `git add -u` dla usuniętych plików).

---

### Task 2: Navbar — przyciemnienie i panel w układzie Payload

**Files:**
- Modify: `src/components/layout/Navbar.tsx`
- Modify: `src/styles/bp.css` (blok header / `.bp-mega*`)
- Test: `e2e/chrome.spec.ts`

**Interfaces:**
- Produces: element `.bp-dim` (rodzeństwo `.bp-shell` w `<header>`), `data-open` gdy `isPanelOpen`, `aria-hidden="true"`.

- [ ] **Step 1:** W `e2e/chrome.spec.ts` (describe „navbar on desktop”):
  - w teście „Oferta opens the offer panel…” zamień `await expect(nav.locator(".bp-mega img")).toHaveCount(0);` na `await expect(nav.locator(".bp-mega img")).toHaveCount(1);` i dodaj `await expect(nav.getByRole("link", { name: "Wszystkie realizacje" })).toHaveAttribute("href", "/realizacje");`
  - dodaj test:

```ts
test("the open panel dims the page and a click on the dim closes it", async ({ page }) => {
  await page.goto("/o-nas");
  const dim = page.locator(".bp-dim");
  await expect(dim).not.toHaveAttribute("data-open", "");
  await page.getByRole("navigation", { name: "Główna nawigacja" }).getByRole("link", { name: "Oferta" }).hover();
  await expect(dim).toHaveAttribute("data-open", "");
  await expect(dim).toHaveAttribute("aria-hidden", "true");
  await page.mouse.click(700, 800);
  await expect(dim).not.toHaveAttribute("data-open", "");
  await expect.poll(() => dim.evaluate((el) => getComputedStyle(el).pointerEvents)).toBe("none");
});

test("Escape closes the panel and removes the dim", async ({ page }) => {
  await page.goto("/o-nas");
  await page.getByRole("navigation", { name: "Główna nawigacja" }).getByRole("link", { name: "Oferta" }).focus();
  await expect(page.locator(".bp-dim")).toHaveAttribute("data-open", "");
  await page.keyboard.press("Escape");
  await expect(page.locator(".bp-dim")).not.toHaveAttribute("data-open", "");
});
```
- [ ] **Step 2:** `npx playwright test e2e/chrome.spec.ts --project=desktop` → FAIL.
- [ ] **Step 3:** W `Navbar.tsx`:
  - Panel: siatka 4 kolumn — kol. 1 `.bp-mega-card` (obecny tekst „Nie wiesz, od czego zacząć?…” + „Umów rozmowę”), kol. 2 „Usługi”, kol. 3 „Ceny”, kol. 4 nowy `.bp-mega-work`: `next/image` z `WORK_SITES[0].image` (alt = `WORK_SITES[0].name`), pod nim `Link href="/realizacje"` „Wszystkie realizacje <Arrow />”. `.bp-mega-card` zmienia `grid-column` z `3 / 5` na `1 / 2`.
  - `<div className="bp-dim" aria-hidden="true" data-open={isPanelOpen ? "" : undefined} onClick={closePanel} />` jako ostatnie dziecko `<header>`.
  - Linia pod otwartą pozycją: `.bp-nav-item > a[data-open]::after` jak istniejący `aria-current` (2px `--kobalt`).
- [ ] **Step 4:** CSS: `.bp-dim { position: fixed; inset: var(--row) 0 0; z-index: -1; background: rgb(0 0 0 / .6); backdrop-filter: blur(2px); opacity: 0; pointer-events: none; transition: opacity .2s; }`, `.bp-dim[data-open] { opacity: 1; pointer-events: auto; }`; `display: none` poniżej 1024px; w reduced motion `transition: none`. Panel (`.bp-mega`) musi leżeć nad `.bp-dim` (oba w stacking context `.bp-top`).
- [ ] **Step 5:** `npx playwright test e2e/chrome.spec.ts e2e/hero.spec.ts --project=desktop --project=mobile` → PASS (w tym axe w hero.spec).
- [ ] **Step 6:** `git commit -am "feat(nav): dim the page under the open offer panel, Payload-style panel columns"`

---

### Task 3: Hero — dwa ekrany do prawej krawędzi

**Files:**
- Create: `src/components/sections/HeroCodeScreen.tsx`
- Modify: `src/components/sections/HeroHome.tsx`, `src/styles/bp.css` (blok „hero”, media 1023px)
- Test: `e2e/hero.spec.ts`

**Interfaces:**
- Produces: `export function HeroCodeScreen(): JSX.Element` — server component, `aria-hidden="true"`, root `.bp-code-win` (używa `.bp-win` / `.bp-win-bar`).

- [ ] **Step 1:** Dodaj do `e2e/hero.spec.ts`:

```ts
test("two screens bleed to the right edge without a sideways scroll", async ({ page, isMobile }) => {
  test.skip(isMobile, "desktop layout only");
  for (const width of [1024, 1280, 1600]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    const code = page.locator("section#hero .bp-code-win");
    const build = page.locator("section#hero .bp-build");
    await expect(code).toBeVisible();
    const [c, b] = [await code.boundingBox(), await build.boundingBox()];
    expect(Math.round(c!.x + c!.width)).toBeGreaterThanOrEqual(width - 1);
    expect(Math.round(b!.x + b!.width)).toBeGreaterThanOrEqual(width - 1);
    expect(b!.y).toBeGreaterThan(c!.y);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  }
});
```
- [ ] **Step 2:** Uruchom → FAIL (brak `.bp-code-win`).
- [ ] **Step 3:** `HeroCodeScreen`: pasek z nazwą pliku (`front-page.php` albo `page.tsx`), 12–16 linii kodu z numerami w `<pre class="bp-mono">`, kolorowanie przez `<span>` z klasami `bp-c-key|bp-c-str|bp-c-com` (kolory z tokenów: `--kobalt-ink`, `--sygnal-2`, `--faint`). Treść kodu = wybór buildera (bez nazw klientów).
- [ ] **Step 4:** `HeroHome`: w `.bp-hero-visual` najpierw `<HeroCodeScreen />`, potem `<HeroBuildFrame />`. CSS ≥1024px: `.bp-hero-visual` rozciąga się do krawędzi okna przez `margin-right: calc(-1 * ((100vw - min(var(--max), 100vw - 2 * var(--gut))) / 2 + var(--gut)))` (dopasuj do faktycznej definicji `.bp-shell`); `.bp-code-win` absolutnie, wyżej i przesunięty w prawo (np. `left: 22%; top: -48px; right: 0`), `.bp-build` niżej i z cieniem nad nim; prawy brzeg obu bez ramki/zaokrąglenia. `.bp-hero` ma już `overflow: hidden` — sprawdź, że to wystarcza, żeby nie było scrolla poziomego. <1024px: `.bp-code-win { display: none; }`.
- [ ] **Step 5:** `npx playwright test e2e/hero.spec.ts --project=desktop --project=mobile` → PASS (istniejące testy budowania i axe też).
- [ ] **Step 6:** `git add -A src && git commit -m "feat(hero): code editor behind the build frame, both bleeding to the right edge"`

---

### Task 4: Realizacje — wyśrodkowany nagłówek + kolaż z parallaxem

**Files:**
- Modify: `src/components/sections/home/WorkWall.tsx` (staje się server componentem — usuń `"use client"` i `useState`)
- Modify: `src/styles/bp.css` (blok „works”, Motion, media)
- Test: `e2e/home.spec.ts`

- [ ] **Step 1:** Zastąp test „the work list swaps the browser window…”:

```ts
test("the work collage links six client sites and the full list", async ({ page }) => {
  await page.goto("/");
  const works = section(page, "Ostatnie realizacje stron internetowych");
  const tiles = works.locator(".bp-collage a");
  await expect(tiles).toHaveCount(6);
  await expect(tiles.first()).toHaveAttribute("href", "/realizacje/uniqueideas");
  await expect(tiles.first().locator("img")).toHaveAttribute("alt", /Unique Ideas Foundation/);
  await expect(works.getByRole("link", { name: "Wszystkie realizacje" })).toHaveAttribute("href", "/realizacje");
});

test.describe("reduced motion collage", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });
  test("collage columns do not move", async ({ page }) => {
    await page.goto("/");
    const cols = page.locator(".bp-collage-col");
    for (const i of [0, 1, 2]) await expect(cols.nth(i)).toHaveCSS("animation-name", "none");
  });
});
```
- [ ] **Step 2:** Uruchom → FAIL.
- [ ] **Step 3:** Markup: `.bp-sec-head` wyśrodkowany na `1 / 5` (h2 + p), pod nim `.bp-collage` = 3 kolumny `.bp-collage-col` (siatka: kol. 1, kol. 2–3, kol. 4), łącznie `WORK_SITES.slice(0, 6)` rozdzielone po 2 na kolumnę; kafel = `Link href={`/realizacje/${slug}`}` z `next/image` (`image`, alt `name`), podpis nazwa + domena (`bp-mono`) widoczny na hover/focus. Pod kolażem `.bp-rows-act` z „Wszystkie realizacje”.
- [ ] **Step 4:** Parallax w `@supports (animation-timeline: view())`: `@keyframes bp-drift { from { transform: translateY(var(--drift)); } to { transform: translateY(calc(-1 * var(--drift))); } }`, kolumny z `--drift: 0px / 48px / 24px`, `animation: bp-drift linear both; animation-timeline: view();`. Reduced motion: `animation: none`. <1024px: jedna/dwie kolumny, bez animacji. Hover kafla: obraz `filter: brightness(1.08)`, strzałka `translateX(4px)`. Usuń nieużywane style `.bp-work-*`.
- [ ] **Step 5:** `npx playwright test e2e/home.spec.ts --project=desktop --project=mobile` → PASS.
- [ ] **Step 6:** `git commit -am "feat(home): work collage with scroll drift"`

---

### Task 5: Plan — akordeon + przypięty szkic z podświetleniem

**Files:**
- Modify: `src/components/sections/home/PlanSection.tsx` (część interaktywna jako client)
- Modify: `src/components/sections/home/PlanArt.tsx` (dziś nieużywany — staje się jedynym źródłem SVG)
- Modify: `src/styles/bp.css` (blok „plan”)
- Test: `e2e/home.spec.ts`

**Interfaces:**
- Produces: `PlanArt({ focus }: { focus: "google" | "speed" | "contact" })` — SVG obecnego planu (skopiuj z `PlanSection`, klasy `bp-*`), root `data-focus={focus}`, grupy `<g className="bp-zone" data-zone="google|speed|contact">`: google = pasek nagłówka + blok hero + 3 bloki treści; speed = nowy pasek ładowania na górze ramki (`rect.bp-load`); contact = formularz + `.bp-route` + `.bp-pin`.
- `FIXES` dostaje pole `zone` w tej kolejności: google, speed, contact.

- [ ] **Step 1:** Zastąp test „the plan section argues with a traced page plan”:

```ts
test("the plan accordion opens one fix at a time and lights its part of the plan", async ({ page }) => {
  await page.goto("/");
  const plan = section(page, "Planujemy stronę, zanim ją zaprojektujemy");
  const triggers = plan.locator(".bp-fixes button");
  await expect(triggers).toHaveText(["Nie widać Cię w Google", "Strona ładuje się wieki", "Nikt się nie kontaktuje"]);
  await expect(triggers.first()).toHaveAttribute("aria-expanded", "true");
  await expect(plan.getByText("Struktura i treść pisane pod wyszukiwanie lokalne")).toBeVisible();
  await expect(plan.locator("[data-focus]")).toHaveAttribute("data-focus", "google");

  await triggers.nth(2).focus();
  await page.keyboard.press("Enter");
  await expect(triggers.nth(2)).toHaveAttribute("aria-expanded", "true");
  await expect(triggers.first()).toHaveAttribute("aria-expanded", "false");
  await expect(plan.getByText("Formularz i ścieżka kontaktu w centrum układu")).toBeVisible();
  await expect(plan.locator("[data-focus]")).toHaveAttribute("data-focus", "contact");
  await expect(plan.getByRole("img", { name: /Schemat strony/ })).toBeVisible();
});
```
Test „the plan route ends fully drawn” zostaje (selektor `.bp-route`).
- [ ] **Step 2:** Uruchom → FAIL.
- [ ] **Step 3:** Markup: `.bp-plan-copy` w kol. 1 (h2, lead, `ul.bp-fixes`), każdy `li` = `<h3><button aria-expanded aria-controls>{<s>{was}</s>}</button></h3>` + panel `<div id role="region">` z `now`; zawsze dokładnie jeden otwarty (klik w otwarty nic nie robi). `.bp-plan-art` w kol. 2–4, `position: sticky; top: calc(var(--row) + 48px)`. Otwarty `li` ma 2px kreskę `--kobalt` z lewej. W szkicu `[data-focus=X] .bp-zone:not([data-zone=X]) { opacity: .35 }` z `transition: opacity .4s`. Rysowanie trasy (`.bp-plan-draw[data-in]`) bez zmian.
- [ ] **Step 4:** `npx playwright test e2e/home.spec.ts --project=desktop --project=mobile` → PASS.
- [ ] **Step 5:** `git commit -am "feat(home): plan accordion that lights its part of the page plan"`

---

### Task 6: Oferta — przypięta lista usług z podmienianą ilustracją

**Files:**
- Create: `src/components/sections/home/OfferScroller.tsx` (`"use client"`)
- Modify: `src/components/sections/home/HomeOffer.tsx`, `src/styles/bp.css`
- Test: `e2e/home.spec.ts`

**Interfaces:**
- Produces: `OfferScroller({ services }: { services: typeof SERVICES })`; każdy wiersz `li.bp-offer-item` z `data-active` (dokładnie jeden), w nim `Link href="/oferta/<slug>"` z nazwą usługi i `service.problem`; ilustracje `.bp-offer-art[data-slug]`, widoczna ta z `data-active`.
- Aktywny indeks: `useScroll({ target: listRef, offset: ["start center", "end center"] })` + `useMotionValueEvent(scrollYProgress, "change", p => setActive(Math.min(n - 1, Math.floor(p * n))))`; `onMouseEnter`/`onFocus` wiersza też ustawia aktywny.

- [ ] **Step 1:** Dodaj testy (stary test „the offer section links the four services and the hub” zostaje bez zmian):

```ts
test("the offer list keeps exactly one active service while scrolling and on focus", async ({ page, isMobile }) => {
  test.skip(isMobile, "pinned layout is desktop only");
  await page.goto("/");
  const offer = section(page, "Strony, sklepy, reklamy i AI dla małych firm");
  const items = offer.locator(".bp-offer-item");
  await offer.scrollIntoViewIfNeeded();
  for (let i = 0; i < 8; i++) {
    await expect(offer.locator(".bp-offer-item[data-active]")).toHaveCount(1);
    await page.mouse.wheel(0, i < 4 ? 250 : -250);
  }
  await items.nth(3).locator("a").focus();
  await expect(items.nth(3)).toHaveAttribute("data-active", "");
  await expect(offer.locator('.bp-offer-art[data-active]')).toHaveAttribute("data-slug", "wdrozenia-ai");
});
```
- [ ] **Step 2:** Uruchom → FAIL.
- [ ] **Step 3:** `HomeOffer`: nagłówek h2 + p w kol. 1–2 nad listą; `OfferScroller` = lista w kol. 1–2 (nazwy `font-size: clamp(32px, 3.4vw, 52px)`, nieaktywne `color: var(--line-2)`, aktywne `--papier` + `problem` i strzałka), panel ilustracji w kol. 3–4 `position: sticky; top: calc(50vh - <połowa wysokości>)`; lista ma tyle wysokości, by każda usługa była aktywna przez ~40vh scrolla. Ilustracje: wybór buildera z istniejących elementów (spec, „Zostawione builderowi”), crossfade `opacity .4s`. Link „Cała oferta” pod listą. <1024px: zwykła lista, wszystkie wiersze jasne z `problem`, bez ilustracji. Reduced motion: bez crossfade.
- [ ] **Step 4:** `npx playwright test e2e/home.spec.ts --project=desktop --project=mobile` → PASS (w tym axe dla całej strony).
- [ ] **Step 5:** `git add -A src && git commit -m "feat(home): pinned offer list with swapping illustration"`

---

### Task 7: Cennik — wyśrodkowany nagłówek, 4 komórki

**Files:**
- Modify: `src/components/sections/home/HomePricing.tsx`, `src/styles/bp.css` (blok „pricing”)
- Test: `e2e/home.spec.ts`

- [ ] **Step 1:** W teście cennika dodaj na końcu:

```ts
const cells = pricing.locator(".bp-plans > *");
await expect(cells).toHaveCount(4);
await expect(cells.nth(3)).toHaveClass(/bp-custom/);
```
- [ ] **Step 2:** Uruchom → FAIL.
- [ ] **Step 3:** `.bp-sec-head` na `1 / 5`, wyśrodkowany (h2, p, wiersze „Umów rozmowę” i „Pełny cennik” zostają w `.bp-sec-head`); `.bp-custom` przeniesiony jako 4. dziecko `.bp-plans` (dalej w `InView` z `bp-stagger` — dopisz `:nth-child(4)` delay .36s); `.bp-plans` = `repeat(4, 1fr)` na `1 / 5`; `.bp-custom` wygląda jak kolumna (padding jak `.bp-plan-col`, link „Umów rozmowę” na dole jako `.bp-row-act`).
- [ ] **Step 4:** `npx playwright test e2e/home.spec.ts --project=desktop --project=mobile` → PASS.
- [ ] **Step 5:** `git commit -am "feat(home): pricing as four cells under a centred heading"`

---

### Task 8: Proces — pozioma oś z rysowaną linią

**Files:**
- Modify: `src/components/sections/home/ProcessSection.tsx`, `src/styles/bp.css` (bloki „process” i Motion)
- Test: `e2e/home.spec.ts`

- [ ] **Step 1:** Dodaj:

```ts
test("the process reads left to right on desktop", async ({ page, isMobile }) => {
  test.skip(isMobile, "desktop layout only");
  await page.goto("/");
  const steps = section(page, "Od zapytania do publikacji w pięciu krokach").locator(".bp-steps li");
  const [a, b] = [await steps.nth(0).boundingBox(), await steps.nth(1).boundingBox()];
  expect(b!.x).toBeGreaterThan(a!.x);
  expect(Math.abs(b!.y - a!.y)).toBeLessThan(2);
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
```
- [ ] **Step 2:** Uruchom → FAIL.
- [ ] **Step 3:** Nagłówek na `1 / 5` (h2 w kol. 1–2, p w kol. 3–4); `ol.bp-steps` na `1 / 5`, `grid-template-columns: repeat(5, 1fr)` (świadomie poza 4 kolumnami — spec), w każdym `li`: `bp-day` nad `bp-what`, separator pionowy `--line`. Istniejący `.bp-steps::before` zmienia się na poziomy: `top: -1px; left: 0; right: 0; height: 2px; transform-origin: left;` z nowym `@keyframes bp-grow-x { from { transform: scaleX(0); } }`, `animation-range: cover 20% cover 60%`. <1024px: obecny pionowy układ i pionowa linia.
- [ ] **Step 4:** `npx playwright test e2e/home.spec.ts --project=desktop --project=mobile` → PASS.
- [ ] **Step 5:** `git commit -am "feat(home): horizontal process timeline drawn by scroll"`

---

### Task 9: Opinie — karuzela w komórkach siatki

**Files:**
- Create: `src/components/sections/home/QuotesCarousel.tsx` (`"use client"`)
- Modify: `src/components/sections/home/QuotesSection.tsx`, `src/styles/bp.css` (blok „quotes”)
- Test: `e2e/home.spec.ts`

**Interfaces:**
- Produces: `QuotesCarousel({ items }: { items: typeof TESTIMONIALS })` — `ul.bp-quote-track` (`overflow-x: auto; scroll-snap-type: x mandatory`), przyciski `button[aria-label="Poprzednia opinia"|"Następna opinia"]` przewijają `scrollBy({ left: ±cardWidth, behavior })` (`behavior: "auto"` przy reduced motion); `disabled` na krańcach.

- [ ] **Step 1:** Dodaj (test „testimonials quote three named clients…” zostaje):

```ts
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
```
- [ ] **Step 2:** Uruchom → FAIL.
- [ ] **Step 3:** Nagłówek h2 + p rozciągnięte na `1 / 5`; tor na `1 / 5`, karta = szerokość 2 kolumn (dwie widoczne, trzecia wystaje — tor ma `margin-right` do krawędzi okna jak w hero lub `padding-right`), karty z ramką `--line`; strzałki pod torem w kol. 1; `.bp-facts` pod spodem bez zmian. Stagger `InView` zostaje na torze. <1024px: karta ~85% szerokości, strzałki ukryte (gest).
- [ ] **Step 4:** `npx playwright test e2e/home.spec.ts --project=desktop --project=mobile` → PASS.
- [ ] **Step 5:** `git add -A src && git commit -m "feat(home): testimonials carousel on the grid"`

---

### Task 10: Stopka — kolumny na siatce + wielki napis

**Files:**
- Modify: `src/components/layout/Footer.tsx`, `src/styles/bp.css` (blok „close + footer”, media)
- Test: `e2e/chrome.spec.ts`

- [ ] **Step 1:** Dodaj:

```ts
test("the footer ends with the big blueport word, cut by the page edge", async ({ page }) => {
  await page.goto("/cennik");
  const word = page.getByRole("contentinfo").locator(".bp-foot-word");
  await expect(word).toHaveText("blueport");
  await expect(word).toHaveAttribute("aria-hidden", "true");
  await word.scrollIntoViewIfNeeded();
  const box = await word.boundingBox();
  const footer = await page.getByRole("contentinfo").boundingBox();
  expect(box!.y + box!.height).toBeGreaterThan(footer!.y + footer!.height);
});
```
- [ ] **Step 2:** Uruchom → FAIL.
- [ ] **Step 3:** `<p className="bp-foot-word" aria-hidden="true" translate="no">blueport</p>` po `.bp-legal`; CSS: `font: 500 clamp(120px, 22vw, 340px)/.8 var(--sans); letter-spacing: -.06em; color: var(--tusz-2)` (lub `color-mix` `--papier` 6% w `--tusz`), stopka `overflow: hidden`, napis wychodzi ok. 25% wysokości poza dół. Kolumny `.bp-grid` zostają (4 kolumny już istnieją); dodaj nagłówki kolumn w stylu Payload: `bp-mono`, uppercase, `letter-spacing: .14em`, `--faint`.
- [ ] **Step 4:** `npx playwright test e2e/chrome.spec.ts --project=desktop --project=mobile` → PASS.
- [ ] **Step 5:** `git commit -am "feat(footer): grid columns and the oversized wordmark"`

---

### Task 11: Weryfikacja całości i nowe baseline'y

- [ ] **Step 1:** `npm run lint && npm test && npx playwright test --project=desktop --project=mobile` → wszystko PASS.
- [ ] **Step 2:** `npx playwright test e2e/visual.spec.ts --update-snapshots` — przejrzyj zmienione PNG w `e2e/__screenshots__`: zmienić się mają `home.png` (oba projekty) i dół każdej strony (stopka); każda inna różnica = regresja do naprawy, nie do zatwierdzenia.
- [ ] **Step 3:** Ręcznie w przeglądarce (dev server `next-dev`): przewiń stronę główną kółkiem (Lenis) na 1440 i 1024px, otwórz panel „Oferta”, sprawdź z włączonym reduced motion.
- [ ] **Step 4:** `git add e2e/__screenshots__ && git commit -m "test(visual): new baselines for the home rhythm and footer"`
