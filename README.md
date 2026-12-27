# Łotr z Lochu — Zalana krypta

**[Zagraj w przeglądarce](https://lotr-z-lochu.vercel.app/)**

Na stronie Pawluk Studio opisałem, [jak przeniosłem jednoosobową karciankę ze stołu do przeglądarki](https://www.pawlukstudio.pl/realizacje/lotr-z-lochu/).

Wybierz **Wyprawę** z reliktami, kupcem i Czarnym Królem lub **tryb klasyczny** z talią 44 kart. Możesz też pobrać `index.html` i otworzyć go offline. Gra zawiera wszystkie potrzebne grafiki i fonty.

Przeglądarka zapisuje oba tryby osobno. Żeby kontynuować grę, wróć pod ten sam adres w tym samym profilu. Wersja offline i strona internetowa mają oddzielne zapisy.

![Wybór reliktu w Zalanej krypcie](podglad.jpg)

## Language / Język

English and Polish are included in the offline HTML. The browser's primary language selects Polish for pl, otherwise English. The language selector on the cover and in settings can override the automatic choice; both game saves remain intact.

Gra zawiera pełną wersję polską i angielską. Polski język przeglądarki wybiera PL, pozostałe języki wybierają EN. Ręczny wybór jest zapamiętywany, zapis obu trybów pozostaje bez zmian.

## Pierwsza komnata

Masz 20 punktów zdrowia. Zagraj trzy z czterech kart. Pozostała przejdzie do kolejnej komnaty. Kliknij lub dotknij karty, żeby ją zagrać.

- **Broń** zmniejsza obrażenia. Ogr o sile 10 odbierze ci tylko 3 punkty zdrowia, jeśli użyjesz klingi o mocy 7. Od tej pory klinga zadziała tylko na potwory słabsze od ostatniego pokonanego nią wroga. Nowa broń usuwa ograniczenie.
- **Pięści** pozwalają zachować ostrze na silniejszego wroga. Zwykle tracisz tyle zdrowia, ile siły ma przeciwnik.
- **Mikstura** leczy najwyżej do 20 punktów. W jednej komnacie zadziała tylko pierwsza mikstura wypita bezpośrednio z karty.

## Wyprawa

Przejdź trzy piętra po cztery komnaty i pokonaj Czarnego Króla. Na początku każdego piętra wybierasz jeden z trzech reliktów. Przed pierwszym ruchem możesz raz na piętro uciec i dostać nowe karty.

Wiedźma blokuje leczenie miksturami. Pokonanie szkieletu pięściami nie kosztuje ruchu poza walką z królem. Za gobliny i ukończenie piętra zdobywasz monety. U kupca możesz się uleczyć, kupić broń lub ją naprawić.

**Przy tronie** rozbij koronę o wytrzymałości 42. Masz trzy ruchy na rundę, w tym jeden atak na koronę. Pięści zadają 4 obrażenia. Cios bronią zadaje 5 plus moc ostrza i zużywa broń. Król kontruje za 5 punktów. Gdy wytrzymałość korony spadnie do 21 lub mniej, kontra wzrośnie do 7. Każdy pokonany w tej rundzie strażnik osłabia kontrę o 2.

## Klasyczny

Przetrwaj wszystkie 44 karty. W ostatniej komnacie zagraj każdą pozostałą kartę. Przed pierwszym ruchem możesz uciec, jeśli w talii są jeszcze karty. Po ucieczce musisz rozegrać następny pokój. Samouczek z menu możesz powtórzyć bez utraty zapisu.

Klawisze **1–4** wybierają kartę. **F** otwiera okno ucieczki, a **Esc** otwiera menu lub zamyka okno.

## Uruchamianie ze źródeł

Do zbudowania gry wystarczy Node.js. W głównym katalogu repozytorium wykonaj poniższe polecenia.

```
node src/test-run.cjs
node src/test-expedition.cjs
node src/test-i18n.cjs
node src/build.cjs
```

Skrypt buduje `index.html` w głównym katalogu. Po zmianach w `src/` przebuduj plik i zapisz go w Git razem ze źródłami. Opcjonalne polecenie `node src/expedition-balance.cjs` porównuje trzy strategie na tych samych 400 rozdaniach.

- `run.js` i `expedition.js` obsługują reguły obu trybów i odtwarzanie zapisów.
- `scene.html`, `lesson.css`, `print.css`, `journey.css`, `icons.svg`, `play.js` i `journey.js` tworzą interfejs.
- `duel.js`, `living.js`, `monster.js`, `combat.js`, `regalia.js` i `torch.js` odpowiadają za efekty wizualne, a `sound.js` za dźwięk.
- `packed` zawiera 17 arkuszy WebP z postaciami, przedmiotami, otoczeniem i klatkami walki.

Mechanika trybu klasycznego bazuje na grze Scoundrel Zacha Gage’a i Kurta Biega. Ilustracje przygotowano za pomocą ImageGen. Licencje fontów znajdują się w `src/fonts/`.
