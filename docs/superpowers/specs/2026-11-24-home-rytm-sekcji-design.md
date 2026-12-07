# Rytm sekcji strony głównej i navbar w stylu Payload — design

Data: 2026-11-24 · Status: do akceptacji

## Intencja

Strona główna jest monotonna: prawie każda sekcja ma ten sam układ „tytuł w 1. kolumnie siatki + treść w 3 prawych”, więc całość się zlewa. Wzorem jest payloadcms.com, który na tej samej czterokolumnowej siatce z liniami zmienia kompozycję co sekcję i łączy ruch ze scrollem (przypinanie, przygaszanie, podmiana obrazu). Blueport już mówi tym językiem (ciemne tło, `bp-rails`, wiersze-przyciski, płaski panel „Oferta”) — zmieniamy rytm, nie świat wizualny.

## Cele

- Każda sekcja strony głównej ma inną kompozycję (mapa niżej).
- Hero z dwoma nakładającymi się ekranami dociągniętymi do prawej krawędzi okna.
- Navbar: po otwarciu panelu „Oferta” cała strona pod nim ciemnieje.
- Ruch związany ze scrollem tam, gdzie wskazuje mapa; wszystko z wyłączeniem przy `prefers-reduced-motion`.

## Non-goals

- Podstrony (`/oferta`, `/cennik`, `/proces`…) — bez zmian, poza tym, że dziedziczą nowy navbar i stopkę.
- Mobile menu (pełnoekranowy arkusz < 1024px) — bez zmian.
- Nowe treści/copy — używamy istniejących stałych (`SERVICES`, `WORK_SITES`, `PROCESS_STEPS`, `TESTIMONIALS`, `PACKAGES`); nagłówki sekcji mogą zostać skrócone, ale bez nowych obietnic.
- Rozwijane panele pod innymi pozycjami navbaru — tylko „Oferta”, jak dziś.

## Anti-goals (porażka, nawet jeśli działa)

- Kopia Payload: ich logo, teksty, zrzuty panelu, font Untitled Sans. Bierzemy układy i zachowania, nie wygląd marki.
- Scroll-jacking: strona nie może „zatrzymywać” przewijania ani zmieniać jego prędkości poza tym, co już robi Lenis.
- Animacje, które przy `prefers-reduced-motion` dalej się ruszają, albo treść ukryta do czasu animacji (musi być czytelna bez JS).
- Spadek wyników axe / regresja w istniejących testach dostępności.

## Podejścia

| | Opis | Za | Przeciw |
|---|---|---|---|
| **A. CSS `sticky` + framer-motion (wybrane)** | Przypinanie przez `position: sticky`, postęp scrolla przez `useScroll`/`useTransform` z już zainstalowanego framer-motion (przez `LazyMotionProvider`, komponenty `m.*`) | Zero nowych zależności, działa z Lenis i `usePrefersReducedMotion` | Więcej ręcznego kodu przy złożonych scenach |
| B. GSAP ScrollTrigger | Pinning i scrub z GSAP | Najwygodniejsze „przewijanie w miejscu” | Druga biblioteka animacji (~50 kB), integracja z Lenis |
| C. Prototyp w `design/site`, potem port | Statyczny HTML najpierw | Szybka iteracja wyglądu | Podwójna praca |

Wybrane A: wszystkie efekty z mapy da się zrobić obecnymi narzędziami; GSAP opłaca się dopiero przy długich scenach scrub, których tu nie ma.

## Mapa sekcji (kolejność na stronie — jak dziś, bez domen)

Siatka: `bp-shell` + 4 kolumny `bp-rails` zostają bez zmian. „Kol.” = kolumna siatki.

1. **Hero** (`HeroHome`) — tekst i dwa wiersze-przyciski jak dziś w kol. 1–2. Z prawej dwa ekrany nachodzące na siebie, **oba wychodzą poza `bp-shell` do prawej krawędzi okna** (lewa krawędź w siatce, prawa ucięta przez viewport, bez zaokrąglenia po prawej):
   - **tylny**: edytor kodu zbudowany w HTML/CSS (pasek z nazwą pliku, numery linii, podświetlenie składni, kolory z tokenów) — statyczny, wyżej i dalej w prawo;
   - **przedni**: obecny `HeroBuildFrame` z animacją budowania, niżej i bardziej w lewo, z cieniem.
   - < 1024px: ekrany pod tekstem, tylny może zostać schowany.
