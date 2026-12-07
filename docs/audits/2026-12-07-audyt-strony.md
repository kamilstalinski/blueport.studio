# Audyt strony blueport.studio — 7 grudnia 2026

Audytowana wersja: `feat/home-rytm` @ `148cdfb` (= `origin/main` + 28 niewypchniętych commitów), build produkcyjny (`next build && next start`).
Persona: właściciel małej firmy, nietechniczny, porównuje 2–3 studia na telefonie, decyduje po cenie, terminie i realizacjach (PRODUCT.md).
Metoda: skill `ux-audit` (wybrany przez find-skills: `jezweb/claude-skills@ux-audit`, 3.5K instalacji, był już zainstalowany), crawl Playwright 26 adresów × 375/768/1280/1920 + reduced-motion + bez JS, axe-core WCAG 2.2 AA, klatki przewijania w prawdziwym oknie, testy interakcji (nawigacja, menu mobilne, formularz z przechwyconym API, FAQ, kalkulator), przegląd kodu i wszystkich tekstów.

```
VERDICT: Fail  (P0 > 0)
Trasy: 26/26 (20 stron + ?temat=xyz + 3 adresy 404 + 2 warianty)
Konsola: 0 błędów na istniejących stronach (ostrzeżenia WebGL „GPU stall” = szum headless Chromium, pominięte)
Sieć: 0× 5xx, 404 tylko tam, gdzie powinno
axe: 0 Critical, 1 Serious (target-size, /oferta/sklepy-internetowe)
Wydajność (lokalnie, bez throttlingu, orientacyjnie): LCP 80–124 ms, CLS 0, ~690 KB / ~220 KB JS na /
tsc ✓  lint ✓ (1 warning)  vitest 134/134 ✓  build ✓
Ustalenia: P0 7 · P1 24 · P2 ~45
```

## Status napraw (7.12.2026, ta sama gałąź)

Naprawione i sprawdzone w przeglądarce (build produkcyjny, ponowny crawl 26 adresów: axe 0, OG na każdej stronie, treść widoczna bez JS):
P0-1 (kolaż), P0-2 (strona bez JS), P0-3 (błąd Resend), P0-4 (Origin, Content-Type, limit 5/10 min na IP, honeypot, limit rozmiaru, potwierdzenie bez treści wiadomości), RODO pod formularzem (część P0-5), P1-1 (404), P1-2 (OG/Twitter), P1-3 (kotwice), P1-4 (Escape + zamknięty panel `inert`), P1-5 (menu mobilne: `inert` + blokada scrolla), P1-6 (Lenis vs reduced motion), P1-24 (walidacja serwerowa, `maxLength`, `role="alert"` z linkami, potwierdzenie best-effort, mail w l.mn.), P2: rok w stopce, data w przykładowej umowie, ScrollToTop, kontrast placeholdera, robots, tytuł 404 realizacji + `dynamicParams`, proces bez JS, nieużywany import.

Czeka na decyzję właściciela: treść polityki (Supabase/GA/telefon/panel zgód), P0-6 i P0-7 (terminy i kalkulator), „wsparcie” vs gwarancja, netto, wyniki w case studies, regulamin dla konsumentów, przepisanie tekstów (sekcja P1/P2 Teksty).

Do zrobienia poza kodem: proxy (nginx) musi przekazywać `X-Forwarded-For`, inaczej limit wiadomości na IP jest wyłączony; baseline'y testów wizualnych (/, /kontakt) trzeba odświeżyć `npm run test:visual:update` (wymaga Dockera).

---

## 0. Commity i gałęzie

