# 🦆 Kebab za burtą! — Multiplayer (2–4 graczy)

Zwariowana gra multiplayer dla znajomych łącząca gotowanie kebabów na czas, prowadzenie pływającego food trucka między 6 portami, dowozy, ratowanie rozbitków, przekręty z paragonami i taranowanie rywali!

## 🌐 Graj od razu online w przeglądarce (GitHub Pages P2P)

👉 **Link do gry:** https://olekmichalek.github.io/kebab-za-burta/

1. **Gospodarz** otwiera link, wpisuje nick, wybiera kaczkę i klika **Załóż pokój online**.
2. W lobby klika **Kopiuj link zaproszenia** (lub podaje 6-znakowy kod pokoju) i wysyła znajomym.
3. **Znajomi** otwierają link w przeglądarce (PC / telefon) i klikają **Dołącz do pokoju** — łączą się bezpośrednio P2P przez WebRTC, bez pobierania plików i bez VPN!

*(Zostaw kartę gospodarza otwartą na czas gry — to ona prowadzi pokój.)*

---

## 🎮 Tryby multiplayer (2–4 graczy)

- **Wspólny rejs (Kooperacja • 2–4 graczy):** 3 zmiany (dzień → zachód słońca → nocny kurs), 6 portów z premiami, wspólna kasa, głosowanie na ulepszenia (Magnes, Pancerz, Wrotki), kraken, mewy, przechyły pokładu, rozbitkowie i przekręty z paragonów.
- **Wyścig dostaw (Drużyny • 2–4 graczy):** Dwa food trucki (1v1, 2v1 z automatycznym bonusem dla samotnej kaczki, albo 2v2) walczące o większy utarg, taranujące się na turbo i oblewające kuchnię rywali sosem z klaksonu.
- *(Tryby poboczne — gra solo i Bitwa na sos — są tymczasowo odłożone.)*

### ✨ Najważniejsze mechaniki
- **Podział zamówień i strzałka:** kliknij kartę u góry, żeby oznaczyć dla ekipy, kto ją robi — animowana strzałka poprowadzi Cię do kolejnego składnika.
- **3 tempa gry:** `Na luzie`, `Klasyczny` i `Chaotyczny`.
- **Rzut za 3!:** rzucenie gotowego kebaba prawym przyciskiem prosto w `WYDAJ` obsługuje zamówienie w locie z premią **+5 zł**.
- **Rozbitek na mapie:** ratuj rozbitków na archipelagu (widać ich też na minimapie!) za **+45 zł i +15% kadłuba**.
- **Powroty po rozłączeniu:** odświeżenie karty (`F5`) lub chwilowy spadek sieci trzyma fotel i statystyki przez 25 sekund.

---

## ⌨️ Sterowanie na PC

| Klawisz | Akcja |
|---|---|
| `WASD` / strzałki | Ruch po pokładzie lub prowadzenie pojazdu |
| `E` / lewy przycisk myszy | Użyj podświetlonego blatu / wydaj danie |
| Klik w kartę u góry | Oznacz zamówienie („Biorę to!”) |
| Prawy przycisk myszy | Rzuć w stronę kursora (w tym „Rzut za 3!” do `WYDAJ`) |
| `Spacja` | Podaj z asystą / pchnij (za sterem: **TURBO**) |
| `Shift` | Szarża / odepchnięcie |
| `R` | Przejmij lub oddaj ster |
| `F` | Za sterem: **KLAKSON** (łapie skrzynie/rozbitków i oblewa rywali sosem) |
| `Tab` | Przytrzymaj, żeby podejrzeć mapę archipelagu |
| `1–4` | Szybkie okrzyki załogi |
| `Esc` / `F11` | Menu (pauza gospodarza) / pełny ekran |

---

## 💻 Wersja lokalna PC (Windows EXE • LAN / VPN)

W folderze [`Zrodla/`](Zrodla/) znajduje się pełny kod źródłowy natywnej wersji Windows (`KebabZaBurta.exe` z lokalnym serwerem HTTP + WebSocket na `.NET Framework 4.x`).

Aby zbudować i przetestować lokalną wersję PC na Windows (PowerShell):

```powershell
cd Zrodla
.\build.ps1
.\Tests.ps1
```
