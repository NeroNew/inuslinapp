# BLS 4.0 cooking reference profiles

Source: Max Rubner-Institut (2025), Bundeslebensmittelschlüssel (BLS), version 4.0.
Source workbook: `BLS_4_0_Daten_2025_DE.xlsx`, sheet `BLS_4_0_Daten_2025_DE`.

The curated profiles in `blsCookingReferences.ts` preserve the BLS food codes, German food names, per-100-g cooked nutrient values and selected component-level data-origin labels.

## Important calculation boundary

These records are **cooked-food reference profiles**, not cooking yield factors and not nutrient-retention percentages. The BLS documentation defines "Rezeptberechnung" as a calculation from ingredients that accounts for processing-related weight and nutrient changes. The workbook does not expose a separate yield factor for each raw/cooked pair used here. Therefore the app must not derive a raw-to-cooked weight conversion or total nutrient-retention factor from the two per-100-g profiles.

When a user explicitly selects a matching cooked profile, the entered amount is interpreted as grams of the cooked ingredient. Without that selection, the original food values remain unchanged.

BLS source citation: Max Rubner-Institut (2025): Bundeslebensmittelschlüssel (BLS), Version 4.0. Karlsruhe. The accompanying documentation states that the data are provided free of charge and without license barriers and recommends source attribution in publications.

This initial curated subset contains 12 explicit raw/cooked reference pairs: carrots, rice noodles, mung-bean glass noodles, salmon and pollock. It is intentionally not an automatic name-matching database. Users must confirm that the selected BLS reference describes the actual ingredient.
