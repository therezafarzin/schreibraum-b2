# Schreibraum B2

[Schreibraum im Browser öffnen](https://therezafarzin.github.io/schreibraum-b2/)

68 Schreibaufgaben für Deutsch B2 mit Fotos, Mustertexten auf Niveau B1.2 und passenden persischen Übersetzungen. Wähle Teil 1 oder Teil 2, schreibe deinen Text und tippe auf **Text prüfen**. Der Vergleich markiert Unterschiede zur Vorlage und bewertet die Worttreue. Eine alternative Formulierung kann ebenfalls richtig sein.

- **Anki** zeigt jeden Satz auf Persisch. Tippe ihn auf Deutsch und drücke Enter. Du kannst einen Code, einen Teil oder alle Texte der Reihe nach oder gemischt üben. Fehler bleiben zur Wiederholung fällig.
- **Mustertext lesen** zeigt den Text schon vor der Abgabe. Unter jedem Absatz steht die persische Übersetzung. **Nur Deutsch** blendet sie aus. Mit den Pfeilen wechselst du den Text und mit **Jetzt schreiben** übst du den angezeigten Code. Beim Schließen bleibt der bisherige Entwurf erhalten.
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
node tests/reader.cjs http://127.0.0.1:48121/
node tests/anki.cjs http://127.0.0.1:48121/
```

Die letzten drei Tests benötigen Playwright, Chrome und einen laufenden lokalen Server. Bei Änderungen an den Webdateien die Cache-Version in sw.js erhöhen.

Vazirmatn steht unter der [SIL Open Font License](OFL.txt). Unabhängiges Übungsprojekt.
