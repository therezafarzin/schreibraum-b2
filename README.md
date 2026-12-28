# Schreibraum B2

[Schreibraum im Browser öffnen](https://therezafarzin.github.io/schreibraum-b2/)

68 Schreibaufgaben für Deutsch B2 mit Fotos, Mustertexten auf Niveau B1.2 und passenden persischen Übersetzungen. Wähle Teil 1 oder Teil 2, schreibe deinen Text und tippe auf **Text prüfen**. Der Vergleich markiert Unterschiede zur Vorlage und bewertet die Worttreue. Eine alternative Formulierung kann ebenfalls richtig sein.

- Unter **Unterschrift** lässt sich der Name für Teil 2 festlegen.
- **Verlauf** zeigt die letzten 20 Abgaben der aktuellen Aufgabe. Ältere Texte und Entwürfe bleiben im Archiv der jeweiligen Aufgabe.
- **Lernstand** plant Wiederholungen anhand eigenständiger Versuche an verschiedenen Tagen.
- Auf dem Handy öffnet das Symbol oben links die Aufgabenliste. Im Schreibbereich blendet der Fokusmodus die Aufgabe aus.

Die Auswertung erfolgt direkt im Browser. Entwürfe, Verlauf, Name und Lernstand bleiben im lokalen Browserspeicher und werden nicht zwischen Geräten synchronisiert. Beim Löschen der Websitedaten gehen sie verloren. Nach dem vollständigen ersten Download ist die Anwendung auch offline verfügbar, solange der Browser die Daten behält.

## Lokal starten

```sh
python3 -m http.server 48121 --bind 127.0.0.1
```

[Lokale Vorschau](http://127.0.0.1:48121/)

## Tests

```sh
node tests/check.cjs
node tests/mastery.cjs
node tests/web.cjs
```

Der letzte Test benötigt Playwright, Chrome und einen laufenden lokalen Server. Bei Änderungen an den Webdateien die Cache-Version in sw.js erhöhen.

Vazirmatn steht unter der [SIL Open Font License](OFL.txt). Unabhängiges Übungsprojekt.
