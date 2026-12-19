# Insulinresistenz App

Responsive Ernährungs- und Nährstoff-Tracking-App mit Fokus auf eine verständliche Übersicht der Ernährung. Die App erfasst Daten neutral und setzt keine pauschalen medizinischen Grenzwerte.

## Web-App

- React, TypeScript und Vite
- Türkis-blaues, responsives Dashboard
- Supabase für Benutzerkonten und Cloud-Speicherung
- Gemeinsame Codebasis für Web und Android

Lokal starten:

```bash
npm install
npm run dev
```

## Android-App (Android Studio / APK)

Die Android-Version verwendet Capacitor 8. Dadurch wird dieselbe React-App in einer nativen Android-Hülle ausgeführt. Web- und Android-Version greifen auf dasselbe Supabase-Projekt und dieselben Benutzerdaten zu.

### Voraussetzungen

- Node.js 22 oder neuer
- Android Studio (für Capacitor 8 mindestens Android Studio 2025.2.1)
- Android SDK, mindestens API 24

### Android-Projekt erstmalig erstellen

Im Projekt-Hauptordner ausführen:

```bash
npm install
npm run android:setup
```

Das Setup erstellt den nativen Ordner `android/`, baut die Web-App und synchronisiert sie in das Android-Projekt. Anschließend den Ordner `android` in Android Studio öffnen und die Gradle-Synchronisierung abwarten.

### Nach Änderungen an der Web-App

Nach Änderungen am React-/TypeScript-Code:

```bash
npm run android:sync
```

Danach kann die App in Android Studio gestartet oder erneut als APK gebaut werden.

### APK erstellen

In Android Studio:

1. Projektordner `android` öffnen.
2. Gradle-Synchronisierung abwarten.
3. Menü **Build → Build Bundle(s) / APK(s) → Build APK(s)** auswählen.
4. Die Debug-APK liegt anschließend unter `android/app/build/outputs/apk/debug/app-debug.apk`.

Für eine veröffentlichungsfähige APK später **Build → Generate Signed Bundle / APK** verwenden und den Signaturschlüssel sicher aufbewahren.

### Nützliche Befehle

- `npm run android:setup` – Android-Projekt erstmalig erzeugen bzw. aktualisieren
- `npm run android:sync` – Web-App bauen und in Android synchronisieren
- `npm run android:open` – Android-Projekt in Android Studio öffnen
- `npm run android:run` – synchronisieren und auf einem verbundenen Gerät/Emulator starten

## Supabase

1. Ein separates Supabase-Projekt für NutriBalance verwenden.
2. Alle benötigten SQL-Migrationen aus `supabase/migrations/` in der vorgesehenen Reihenfolge ausführen.
3. Projekt-URL und Publishable-/Anon-Key in `.env` eintragen.
4. Niemals den `service_role`-Key in die App oder ins Repository eintragen.

Die Android-App verwendet dieselbe Supabase-Konfiguration wie die Web-App. Es ist keine separate Datenbank erforderlich.

## Datenmodell

Lebensmittelwerte werden je 100 g bzw. 100 ml geführt. Mahlzeiteneinträge speichern zusätzlich Nährwert-Snapshots, damit historische Einträge durch spätere Korrekturen am Lebensmittelkatalog nicht verändert werden.