2. **Domeny** (`LiveDomains`, `DomainMarquee`) — **usunięte** ze strony głównej.
3. **Realizacje** (`WorkWall`) — wyśrodkowany nagłówek nad szerokim kolażem miniatur realizacji (`WORK_SITES[].image`) na całą szerokość siatki, kafle w kilku wysokościach. Przy scrollu kolumny kafli przesuwają się z różną prędkością (delikatny parallax, max ok. 40–60 px). Każdy kafel to link (nazwa + domena przy hoverze), pod kolażem wiersz „Wszystkie realizacje”. Obecny przełącznik okna przeglądarki znika.
4. **Plan** (`PlanSection`) — z lewej (kol. 1) nagłówek i akordeon z trzema punktami z `FIXES` (jeden otwarty, pionowa kreska akcentu przy otwartym, jak w Payload); z prawej (kol. 2–4) przypięta wizualizacja planu (`PlanArt`), której stan zmienia się zależnie od otwartego punktu. Akordeon steruje się kliknięciem (nie scrollem), domyślnie otwarty pierwszy.
5. **Oferta** (`HomeOffer`) — z lewej (kol. 1–2) nazwy czterech usług dużą czcionką, jedna pod drugą; z prawej (kol. 3–4) przypięty (`sticky`) panel z ilustracją usługi. W miarę przewijania aktywna usługa jest jasna, reszta przygaszona, a ilustracja się podmienia (crossfade). Aktywna pozycja pokazuje strzałkę i link do `/oferta/<slug>`; hover/focus na pozycji też ją aktywuje.
6. **Cennik** (`HomePricing`) — nagłówek wyśrodkowany nad kartami; karty pakietów na pełną szerokość siatki zamiast w 3 prawych kolumnach. Wyróżniony pakiet ma ramkę akcentu jak dziś.
7. **Proces** (`ProcessSection`) — nagłówek, pod nim pozioma oś: kroki z `PROCESS_STEPS` obok siebie w kolumnach, nad nimi linia, która „rysuje się” od lewej w miarę scrollowania (`scaleX` od postępu sekcji). < 1024px: oś pionowa.
8. **Opinie** (`QuotesSection`) — zdanie na całą szerokość, pod nim karuzela kart opinii w komórkach siatki (dwie widoczne, trzecia wystaje za krawędź), strzałki pod spodem; przewijanie też gestem/scroll-snap. Fakty (`TALLY`) zostają pod karuzelą.
9. **FAQ** (`FaqTeaser`) — bez zmian.
10. **CTA** (`CtaBand`) — **bez zmian**.
11. **Stopka** (`Footer`, wspólna dla całego serwisu) — kolumny linków wyrównane do 4 kolumn siatki, pod nimi ogromny napis „blueport” na całą szerokość, ucięty przez dolną krawędź strony, w kolorze tylko trochę jaśniejszym od tła.

## Navbar

- Pasek zostaje nieprzezroczysty i `sticky`, jak dziś; linki i CTA bez zmian.
- Pod aktywną/otwartą pozycją cienka linia na dole paska (jak w Payload).
- Gdy panel „Oferta” jest otwarty: pod panelem warstwa na całą stronę, `rgba(0,0,0,~.6)` + lekkie `backdrop-filter: blur`, wejście/wyjście fade ~200 ms. Kliknięcie w warstwę, zjechanie kursorem z paska/panelu i `Esc` zamykają panel. Warstwa jest `aria-hidden`, nie łapie fokusa.
- Panel „Oferta” w układzie Payload: kol. 1 — krótkie hasło + „Umów rozmowę”; kol. 2 — Usługi; kol. 3 — Ceny; kol. 4 — kafel z zachętą do realizacji („Wszystkie realizacje”).

## Ruch i hovery