| Co | Stan | Co zrobić |
|---|---|---|
| `feat/home-rytm` | **28 commitów tylko lokalnie** (worktree `.worktrees/home-rytm`), nigdy nie wypchnięte | wypchnąć i otworzyć PR — to cały nowy home; dziś istnieje tylko na tym dysku |
| `main`, `prod` lokalnie | 3 commity za `origin/main` (PR #16 już zmergowany) | `git pull` na obu |
| `chore/cleanup` | 4 commity, PR #15 otwarty od 23.11, 3 commity za main | zrebase'ować i zmergować albo zamknąć; jego worktree w `/private/tmp/...` jest „prunable” |
| `feat/oferta` | 1 commit „ahead”, ale treść już jest w main (`git cherry` = `-`) | można usunąć |
| `fix/visual-flake` | upstream usunięty | usunąć lokalnie |
| `chore/hetzner-deploy`, `feat/brand-redesign`, `feat/new-work-hero-wires`, `fix/font-name-tests`, `fix/restore-pm2-deploy`, `fix/deploy-fail-fast` | w pełni zmergowane | usunąć |
| Główny checkout | niezacommitowane: `.claude/launch.json`, `.gitignore`, `design/social/*` (+2 PNG); nieśledzone: `pnpm-lock.yaml`, `.playwright-mcp/`, spec+plan home-rytm | `pnpm-lock.yaml` obok `package-lock.json` wywołuje ostrzeżenie Next o „workspace root” przy każdym buildzie — usunąć jeden lockfile; spec/plan home-rytm dołączyć do PR home-rytm |

---

## P0 — bugi, które psują stronę albo gubią zapytania

**P0-1. Kolaż „Ostatnie realizacje” prześwituje pod resztą strony głównej** (desktop i telefon, potwierdzone na klatkach).
`.bp-works` jest `position: sticky` względem całego `.bp-home`, więc zostaje przyklejona do samego końca strony. Plan i Oferta mają czarne tło i ją zakrywają, ale Cennik, Proces, Opinie, FAQ i CTA są przezroczyste: tekst leży na zrzutach stron klientów (opacity .3).
Plik: [bp.css:939](src/styles/bp.css:939). Poprawka: owinąć `<WorkWall/><PlanSection/>` w `src/app/page.tsx` we wspólny `<div className="bp-ride">` i zmienić selektor na `.bp-ride > .bp-works`; wtedy sticky kończy się razem z Planem.

**P0-2. Bez JavaScriptu (albo gdy bundle się nie załaduje) każda strona jest pusta** — widać tylko nawigację i stopkę.
[template.tsx:20-22](src/app/template.tsx:20) renderuje `style={{ opacity: 0 }}` w HTML z serwera; `<noscript>` w layoucie tego nie obejmuje. Opóźnia też pierwsze wyświetlenie treści na każdej stronie o hydrację + 350 ms.
Poprawka: usunąć inline `opacity: 0` i fade z framer-motion; jeśli fade ma zostać — CSS `@keyframes` bez JS.

**P0-3. Nieudana wysyłka maila pokazuje „Zapytanie wysłane”.**
Resend v6 `emails.send()` nie rzuca wyjątku przy błędzie, tylko zwraca `{ error }`, a [route.ts:90-105](src/app/api/contact/route.ts:90) tego nie sprawdza. Niezweryfikowana domena / limit / zły `from` = klient widzi sukces, a Wy nie dostajecie maila. (W testach wisi na to `it.todo`.)
Poprawka: `const { error } = await resend().emails.send(...); if (error) throw new Error(error.message);` w obu helperach.

**P0-4. Endpoint kontaktowy można wykorzystać do wysyłania spamu z Waszej domeny.**
Brak honeypota, limitu, sprawdzenia `Origin` i `Content-Type`. Każdy może wysłać na dowolny adres maila „Blueport Studio” z własną treścią (`clientEmailHtml` powtarza imię i wiadomość). Skutek: zawieszenie domeny w Resend i koniec wszystkich maili.
Poprawka: ukryte pole-pułapka, limit na IP, `Origin` = blueport.studio, `Content-Type: application/json`, nie powtarzać treści wiadomości w potwierdzeniu.

**P0-5. Polityka prywatności opisuje coś, czego nie ma.**
Wymienia Supabase, Google Analytics (z retencją 26 mies.), pole telefonu w formularzu i „panel zgód dostępny na stronie” — nic z tego nie istnieje ([polityka-prywatnosci/page.tsx:37,71,74,104,141,149](src/app/polityka-prywatnosci/page.tsx:37)). Pod formularzem brak informacji RODO i linku do polityki (sprawdzone w przeglądarce: 0 linków na /kontakt).
Poprawka: usunąć nieistniejące narzędzia, dopisać „treść wiadomości i temat”, „podanie danych dobrowolne, bez nich nie odpowiemy”, „brak profilowania”; pod przyciskiem: „Wysyłając formularz, przekazujesz nam imię, e-mail i treść wiadomości, żebyśmy mogli odpowiedzieć. Szczegóły w polityce prywatności.”

**P0-6. Kalkulator na /cennik podaje terminy sprzeczne z pakietami** (sprawdzone kliknięciami).
Sklep + Ekspresowo → „7 dni roboczych” (standard to 21), Dedykowany + Ekspresowo → 7 (standard 30); „Elastycznie: 4+ tygodnie” jest krótsze niż standard Dedykowanego. Start + Elastycznie pokazuje linię „−5%”, a suma zostaje 2 500 zł (clamp do ceny minimalnej).
Pliki: [pricing.ts:260-274](src/constants/pricing.ts:260), [pricing.ts:398](src/constants/pricing.ts:398). Poprawka: liczyć dni ekspres/elastycznie z `deliveryDays` pakietu (np. ×0,7 / ×1,5); dla Startu ukryć „Elastycznie” albo clampować bazę, nie sumę.

**P0-7. Notka w tabeli cen zmienia znaczenie terminów.**
[PriceTable.tsx:44](src/components/pages/PriceTable.tsx:44): „Liczony od akceptacji projektu wizualnego” — czyli sklep to 21 dni *po* akceptacji projektu. Hero, FAQ i statystyki mówią „1–2 tygodnie od akceptacji projektu do publikacji”. Trzeba ustalić jeden punkt startu (prawdopodobnie podpisanie umowy) i poprawić notkę.

---

## P1 — wyraźne problemy UX / dostępności / SEO / tekstów

### Cała strona
1. **Brak polskiej strony 404** — `/nie-ma-takiej`, `/oferta/xyz`, `/realizacje/xyz` pokazują angielskie „This page could not be found.” bez żadnego wyjścia; 404 dziedziczy też tytuł i canonical strony głównej. Dodać `src/app/not-found.tsx` (h1 „Nie ma takiej strony”, przyciski „Strona główna” i „Umów rozmowę”) i `error.tsx`.
2. **Udostępnione linki nie mają obrazka** — `og:image` brak na /oferta, 4 stronach usług, /cennik, /realizacje, /proces, /o-nas, /faq, /kontakt (potwierdzone w HTML). Zagnieżdżony `openGraph` w stronie zastępuje ten z layoutu. Poprawka: wspólny obiekt OG w [layout.tsx:69-91](src/app/layout.tsx:69) rozsmarowywany w każdej stronie; to samo dla `twitter`.
3. **Linki z menu do kotwic lądują na górze strony** — klik „/cennik#price-table-title” w panelu Oferta: `scrollY = 0`, cel 1650 px niżej (sprawdzone). Winny `window.scrollTo(0)` w [template.tsx:15-17](src/app/template.tsx:15). Usunąć efekt (Next sam przewija na górę).
4. **Escape w panelu Oferta gubi fokus** — po Esc fokus spada na `<body>` (sprawdzone). Do tego samo najechanie Tabem na „Oferta” otwiera panel i dokłada ~10 przystanków przed „Realizacje”; brak `aria-expanded`. [Navbar.tsx:49-58,86](src/components/layout/Navbar.tsx:49).
5. **Menu mobilne nie blokuje strony pod spodem** — przy otwartym menu tło przewija się (0 → 502 px), a Tab po 12 krokach jest w treści strony pod menu (sprawdzone). Dodać `inert` na `<main>`/stopce i zatrzymać Lenis przy otwartym menu. [Navbar.tsx:160-167](src/components/layout/Navbar.tsx:160).
6. **Lenis ignoruje „ogranicz ruch”** — płynne przewijanie zawsze włączone. [SmoothScroll.tsx:9-18](src/components/providers/SmoothScroll.tsx:9): przy `usePrefersReducedMotion()` nie owijać w `ReactLenis`.
7. **Ceny bez „netto”** — tylko /cennik mówi, że to netto; strona główna, menu, /oferta i huby usług nie. Persona porównuje kwoty brutto.
8. **Tytuł strony głównej** „Strony internetowe Szczecin dla firm” — niegramatyczny keyword stuffing (też OG/Twitter i /o-nas „Studio webowe Szczecin”). → „Strony internetowe dla firm ze Szczecina”.

### / (strona główna)
9. „Większość stron… a przez trzy lata nie przynosi zapytań” ([PlanSection.tsx:12](src/components/sections/home/PlanSection.tsx:12)) — statystyka bez pokrycia, łamie zasadę z PRODUCT.md. → „Wiele stron małych firm powstaje bez planu: dobrze wyglądają na prezentacji, ale nie przynoszą zapytań.”
10. Cennik na home: „Trzy pakiety.” przy czterech kafelkach; „Next.js / React, dla integracji API i skalowania.” to żargon dla nietechnicznego klienta ([HomePricing.tsx:19,65](src/components/sections/home/HomePricing.tsx:19)).

### /oferta i usługi
11. **axe Serious: target-size** na /oferta/sklepy-internetowe — link `.bp-row-act[href$="wdrozenia-ai"]` za mały / za blisko sąsiada.
12. „Sklep publikujemy od 21 dni roboczych.” ([services.ts:123](src/constants/services.ts:123)) czyta się jak „publikujemy od 21 dni”. → „Publikacja sklepu trwa od 21 dni roboczych.”
13. AI: „Szkolenie i poprawki, zanim przejdziemy do kolejnego procesu” podane jako pewnik, a w kodzie oznaczone `// FAKT:` (niepotwierdzone) ([services.ts:203-207](src/constants/services.ts:203)).
14. Angielski `aria-label` w kartach realizacji: `${domain}: case study ${name}` ([ServiceProof.tsx:23](src/components/pages/service/ServiceProof.tsx:23)) → `Realizacja ${name} (${domain})`.

### /cennik
15. **Pierwszy ekran bez ani jednej ceny i z dwoma nagłówkami jeden pod drugim** — „Ceny, które widzisz przed podpisaniem umowy.” + „Trzy pakiety. Cena znana przed startem.”, oba z „Poniżej ceny bazowe…”. Usunąć drugi nagłówek, ceny podciągnąć wyżej. (Linie siatki kończą się tu też na różnych wysokościach.)
16. Wybrany pakiet, dodatki i termin giną po kliknięciu „Umów rozmowę” — przekazywany jest tylko `?temat=strona` ([AddonPicker.tsx:41](src/components/pages/AddonPicker.tsx:41)). Dodać `&pakiet=&dodatki=&termin=` i wstępnie wypełnić wiadomość.
17. Zaokrąglanie do 100 zł sprawia, że pozycje się nie sumują (Sklep 4 900 × 1,3 = 6 370 → „od 6 400 zł”) ([pricing.ts:397](src/constants/pricing.ts:397)).
18. Żargon w dodatkach: AJAX, CRM, „Integracje API / webhooks”, ERP, „Headless CMS”, CI/CD ([pricing.ts:151-244](src/constants/pricing.ts:151)) — gotowe zamienniki w sekcji Teksty niżej. „Szybsze działanie strony” sprzedawane jako dodatek, a [PlanFixes.tsx:15](src/components/sections/home/PlanFixes.tsx:15) obiecuje optymalizację szybkości każdemu.

### /realizacje
19. „Najedź kursorem…” ([realizacje/page.tsx:23](src/app/realizacje/page.tsx:23)) — nie działa na telefonie, gdzie jest większość klientów.
20. Wyniki bez pokrycia w case studies: dowytrenowania „więcej wejść z Google, rosnąca lista subskrybentów” ([caseStudies.ts:68](src/constants/caseStudies.ts:68)), dobreprecle „więcej obserwujących” (:156), afterthesin „przed debiutem za granicą” (:112). Potwierdzić z klientami albo usunąć.
21. Polaqua i Unique Ideas nie są w PRODUCT.md „Evidence on Hand” (strona mówi „Osiem stron”). Zaktualizować PRODUCT.md albo potwierdzić; „Strona przejdzie na domenę polaquagroup.com” się zestarzeje.

### /proces
22. „Dzień 2–10: Projekt i wdrożenie” ([process.ts:6,26](src/constants/process.ts:6)) — wychodzi publikacja ok. 11. dnia, sprzeczne z Pro (14), Sklepem (21), Dedykowanym (30). „Od 7 dni dla prostej strony do 21 dla sklepu” ([ProcessDetail.tsx:99](src/components/pages/ProcessDetail.tsx:99)) sugeruje, że 21 to maksimum.
23. „Wsparcie” nigdzie nie zdefiniowane, a regulamin §8 daje każdemu 30 dni gwarancji, podczas gdy Start ma „14 dni wsparcia”. Zdefiniować raz: wsparcie (pytania, drobne zmiany) vs. poprawki błędów (30 dni w każdym pakiecie).

### /kontakt
24. Formularz: komunikat błędu jako `role="status"` (grzeczny) zamiast `alert`, bez kropki, bez telefonu i bez klikalnego maila ([useContactForm.ts:40](src/hooks/useContactForm.ts:40), [ContactForm.tsx:178](src/components/contact/ContactForm.tsx:178)); serwer sprawdza tylko „czy pole niepuste” (brak typów, trim, min/max — przyjął 6 072 znaki, brak `maxLength` w polach) ([route.ts:36-44](src/app/api/contact/route.ts:36)); błąd samego maila-potwierdzenia daje 500 i zachęca do ponownego wysłania (duplikaty) ([route.ts:57-71](src/app/api/contact/route.ts:57)); mail do klienta w 1. osobie l.poj. („Otrzymałem…, Odezwę się…”), choć strona mówi „Kamil albo Rafał”.
   Działa dobrze: dane zostają po błędzie, polskie znaki i apostrof OK, podwójny klik = 1 żądanie, HTML w treści escapowany, `?temat=sklep` preselekcja działa.

### /regulamin
- §3 wymienia „Next.js Commerce” (nieoferowane), pomija reklamy i AI. Brak sekcji dla konsumentów (14 dni na odstąpienie, przedsiębiorca na prawach konsumenta); klauzula sądu właściwego nieważna wobec konsumentów.

---

## P2 — szlif (skrót; pełne zamienniki tekstów w raportach cząstkowych niżej)

**Kod / UI**
- `© {new Date().getFullYear()}` w komponencie klienckim prerenderowanym w buildzie — od 1.01.2027 „© 2026” i ostrzeżenie hydracji ([Footer.tsx:57](src/components/layout/Footer.tsx:57)).
- Przykładowa umowa z datą „Publikacja 9 grudnia 2026” — za 2 dni będzie w przeszłości ([ProcessDetail.tsx:33](src/components/pages/ProcessDetail.tsx:33)).
- ScrollToTop ukryty tylko `opacity-0` — dostaje fokus, gdy niewidoczny ([ScrollToTop.tsx:34-39](src/components/ui/ScrollToTop.tsx:34)).
- Placeholder `#6B7688` na `#0E141F` ≈ 4,0:1 < 4,5:1 ([bp.css:854](src/styles/bp.css:854)) → `#7D889A`.
- Nieznany `?temat=xyz` cicho wybiera „Strona firmowa”; bez tematu też „Strona firmowa” — lepiej „Jeszcze nie wiem” (sprawdzone).
- `sizes="(max-width:1023px) 50vw"` dla kafla, który poniżej 1024 px ma pełną szerokość → rozmyty obraz ([WorkWall.tsx:28](src/components/sections/home/WorkWall.tsx:28)).
- `PageSilk` szuka `#hero`, a `OfferHero` nie ma `id="hero"` — rozmycie tła przy scrollu nie działa na /oferta.
- CTA w hero usługi prowadzi na /kontakt, choć formularz z tą usługą jest na dole tej samej strony.
- JSON-LD: `priceRange` i `serviceType` pomijają reklamy i AI ([jsonLd.ts:27-34](src/lib/jsonLd.ts:27)); obraz CreativeWork jako ścieżka względna ([realizacje/[slug]/page.tsx:87](src/app/realizacje/[slug]/page.tsx:87)); brak `dynamicParams = false` dla realizacji.
- `robots.ts` blokuje /polityka-prywatnosci i /regulamin, które mają `noindex` — Google nie zobaczy noindexu; `sitemap` z `lastModified: new Date()` przy każdym buildzie.
- Martwy kod: `HeroCursorField`, `Tally`, `TierCard`, `ButtonLink`, `PixelField`, `HeroCranes`, `HeroSkyline`, cały `components/deco/*`, `PACKAGES.name/description/coZawiera`; nieużywany import `Arrow` w [cennik/page.tsx:9](src/app/cennik/page.tsx:9) (jedyny warning lint). Częściowo załatwia to otwarty PR #15.
- Brak linków do żywych stron klientów w case studies — łatwy dowód, którego teraz nie ma.

**Teksty (najważniejsze)**
- Sierotki: jednoliterowe spójniki na końcu linii, np. h1 „Reklamy na Facebooku, Instagramie i **w** / Google…” (widoczne na 1280 px). `&nbsp;` jest tylko ręcznie w dwóch heroach; potrzebny jeden helper na stałe teksty.
- „zł” po zwykłej spacji (może spaść do nowej linii) w `priceLabel`, ServiceTerms, AddonPicker, HomePricing, PriceTable → ` zł`.
- Czas odpowiedzi w 4 wersjach („w 24 godziny”, „w ciągu 24 godzin”, „do 24 godzin”, „24 h”) → „w ciągu 24 godzin w dni robocze”.
- „sam edytujesz / sam dodam” → „samodzielnie”; „Czy pomagasz po publikacji?” w FAQ → „pomagacie”.
- „Umów konsultację” / „konsultacja bezpłatna” obok jedynego CTA „Umów rozmowę”.
- Nazwy: „Strona www” / „Strona internetowa” / „Strona firmowa”; „Strona start” vs „Strona Pro”; „Vilmart Water Service(s)”; „After The Sin” / „After the Sin”; „Wordpress” ×4.
- Angielski i żargon: „Case study”, „B2B”, „entertainment”, „streetwear e-commerce”, „social mediów”, „CRM”, „sieć PFN” (bez rozwinięcia).
- Nav „Pytania o cenę i umowę” → /faq, gdzie nie ma pytań o cenę; kolumna stopki „Oferta” zawiera link „Oferta”.
- Komunikaty walidacji: brak przecinka („żebyśmy wiedzieli jak się zwracać”), „Ten adres e-mail wygląda na niepełny” także przy pustym polu.
- Kropki na końcu nagłówków niekonsekwentne.

---

## Co działa dobrze (sprawdzone)
- Wszystkie 20 stron: 200, jeden h1, brak przeskoków nagłówków, `lang="pl"`, tytuły i opisy 140–160 znaków, canonicale poprawne.
- Brak poziomego scrolla na 375/768/1280/1920, brak zepsutych obrazów, wszystkie `img` mają `alt`.
- Wszystkie linki wewnętrzne prowadzą do istniejących tras; `/oferta/[usluga]` zwraca 404 dla złego sluga.
- Fokus widoczny (outline 2 px), skip link „Przejdź do treści”, FAQ na `<details>` działa z klawiatury.
- Treść widoczna przy `prefers-reduced-motion` (poza Lenis), CLS 0.
- Ceny w `services.ts` i `pricing.ts` zgodne z PRODUCT.md.

## Czego nie sprawdziłem
- Prawdziwej wysyłki maila (API było przechwycone celowo) i produkcyjnego serwera (audyt na lokalnym buildzie z home-rytm, nie na blueport.studio).
- Wydajności przy throttlingu 3G / na słabym telefonie — liczby LCP są lokalne i zaniżone.
- Faktów o klientach (Polaqua, Unique Ideas, wyniki w case studies), statusu VAT („netto”) i realnego hostingu wpisanego w politykę — to wymaga właściciela.
- Self-critique robiłem w tej sesji, bez osobnego agenta; duplikaty z trzech źródeł (kod, teksty, przeglądarka) scalone ręcznie.

## Kolejność napraw (propozycja)
1. **Od ręki (1 dzień):** P0-1 (wrapper sticky), P0-2 (template), P0-3 (`error` z Resend), P1-3 (kotwice), 404, OG, `role="alert"`, rok w stopce, data w przykładowej umowie, nbsp/„zł”.
2. **Z właścicielem (decyzje):** P0-5 polityka + RODO pod formularzem, P0-6/P0-7 punkt startu terminów i logika kalkulatora, „wsparcie” vs gwarancja, wyniki w case studies, „netto”, regulamin dla konsumentów.
3. **Struktura (kilka dni):** zabezpieczenie API (P0-4), walidacja serwerowa, menu mobilne (inert + Lenis), Escape w panelu, Lenis vs reduced-motion, przekazanie konfiguracji z kalkulatora do formularza, przepisanie żargonu w dodatkach.
