# Insulinresistenz App

Responsive Ernährungs- und Nährstoff-Tracking-Web-App mit Fokus auf eine verständliche Übersicht der Ernährung. Die App erfasst Daten neutral und setzt keine pauschalen medizinischen Grenzwerte.

## v0.1 – Projektgrundlage

- React, TypeScript und Vite
- Türkis-blaues, responsives Dashboard
- Grundnavigation für Dashboard, Ernährungstagebuch, Lebensmittel, Rezepte und Auswertungen
- Supabase-Vorbereitung über Umgebungsvariablen
- SQL-Migration mit Benutzerprofilen, Lebensmitteln, Mahlzeiten, Rezepten und Row Level Security

## Lokal starten

```bash
npm install
cp .env.example .env
npm run dev
```

Ohne Supabase-Konfiguration zeigt die App einen lokalen Demo-Dashboardzustand. Für echte Benutzerkonten und Cloud-Speicherung werden die Supabase-Projekt-URL und der Publishable/Anon-Key in `.env` benötigt.

## Supabase

1. Ein separates Supabase-Projekt für diese App erstellen.
2. `supabase/migrations/202612090001_initial_schema.sql` im Supabase SQL Editor ausführen.
3. Projekt-URL und Publishable/Anon-Key in `.env` eintragen.
4. Niemals den `service_role`-Key in den Browser oder ins Repository eintragen.

## Datenmodell

Lebensmittelwerte werden je 100 g bzw. 100 ml geführt. Mahlzeiteneinträge speichern zusätzlich Nährwert-Snapshots, damit historische Einträge durch spätere Korrekturen am Lebensmittelkatalog nicht verändert werden.