- Wszystkie efekty scrollowe przez `useScroll` + `useTransform` (framer-motion, `m.*` w `LazyMotionProvider`); bez nasłuchiwania `scroll` ręcznie.
- `prefers-reduced-motion` (`usePrefersReducedMotion`): parallax wyłączony, linia procesu od razu narysowana, podmiana ilustracji bez animacji, przyciemnienie bez fade.
- Hovery w stylu Payload: linki z podkreśleniem rosnącym od lewej (już jest w `.bp-mega-col`), strzałka ↗ przesuwa się o kilka px, kafle realizacji lekko się rozjaśniają. Easing z `--ease` / `ease` w stałych.

## Ograniczenia

- Next 16 / React 19, framer-motion 12, Lenis — bez nowych zależności.
- Testy e2e (`e2e/home.spec.ts`, `chrome.spec.ts`, `hero.spec.ts`, zrzuty w `e2e/__screenshots__`) — aktualizujemy pod nowe układy; test domen usuwamy razem z sekcją; zostaje test kolejności sekcji i axe dla całej strony.
- `.superpowers/` dopisać do `.gitignore`.

## Decyzje doprecyzowane po przeglądzie (moje, do sprawdzenia)

- **Kolejność**: jak dziś — Hero, Realizacje, Plan, Oferta, Cennik, Proces, Opinie, FAQ, CTA. Zmienia się tylko usunięcie domen; test kolejności w `e2e/home.spec.ts` aktualizujemy o to jedno.
- **Plan — stany wizualizacji**: jeden i ten sam rysunek `PlanArt` (szkic strony z trasą do formularza), a otwarty punkt podświetla jego fragment: Google → nagłówek i struktura treści, szybkość → wskaźnik/pasek ładowania, kontakt → trasa do formularza (obecna animacja rysowania). Nie trzy osobne rysunki. Akapit wstępu zostaje nad akordeonem; tytuł punktu to `was` (przekreślone), treść po otwarciu to `now`.
- **Cennik na siatce**: 4 komórki na 4 kolumnach — 3 pakiety z `HOME_TIERS` + 4. komórka „Projekt dedykowany” (dziś osobny wiersz). Nagłówek wyśrodkowany nad nimi.
- **Proces na siatce**: 5 kroków w równych piątkach szerokości `bp-shell` (świadomie poza rytmem 4 kolumn — oś czyta się jako jedna całość); linia nad nimi na całą szerokość.
- **Oferta — treść**: zostaje nagłówek h2, link „Cała oferta” (pod listą) i zdanie `service.problem` — widoczne pod aktywną usługą. Linki do 4 podstron + hub zostają, więc test oferty się nie zmienia.
- **Opinie — zdanie na całą szerokość**: obecny nagłówek „Opinie klientów” + podtytuł, rozciągnięte na szerokość; bez nowego copy.
- **Stopka — napis**: słowo „blueport” fontem serwisu (nie znak `BrandLogo`). Kolumny stopki układamy na `bp-grid` (4 kolumny), który istnieje na każdej stronie, niezależnie od `bp-rails`.
- **Panel „Oferta”**: kol. 1 — obecny tekst karty („Nie wiesz, od czego zacząć?…”) + „Umów rozmowę”; kol. 4 — miniatura najnowszej realizacji (`WORK_SITES[0].image`) z linkiem „Wszystkie realizacje”.
- **Testy wizualne** (`e2e/visual.spec.ts`): zrzuty strony głównej i stopki na podstronach przegenerowujemy po zmianie.
- **Domeny**: `LiveDomains` i `DomainMarquee` są używane tylko na stronie głównej — pliki usuwamy; sprawdzić odwołanie w `src/constants/seoCopy.test.ts`.

## Zostawione builderowi

- Treść i wygląd edytora kodu w hero (byle krótki, czytelny fragment pasujący do WordPressa/Next.js, bez zmyślonych nazw klientów).
- Ilustracje usług w sekcji Oferta: z istniejących elementów (`PixelIcon`, deco, `OfferAiDiagram`, miniatury realizacji) — bez nowych zdjęć.
- Dokładne wartości parallaxu, czasów i progów; podział komponentów i nazwy klas (prefiks `bp-`).
