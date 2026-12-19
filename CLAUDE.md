# Blockbild-Editor 3 – Übergabe und Arbeitskontext

Diese Datei ist der Einstieg für Menschen **und KI-Assistenten**, die am Projekt weiterarbeiten.
Sie fasst zusammen, was gebaut wurde, warum, wie es zusammenhängt und worauf man achten muss.
Ansprechpartner ab jetzt: **Martin** (vorher: Markus Huber).

## Worum es geht

Ein Struktogramm-Editor (Nassi-Shneiderman / „Blockbild“) für den Programmierunterricht an Schulen.
Schüler bauen Programme aus Blöcken, führen sie Schritt für Schritt aus (mit Stack-Ansicht) und
exportieren sie als C-Code. Zielgruppe: Unterricht in Österreich, daher **Deutsch ist die Hauptsprache**
(Englisch als zweite Sprache).

- Live: **https://c66.xeox.at/** (GitHub Pages, Repo `HUBERION/c66`, Branch `main`, Ordner `/`, Datei `CNAME`)
- Vorgänger: Blockbild-Editor 2.2 von Stefan Egger und Michael Delfser
  (https://github.com/eggers97/block-diagram-editor, GPL-3.0, lief auf c65.at/BE/pages/Blocks-Editor.html).
  **Version 3 ist eine komplette Neuentwicklung** – kein Code übernommen, nur Bedienidee und Dateiformat.
  Die Credits für Egger/Delfser stehen in Einstellungen, Hilfe und README und sollen bleiben.
- Die Idee zur Version 3.0 stammt von **Martin Huber** (Credit ebenfalls in Einstellungen/Hilfe `about.v3` und README).

## Harte Anforderungen (nicht brechen)

1. **Keine Abhängigkeiten, kein Build-Zwang.** Reines HTML/CSS/JS, klassische `<script>`-Dateien
   (keine ES-Module, damit `index.html` auch per `file://` läuft). Keine CDNs, keine Google Fonts
   (DSGVO an Schulen) – nur System-Schriften.
2. **`.bb`-Dateiformat kompatibel mit Version 2.x** – in beide Richtungen.
   - Top-Level-Objekt: `main` + je ein Schlüssel pro Unterprogramm. **Keine weiteren Top-Level-Schlüssel
     hinzufügen** – der alte Editor hält jeden Schlüssel außer `main` für ein Unterprogramm.
   - Feldnamen der Anweisungen exakt wie im Original (`DeclarationStatement`, `variableName`,
     `initializationValue`, `DoWhileStatement` für WIEDERHOLE…BIS, `onlyIn: false` = InOut, …).
   - Typen intern `integer|string|integer[]|string[]`; beim Laden werden auch alte Anzeigenamen
     (`Number`, `Zahl`, `Text[]` …) akzeptiert (`model.normType`).
   - Die Ergebnisvariable heißt immer `result` (im alten DE-Modus hieß sie `resultat`, war dort aber kaputt).
3. **Simulation = alle Export-Sprachen** (C, C++, C#, Java, Python, JavaScript, bash, csh, Lua, Rust, x86-DOS, Fortran, COBOL,
   BASIC, RPG, MARTIN GOES, RAM, Whitespace, Brainfuck). Gleiche Eingaben müssen gleiche Ausgaben liefern.
   Das ist durch Tests abgesichert (siehe unten) – nach Änderungen an `interp.js`, `cgen.js` oder
   `pyimport.js` immer die Tests laufen lassen und den C-Code mit gcc übersetzen.
4. **Bedienbar auf Desktop, Tablet und Handy** (Touch: Antippen fügt ein, langes Drücken zieht).
5. Alle sichtbaren Texte über `BBE.i18n.t(key)` – **immer DE und EN** pflegen (`js/core/i18n.js`).

## Aufbau

```
index.html          Entwicklungs-Einstieg, lädt die Einzeldateien in fester Reihenfolge
css/app.css         gesamte Gestaltung; Farb-Tokens oben (:root hell, dunkel per Media-Query + [data-theme])
js/core/            ohne DOM, auch in Node lauffähig (Tests!)
  i18n.js           alle Texte DE/EN, t(key, ...args) mit {0}-Platzhaltern
  expr.js           Tokenizer + Pratt-Parser für Ausdrücke (gemeinsamer AST für Prüfung, Interpreter, C)
  model.js          Datenmodell, Traversierung (walkSeq, childSeqs, getSeq), .bb laden/speichern
  analyze.js        Gültigkeitsbereiche (Variablen gelten im ganzen Unterprogramm), Typen, Live-Prüfung
  interp.js         Interpreter als Generator: jeder yield = ein sichtbarer Schritt
  cgen.js           Übersetzung nach C99
  pygen.js          Übersetzung nach Python 3.10+ (InOut → Rückgabe als Tupel)
  javagen.js        Übersetzung nach Java 8+ (eine Klasse, InOut → Array mit einem Element)
  csgen.js          Übersetzung nach C# (InOut → ref, Arrays mit .Length, Klasse = Dateiname)
  cppgen.js         Übersetzung nach C++11 (string, vector, InOut → Referenz &, cin/cout)
  jsgen.js          Übersetzung nach JavaScript (Node.js/Browser, InOut wie Python als Rückgabe); opts.html = async-Variante
  htmlgen.js        HTML-Seite, die das Programm im Browser ausführt (jsgen mit opts.html, Konsole + Eingabezeile, dataUrl());
                    nach powlower laden (nutzt das umhüllte jsgen.generate)
  fortgen.js        Übersetzung nach Fortran 2008 (contains, allocatable, intent(inout))
  cobolgen.js       Übersetzung nach COBOL (GnuCOBOL, freies Format, ein Programm je Unterprogramm)
  bashgen.js        bash 4.3+ (Arrays als Namensreferenz auf globale Felder _aN, Rückgabe über _ret)
  cshgen.js         csh/tcsh (keine Funktionen: goto + Rücksprungliste bb_ret + eigener Stapel)
  luagen.js         Lua 5.3+ (Tabellen ab 0, Länge in .n, InOut als Rückgabewerte)
  rustgen.js        Rust (i64/String/Vec, InOut &mut, Array-Elemente als Kopie)
  asmgen.js         x86-Assembler für MS-DOS (NASM, .COM, 8086, 16 Bit, eigene Laufzeitbibliothek)
  basicgen.js       BASIC im QBasic-Stil (für FreeBASIC -lang qb)
  rpggen.js         RPG IV **FREE (IBM i 7.3+, DSPLY) – nicht ausführbar getestet
  mggen.js          MARTIN GOES (Lehrmaschine von Martin) + Interpreter BBE.mggen.run
  ramgen.js         RAM / Registermaschine (AKKU + Register, LOAD … JGTZ HALT) über mggen im RAM-Modus + Interpreter BBE.ramgen.run
  wsgen.js          Whitespace 0.3 + Interpreter BBE.wsgen.run (sichtbare Kürzel vor jedem Befehl)
  bfgen.js          Brainfuck + Interpreter BBE.bfgen.run
  powlower.js       a ** b für Exporte ohne Potenz-Operator: vorher in Aufruf von hoch(basis, exponent) umschreiben
                    + declareCounters: nicht deklarierte FÜR-Zähler (erlaubt, analyze.implicitCounters; interp legt sie beim
                    Erreichen der Schleife an) werden für ALLE Exporte als DEKLARATION Zahl name = 0 vorangestellt
                    (umhüllt generate() aller *gen.js außer cgen/pygen; nach den Generatoren laden)
  mandel.js         Zeilen des Beispiels „Mandelbrot“ (JavaScript als Text, de/en); vor examples.js laden
  examples.js       eingebaute Beispiele (im .bb-Format, Texte je Sprache über L(de, en))
  pyimport.js       Python → Blockbild (eigener Tokenizer/Parser für die Schul-Teilmenge)
js/ui/              Oberfläche
  dom.js            h()-Helfer, Autosize von Feldern, Toasts, localStorage-Wrapper, Download
  icons.js          Inline-SVG-Icons (P) und Mini-Struktogramme der Bausteine (K)
  render.js         baut das Diagramm-DOM aus dem Modell (auch statisch für PNG-Export)
  dnd.js            Ziehen & Ablegen (Pointer-Events), Lösch-Zone über dem Baukasten, Auswahlrahmen
  panels.js         Stack-Ansicht, Konsole (mit Eingabezeile), C-Code-Hervorhebung, Prüfliste
  dialogs.js        Menüs, modale Dialoge, Autovervollständigung
  help.js           Hilfetexte DE/EN (HTML)
  app.js            Zustand, Befehle, Verlauf (Undo), Ausführung, Dateien, Einstellungen – der Kleber
tools/serve.cjs     lokaler Server:  node tools/serve.cjs  → http://localhost:8765/
tools/build.mjs     baut dist/blockbild-editor.html (eine Datei, alles inline)
tests/              Node-Tests ohne Abhängigkeiten (siehe unten)
dist/               gebaute Einzeldatei (wird mit eingecheckt); artifact.html ist ignoriert
v2/                 Original-Editor 2.2 (GPL-3.0, unverändert von c65.at, mit jQuery) + eigene Brücke pages/bbe3-bruecke.html
```

In `index.html` haben alle CSS/JS-Dateien `?v=JJJJMMTT` (gegen alte Dateien im Browser-Cache, auch auf GitHub Pages) –
**bei jeder Veröffentlichung das Datum hochzählen** (alle Vorkommen ersetzen). Die Build-Skripte ignorieren den Zusatz.

Alle Module hängen an `window.BBE` (bzw. `globalThis.BBE` in Node). Reihenfolge in `index.html` und
`tests/load.cjs` beachten, wenn ein Modul dazukommt (core vor ui; `app.js` zuletzt).

### Datenmodell

```js
program = { fns: [ main, ...unterprogramme ] }
fn      = { id, name, isMain, returnType: 'void'|'integer'|'string', params: [{id,type,name,byRef,doc}], resultInit, body: [...] }
block   = { id, kind, ...felder, comment }
kind    = decl | input | output | assign | if | while | until | for | switch | call | comment
if: { cond, then: [], else: [] | null }        switch: { expr, cases: [{id, value, body}], else }
for: { counter, from, to, step, body }         call: { fn, target, args: [] }
```

Felder enthalten **Ausdrucks-Text** (z. B. `"Summe: " + s`); geparst wird bei Bedarf (`expr.parseCached`).
IDs sind nur zur Laufzeit da und werden nicht gespeichert.

### Ausführung (interp.js ↔ app.js)

`Interpreter.run()` ist ein Generator. Ereignisse: `step` (Block/Teil ausgeführt, `part` = head/foot/result/return/end),
`input` (Antwort per `gen.next(wert|null)`, `null` = abgebrochen → Variable behält Wert), `break` (Haltepunkt, vor dem Block),
`tick` (unsichtbar, verhindert Endlosschleifen ohne Schritt). `app.js` treibt den Generator per `setTimeout`
(Verzögerung = `settings.delay` in ms, 0 = so schnell wie möglich in 14-ms-Häppchen).
JavaScript-Felder (wie 2.x, nach Rückfrage): `evalJs` sieht die Variablen des Unterprogramms und `opts.jsGlobals`
(app.js gibt `timer` mit, `timer.intervalTime = ms` setzt die Verzögerung wie im Editor 2.x,
`timer.pause(ms)` gibt es erst ab 3: einmalige Pause für Warteschleifen bei 0 ms).
Laufzeitfehler sind `RunError(key, args)`; der Speicherstand wird beim Fehler gesichert (`e.snapshot`, `e.where`).
Speichermodell: jede Variable 8 Byte, Rahmen werden beim Rücksprung freigegeben; InOut-Parameter teilen die Zelle
des Aufrufers (gleiche Adresse in der Stack-Ansicht).

### C-Export (cgen.js)

Zahl → `int` (Kommastellen fallen weg – bekannter, dokumentierter Unterschied), Text → `char[MAX_STRING_SIZE]`,
InOut-Zahl → Zeiger, Arrays → `name[]` + `nameSize` (nur angelegt, wenn `.length` genutzt oder übergeben),
Text-Verkettung → `snprintf` (mit Hilfspuffer, wenn das Ziel selbst vorkommt), Textvergleich → `strcmp`,
FALLS mit Text → `if/else if`, verschachtelte Deklarationen werden an den Funktionsanfang gehoben.
Bekannte harmlose gcc-Hinweise mit `-Wall -Wextra`: `-Wformat-truncation` bei `snprintf`, ungenutzter
`…Size`-Parameter, wenn ein Unterprogramm die Array-Länge nicht braucht.

### Export in weitere Sprachen (je ein Generator js/core/*gen.js)

Reiter *Code* hat eine Sprachwahl (`settings.codeLang`, Liste `CODE_LANGS` + `CODE_GEN` in app.js, Farben in `panels.js` LANGS),
*Exportieren* bietet alle Downloads.
- **C++:** Text + Zahl braucht `to_string`; Ausgaben werden als `cout << a << b` zerlegt. `using namespace std` –
  Namen, die mit std kollidieren (swap, max, count …), bekommen ein `_` angehängt. FALLS mit Text → if/else if.
- **C#:** InOut → `ref` (auch `ref werte[i]`), Textvergleich mit `==` bzw. `string.CompareOrdinal`, Hochziehen der
  Deklarationen wie bei Java (C# verbietet Überdecken lokaler Variablen).
- **Python:** Zahl bleibt int/float wie in der Simulation (`/` liefert float); wo eine Kommazahl entstehen kann,
  formatiert `als_text()` sie wie die Simulation (9.0 → 9). `zahl_eingeben()` fragt so lange, bis eine Zahl kommt.
  InOut-Zahlen/Texte werden am Ende zurückgegeben (`return result, a, b`), der Aufruf weist sie zu.
  ZÄHLE → `for … in range(…)` (Ende +1) nur, wenn Zähler/Grenze im Rumpf nicht geschrieben und der Zähler sonst nirgends gelesen
  wird (`rangeFits`), sonst `while` – range ließe den Zähler auf dem letzten Wert stehen, FALLS → `match/case`, SONST-WENN → `elif`.
- **Java:** Zahl → int (wie C), Text → String (Vergleiche mit `equals`/`compareTo`), Arrays mit `.length`.
  InOut-Zahlen/Texte: Parameter ist `int[]`/`String[]` mit einem Element; der Aufruf packt den Wert in `boxN`
  und schreibt ihn danach zurück. Deklarationen in Blöcken werden an den Methodenanfang gehoben (Java verbietet
  Überdecken lokaler Variablen). Klassenname = Dateiname (`javagen.className`).
- **HTML:** jsgen mit `opts.html` (alle Unterprogramme `async`, Aufrufe/Eingaben mit `await`, in jeder Schleife `await __bbTick()`,
  damit `while (window.x)` aus JavaScript-Feldern die Seite nicht einfriert). JavaScript-Felder übernimmt jsgen unverändert (`raw`),
  im HTML laufen sie echt; `timer` ist eine Attrappe. `</script` im Code wird maskiert. Exportieren: *Als Webseite ausführen*
  (Blob-URL im neuen Tab – Seiten dürfen data:-URLs nicht selbst öffnen) und *data:-Link kopieren*.
- **JavaScript:** rechnet wie die Simulation (die selbst JS ist). Eingabe über `zeileLesen()` (Node: `fs.readSync` auf stdin,
  Browser: `prompt`). InOut wie Python: `[x, y] = tausche(x, y)`. `let` gilt nur im Block → Hochziehen wie bei Java.
- **Fortran:** Zahl → `integer`, Text → `character(len=:), allocatable`, Arrays `allocate(a(0:n - 1))` (Untergrenze 0,
  Parameter `a(0:)`), Text-Arrays über `type(text)` mit Komponente `%v`. Alle Unterprogramme `recursive`, Funktionen mit
  `result(result)`. In-Parameter, die verändert werden, bekommen `value` (Zahl) bzw. eine Kopie `name_in` (Text).
  Groß-/Kleinschreibung zählt nicht → Namen werden bei Kollisionen mit `_` verlängert, Umlaute ersetzt. Zeilen > 120 Zeichen
  werden mit `&` umbrochen. Echtes `do k = a, b` nur, wenn Zähler und Grenze im Rumpf nicht geschrieben werden.
- **COBOL:** GnuCOBOL 3 (`>>SOURCE FORMAT FREE`). Ein Programm je Unterprogramm (`RECURSIVE`, `LOCAL-STORAGE`), In → `BY CONTENT`,
  InOut/Arrays → `BY REFERENCE`, Rückgabewert = letzter Parameter `RESULT`. Text = `PIC X(256)` + Länge `NAME-LEN` (`PIC 9(3)`),
  Wert immer als `NAME(1:NAME-LEN)` – sonst gehen Leerzeichen am Ende verloren. Arrays: `NAME-TAB` mit 1000 Plätzen + `NAME-LEN`,
  Index + 1 (`A(I + 1)`, `a[j+1]` → `A(J + 2)`). Zahlen in Texten über Druckfelder `BB-Zn` (`PIC -(18)9`, `FUNCTION TRIM`),
  `/` → `FUNCTION INTEGER-PART`, `%` → `FUNCTION REM` (Vorzeichen wie C). Hilfsfelder `BB-…` werden je Anweisung neu gezählt.
  Namen: reservierte Wörter (Liste aus `cobc --list-reserved`) bekommen `-V`. cobc-Eigenheit: `COMPUTE … NUMVAL` im
  Hilfsprogramm nach einem Programm mit `FUNCTION REM` erzeugte C-Code mit unbekanntem `cob_decimal` → dort `MOVE` statt `COMPUTE`.
  cobc warnt bei `CALL … BY REFERENCE A(J + 1) A(J + 2)` (»duplicate USING item«) – harmlos.
- **bash:** Zahlen in `$(( ))`, Arrays: Inhalt in globalen Feldern `_a1, _a2 …`, Variable = `local -n` darauf, Übergabe als
  `"${!name}"` (so stören gleichnamige lokale Variablen bei Rekursion nicht). Rückgabe + InOut nach dem Aufruf aus `_ret`.
  Kommazahl-Faktor `x * 1.25` → `x * 5 / 4`. Textvergleiche `<`/`>` mit `LC_COLLATE=C`.
- **csh:** Unterprogramme = Labels, Aufruf legt Rücksprung-Nr. auf `bb_ret`, Ende `goto bb_return`. Blöcke mit Aufrufen werden
  komplett mit goto geschrieben (in ein csh-`while` kann man nicht zurückspringen). Variablen global mit Vorsilbe des
  Unterprogramms, bei Rekursion Sichern auf `bb_stack`. Leere Wörter verschwinden in csh-Listen → Elemente mit `x`-Präfix.
  Läuft mit tcsh -f und BSD csh -f. Braucht sh/awk/expr.
- **Lua:** Tabellen ab Index 0, Länge in `.n`, `idiv` für Division wie C, Bedingungen explizit (`x ~= 0`, 0 ist in Lua wahr).
- **Rust:** `i64`, `&mut` für InOut; Array-Elemente als InOut (`tausche(a[j], a[j+1])`) über Kopie + Zurückschreiben, weil Rust
  zwei `&mut` auf denselben Vec verbietet. `#![allow(...)]` oben gegen Namens-/Unused-Warnungen.
- **x86-DOS:** NASM `org 100h`, nur 8086-Befehle (bedingte Sprünge ±127 Byte → `jcc .ok / jmp ziel`). Rahmen mit BP, Parameter
  von links nach rechts, `ret n`. Texte = Längenbyte + 255 Zeichen, Heap wächst nach oben, Stack ab FFFEh. Test: DOSBox headless
  (`SDL_VIDEODRIVER=dummy`, autoexec `P001 < P001.IN > P001.OUT`), eigener Abschnitt in tests/export.cjs.
- **BASIC:** QBasic-Stil. bwbasic (apt, 2.20) ist unbrauchbar und gefährlich (reicht unbekannte Zeilen an sh weiter) –
  Testwerkzeug ist FreeBASIC `fbc -lang qb` (nicht in apt). QBasic wertet AND/OR immer ganz aus → Bedingungen mit
  Array-Zugriff rechts werden schrittweise mit Hilfsvariable gebaut.
- **RPG:** ohne IBM i nicht ausführbar; Ausgabe über `DSPLY` in 52-Zeichen-Stücken, Texte `varchar(256)`, Arrays `dim(1000)`.
  Unsicherheiten stehen im Kopf von rpggen.js.
- **MARTIN GOES:** Definition in Hilfe und README (mit Text-Erweiterung: `"…"`, `$x`, `I $x`, `O $x`, `S $x "…"`, O ohne Zeilenumbruch).
  Hauptprogramm-Variablen = Zellen 0, 1, … (mit Texten ab 1, Zelle 0 = leerer Text); danach SP, FP, HP, RV, RID, HR, X1, X2,
  K-Zellen der Text-Routinen und Zwischenzellen. `<` per Zählschleife (signJump), `/` und `%` durch wiederholtes Abziehen,
  Unterprogramme mit Rahmen ab Zelle 1000000 und Rücksprung über die Nummer in RID (Label `zurueck`). Texte: unveränderlich
  auf der Halde, Variable = Adresse; Routinen txt_cat/txt_num/txt_cmp (Aufruf mit X1/X2, Rücksprung-Nr. in HR, gleicher
  Verteiler `zurueck`). Nicht übersetzbar: Text → Zahl (`generate(p, {report: true}).unsupported`). Der Test vergleicht die
  komplette Ausgabe wie bei den anderen Sprachen. Lesbarkeit: `emit()` bildet den Klartext-Kommentar sofort (`explain`),
  `alias` merkt, welche Hilfszelle gerade auf welche Variable zeigt (`@t1` → `result`); Textkonstanten im Datenbereich
  (`litPool`, Platzhalter `#§n`), Sprungmarken über `group('then', 'else', 'end')`, unbenutzte Marken fallen weg.
- **Whitespace:** Halde: 0 = leerer Text, 1 = HP, 2 = FP, ab 3 Variablen des Hauptprogramms und Zellen der Routinen; danach
  Rahmen der Unterprogramme (FP+Versatz, echtes call/ret, Ergebnis auf dem Stapel), dann die Halde (Texte, Arrays).
  Routinen txt_pack/cat/num/cmp/out/read/int, int_read, int_div/int_mod (Whitespace-div/mod runden ab → wie C korrigiert),
  arr_new, txt_init. Lesbarkeit: Kürzel aus Nicht-Leerraum-Zeichen vor jedem Befehl, Kommentarzeilen als nie
  angesprungene Marken, '·' statt Leerzeichen. Interpreter: BigInt, div/mod wie Haskell.
- **Brainfuck:** Zahl = zwei Zellen P/N (Wert P − N, Zellen nie negativ → läuft auf 16/32-Bit- und unbegrenzten Zellen).
  Fester Rahmen je Unterprogramm (Kopf RUN PC T E RET, Zahlen rechts, Arrays/Texte gespiegelt links); mit Aufrufen wird das
  Programm eine Verteiler-Schleife über Blocknummern (PC), Aufruf = Parameter in den nächsten Rahmen, RET = Fortsetzungsblock.
  Arrays: 6 Zellen je Element, variabler Index „wandert“. Texte: UTF-8-Bytes, höchstens 127. Nicht übersetzt: Text-Arrays.
  Kommentare: `safe()` ersetzt die 8 Befehlszeichen durch ähnlich aussehende Unicode-Zeichen. Interpreter: unbegrenzte Zellen,
  meldet negative Zellen/Zeiger links vom Start als Fehler (prüft die eigenen Regeln mit).
- **RAM:** Befehlssatz wie Aho/Hopcroft/Ullman (Operanden `=k`, `k`, `*k`, AKKU getrennt von den Registern), Texte als Erweiterung wie
  bei MARTIN GOES. `ramgen` ruft `mggen.generate(p, {ram: true})` auf: liefert `{code, plan}` statt Text; `signJump` wird dort zum
  Sammelbefehl `JNEG` (→ `LOAD =0 / SUB x / JGTZ`), `divmod` zu `DIV`/`MOD` (→ `DIV`, Rest über Hilfszelle). Danach je MG-Befehl
  LOAD/Rechnen/STORE, Guckloch: LOAD x nach STORE x und JUMP auf die nächste Zeile entfallen.
- Info-Knopf im Reiter Code (`S.codeExample`): zeigt das versteckte Beispiel `add` (Addieren, `examples.hidden`) in der gewählten Sprache (`exampleCode`), Blockbild bleibt;
  Kopieren/Herunterladen im Reiter nehmen dann das Beispiel, das Export-Menü immer das eigene Programm.
- Sprachen mit eigenem Interpreter (MARTIN GOES, RAM, Whitespace, Brainfuck) laufen im Test über INTERP_LANGS in tests/export.cjs:
  `generate(p, {report: true})` → `{code, unsupported}`, `run(code, {stdin, output})`.
- Alle Generatoren: erst alle Hilfsfunktionen definieren, `run()` am Ende aufrufen (const-Funktionen sind vorher
  nicht initialisiert).

### Beispiel Mandelbrot (mandel.js)

Einziges Beispiel mit `browser: true` (JavaScript-Trick, Node-Tests überspringen es). Das Blockbild sammelt den Code in `quelltext`
und startet ihn mit `Function(quelltext)()`. Aufbau: `rechner` (Web Worker je Kern, Kacheln), `bezug` (Worker, Bezugsbahn mit BigInt),
Rest = Fenster, Bedienung, Planung. Bis Höhe 2^-28 direkt in double, darunter Störungsrechnung gegen die Bezugsbahn mit Sprungtabelle
(`tab`, unabhängig vom Ausschnitt) und Neuansetzen nahe 0; unter 2^-900 eigener Exponent (`tief`). 8×8-Felder rechnen gemeinsam über drei
Ableitungen (`feld`/`lauf`), erst danach jeder Punkt einzeln (WASM-SIMD-Kern `kern64`, 4 Bahnen, sonst JavaScript). Grenzen im Text (`NX`)
müssen ganzzahlig sein, sonst Endlosschleife im Kern. Stichproben gegen exakte BigInt-Rechnung bis etwa 10^783 waren richtig.

### Python-Import (pyimport.js)

Öffnen akzeptiert `.py` (oder Datei aufs Fenster ziehen). Unterstützt: Zuweisungen (erste Zuweisung → DEKLARATION,
in Blöcken an den Anfang gehoben), `input`/`int(input())`, `print` (inkl. `sep`), f-Strings, `if/elif/else`,
`while`, `while True … if c: break` → WIEDERHOLE…BIS, `for … in range(…)`, `for x in liste`, `match/case`,
`def`/`return` (frühes `if … return` wird zu WENN/SONST umgebaut), Listen `[0]*n` / `[1,2,3]`, `len`, `min`, `max`,
`abs`, Tupel-Tausch, `def main()` + `if __name__ == "__main__"`. Nicht Übertragbares wird zu einem
`⚠ Zeile n nicht übersetzt: …`-Kommentar und landet in der Warnliste (Dialog nach dem Import).
Typen werden in mehreren Durchläufen abgeleitet (Zuweisungen, Aufrufstellen, Rückgabewerte, Annotationen).

## Arbeiten am Projekt

```bash
node tools/serve.cjs                 # Entwicklung: http://localhost:8765/  (index.html mit Einzeldateien)
node tests/unit.cjs                  # 24 Grenzfälle: Parser, Interpreter, Prüfung, .bb-Format
node tests/examples.cjs [ordner]     # alle eingebauten Beispiele DE+EN; mit Ordner: .c + .in schreiben
node tests/python.cjs                # Python-Beispiele: Ausgabe von echtem Python vs. übersetztem Blockbild
node tests/export.cjs [alte-.bb]     # Export: alle Sprachen gegen die Simulation (python, javac, dotnet, node; in WSL: g++, gfortran, cobc,
                                     # bash, tcsh, lua5.4, rustc, nasm+dosbox, fbc; MARTIN GOES mit eigenem Interpreter). Tabelle UNIX_LANGS.
                                     # WSL-Pakete: sudo apt install g++ gfortran gnucobol lua5.4 nasm tcsh csh rustc dosbox
                                     # nur einzelne Sprachen: BBE_ONLY=cobol,fortran,mg node tests/export.cjs
node tests/smoke-original.cjs <ordner-mit-alten-.bb>   # Original-Beispiele des 2.x-Editors
sh tests/compile-c.sh <ordner>       # (Linux/WSL) gcc -std=c99 -Wall -Wextra + Ausführen mit .in-Dateien
node tools/build.mjs                 # vor jedem Commit: dist/blockbild-editor.html neu bauen
```

Deployment: `git push` auf `main` – GitHub Pages liefert `index.html` aus dem Repo-Root aus (Live nach ~1–2 Min.).
`dist/blockbild-editor.html` ist die Einzeldatei zum Hochladen auf andere Server oder zum Offline-Weitergeben.

Commit-Stil bisher: deutsche Betreffzeile, kurze Aufzählung im Text.

### Original-Editor 2.2 (v2/)

`v2/` ist der **unveränderte** alte Editor (Stand c65.at, nicht GitHub – leicht anders: jQuery UI 1.11.4, addon.js mit
Dunkelmodus). Er ist von Regel 1 (keine Abhängigkeiten) ausgenommen; **Originaldateien nicht ändern**, sonst stimmt die Optik
nicht mehr. Eigener Code nur in `v2/pages/bbe3-bruecke.html`: liest `#mode=open|png&lang=de-DE|en-GB&name=…&bb=<Base64url>`,
legt das Programm in localStorage `autoSavedDiagram` (und `configurations.currentLanguage`), lädt Blocks-Editor.html im iframe und
klickt „Letztes Diagramm wiederherstellen“ + „Trotzdem wiederherstellen“. Für `png`: je Reiter anklicken und ganzen Reiterbereich `#tabs` (Bearbeitungsansicht, Rand 8 px in Seitenfarbe) abbilden:
Panel klonen, berechnete Stile + Input-Werte übernehmen, Hintergrundbilder (jQuery-UI-Icons) als Daten-URL einbetten,
SVG-foreignObject → Canvas (1:1) → `postMessage({type: 'bbe-v2-png', files})`. In app.js: `oldEditorUrl()`, `exportOldPng()`,
`openOldEditor()` – lokal/c66.xeox.at relativ, sonst (Einzeldatei) https://c66.xeox.at/v2/. Der alte Editor überschreibt dabei
sein eigenes `autoSavedDiagram` (bewusst so entschieden). Bekannt: im deutschen Modus zeigt 2.2 „resultat“ statt „result“ (Fehler des Originals).

## Stolpersteine, die wir schon gefunden haben

- **CSS-Kaskade:** Die Kategorie-Farben laufen über `--kc`/`--tint` aus `.cat-*`-Klassen. Keine späteren
  Regeln mit gleicher Spezifität setzen, die diese Variablen überschreiben (hatte alle Farben gelöscht).
- **`font:`-Kurzschreibweise** setzt `font-variant-ligatures` zurück. Die Regel, die Ligaturen abschaltet
  (sonst zeigt „Cascadia Code“ `<=` als `≤`), steht deshalb **am Ende** von `app.css`.
- **SVG in `display:grid; place-items:center`** wurde in einem Fall an falscher Stelle gezeichnet (Reiter-Icon
  im Nachbarknopf) – Icon-Container mit Flexbox zentrieren.
- **`<dialog>`-`close`-Ereignis** kommt in verdeckten Fenstern erst beim Neuzeichnen. `dialogs.js` schließt
  deshalb selbst (`finish`) und hört zusätzlich auf `cancel`/`close`.
- **iOS:** Felder < 16 px zoomen beim Antippen hinein → `maximum-scale=1` wird nur auf iOS gesetzt.
  Ziffernblock (`inputmode=decimal`) hat kein Minus → Konsole nutzt die normale Tastatur.
- **Android:** langes Drücken öffnet das Kontextmenü → wird während des Ziehens unterdrückt (`dnd.js`).
- **Artifact-Vorschau (claude.ai):** Downloads, `alert/confirm/prompt`, `window.print` sind dort gesperrt.
  `dom.inSandboxViewer()` erkennt das; Speichern läuft dort über `claude.use('downloads')` mit erlaubten
  Endungen (`.bb.json`, `.c.txt`, `.png`). `tools/build.mjs` erzeugt dafür `dist/artifact.html`.
- **Shell-Escaping:** Beim Patchen per Heredoc/Node-Einzeiler gingen Backslashes in Regexen mehrfach kaputt –
  lieber Dateien direkt bearbeiten.

## Bedienkonzept (Kurzfassung)

Palette links (Klick fügt nach dem markierten Block ein, Ziehen legt gezielt ab; SONST/FALL dockt an WENN/FALLS an),
Zeichenfläche mit Zoom, Reiter pro Unterprogramm, rechts Ablauf (Stack + Konsole) / Code / Prüfung (Breite am linken Rand
ziehbar, `settings.sideWidth`, Doppelklick = Standard).
Blöcke verschieben (Strg = kopieren), auf den Baukasten ziehen = löschen, Auswahlrahmen auf freier Fläche,
Kontextmenü bzw. ⋯/Aktionsleiste (Touch), Undo/Redo, Haltepunkte (F9), Darstellung „Blockbild“ (Beschriftung
links, wie der Vorgänger) oder „Nassi-Shneiderman“ (Zweige nebeneinander), hell/dunkel, DE/EN.
Automatische Sicherung im `localStorage` (`bbe3.autosave`, `bbe3.settings`); das alte Autosave
(`autoSavedDiagram`) lässt sich über Exportieren wiederherstellen.

## Offene Ideen / mögliche nächste Schritte

- Echte Ganzzahl-Semantik für „Zahl“ als Einstellung (damit Simulation und C bei Division gleich rechnen).
- Python-Import erweitern (`break`/`continue` per Merker-Variable, String-Methoden, `+=` auf Listen).
- C-Export: ungenutzte `…Size`-Parameter mit `(void)` markieren; optional `double` statt `int`.
- Mehr Python-Testprogramme in `tests/python/` (jede neue Fähigkeit mit einem Vergleich gegen echtes Python absichern).
- Tests für die Oberfläche (bisher nur manuell im Browser bzw. per Skript gegen `BBE.app.api`).
- BASIC-Export mit FreeBASIC (`fbc -lang qb`) testen – bisher nur von Hand geprüft; RPG auf einem echten IBM i übersetzen.
