# Audyt całej strony — plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:dispatching-parallel-agents. Audyt niczego nie zmienia w kodzie: wynikiem jest raport.

**Goal:** Wyłapać wszystkie problemy UX/UI, tekstów, bugi, dostępność, wydajność i podstawy SEO na każdej podstronie.

**Architecture:** Audyt robimy na `feat/home-rytm` (= `origin/main` + 28 niewypchniętych commitów), bo to najnowszy kod, który ma trafić na produkcję. Dev server `home-rytm` (port 3200). Każda grupa stron to osobny audytor (subagent) z własną przeglądarką (skrypt Playwright przez `node`, nie wspólne MCP), plus audytor kodu i audytor treści. Wyniki zbierane w jeden raport.

**Tech Stack:** Next.js 16 App Router, React 19, Tailwind, framer-motion, Lenis, Playwright 1.63 + @axe-core/playwright.

**Spec:** `PRODUCT.md` (persona, pozycjonowanie, ceny, zasady marki, WCAG 2.2 AA).

## Global Constraints

- Ceny i czasy muszą zgadzać się z PRODUCT.md: Strona start od 2 500 zł / od 7 dni rob., Strona Pro od 3 900 zł / 14, Sklep online od 4 900 zł / 21, Projekt dedykowany od 6 500 zł / 30, Reklamy od 900 zł / mies., AI od 2 500 zł / proces.
- Statystyki: 10+ wdrożeń, 1–2 tygodnie do publikacji, odpowiedź w 24 h.
- Nie wolno przedstawiać reklam ani AI jako zrealizowanych projektów.
- Sygnał #FF5A1F nigdy na Kobalcie #2F55D4.
- Jedna ścieżka do kontaktu: „Umów rozmowę” → /kontakt?temat=…
- WCAG 2.2 AA: kontrast, klawiatura, focus, cele dotykowe ≥ 24 px.
- Szerokości testowe: 375, 768, 1280, 1920; tryby: reduced-motion, bez JS.

## Review Focus

- Wejście na /kontakt?temat=<nieznany> lub bez tematu: formularz musi działać i nie pokazywać pustego tematu.
- Wysłanie formularza przy błędzie API (Resend/Supabase niedostępne): użytkownik dostaje czytelny komunikat, wpisane dane nie znikają.
- Telefon 375 px: żadnego poziomego scrolla, przypięte sekcje (pin/scroll-driven) nie zasłaniają treści.
- prefers-reduced-motion i wyłączony JS: cała treść widoczna (sekcje animowane nie zostają na opacity 0).
- Nieistniejący slug (/oferta/xyz, /realizacje/xyz): poprawne 404, nie 500.

---

### Task 1: Stan repozytorium (zrobione)

Wynik w raporcie, sekcja „Commity”.

### Task 2: Audyt statyczny kodu

- [ ] `npx tsc --noEmit`, `npm run lint`, `npm test`, `npm run build` — zapisz błędy i ostrzeżenia.
- [ ] Przegląd `src/` pod bugi: hydracja, nasłuchy bez sprzątania, `useEffect` race, klucze list, obrazy bez wymiarów, linki zewnętrzne bez `rel`.
- [ ] `src/app/api/contact/route.ts`: walidacja, rate limit, honeypot, obsługa błędów.
- [ ] Metadane: title/description/OG/canonical każdej strony, `sitemap.ts`, `robots.ts`, JSON-LD.

### Task 3: Audyt na żywo — grupa A: `/`

- [ ] Skill `ux-audit`: przejście jako użytkownik, każda interakcja, axe (0 Critical/Serious), konsola = 0, LCP/CLS.
- [ ] 4 szerokości, reduced-motion, bez JS, klawiatura (Tab przez całą stronę, widoczny focus).
- [ ] Nawigacja: panel oferty, menu mobilne, ScrollToTop, stopka.

### Task 4: Audyt na żywo — grupa B: `/oferta` + 4 usługi + `/cennik`

- [ ] Jak w Task 3; dodatkowo: zgodność cen z Global Constraints, AddonPicker, PriceTable, linki „Umów rozmowę” z poprawnym `temat`.

### Task 5: Audyt na żywo — grupa C: `/realizacje` + 6 case studies + `/o-nas` + `/proces`

- [ ] Jak w Task 3; dodatkowo: obrazy realizacji (ostrość, proporcje, alt), linki do żywych stron klientów.

### Task 6: Audyt na żywo — grupa D: `/kontakt`, `/faq`, `/polityka-prywatnosci`, `/regulamin`, 404

- [ ] Jak w Task 3; dodatkowo: formularz (puste pola, błędny e-mail, długi tekst, podwójny klik, nieznany `temat`), FAQ akordeon klawiaturą, 404 dla złych slugów.
- [ ] Formularza NIE wysyłamy na prawdziwe API bez mocka (przechwycić `POST /api/contact` w Playwright).

### Task 7: Audyt tekstów

- [ ] Wszystkie stringi (`src/constants`, strony, komponenty): literówki, interpunkcja, spójność „Ty/Państwo”, twarde spacje przed jednoliterowymi spójnikami, zgodność liczb z PRODUCT.md, kalki AI, obietnice bez pokrycia.

### Task 8: Raport

- [ ] Jeden raport: priorytety P0 (bug/blokuje konwersję) / P1 (wyraźny problem UX/a11y/tekst) / P2 (szlif), każdy punkt z podstroną, krokami, plikiem i propozycją poprawki.
