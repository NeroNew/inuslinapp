# BLS 4.0 cooking reference profiles

Source: Max Rubner-Institut (2025), Bundeslebensmittelschlüssel (BLS), version 4.0.
Source workbook: `BLS_4_0_Daten_2025_DE.xlsx`, sheet `BLS_4_0_Daten_2025_DE`.

The curated profiles in `blsCookingReferences.ts` preserve the BLS food codes, German food names, per-100-g cooked nutrient values and component-level data-origin labels for energy, water, protein, fat, available carbohydrates, dietary fibre, sugars and salt.

## Current curated coverage

The reference library contains 132 explicit raw/cooked reference pairs:

- Carrots: steamed and pan-fried without added fat
- Rice noodles and mung-bean glass noodles: boiled
- Wheat pasta without egg, egg pasta, wholegrain egg pasta, and spelt pasta: boiled, with selected baked or pan-fried variants
- Beef topside, beef fillet and steak, pork tenderloin medallions and pork mince: selected boiled, braised, oven-cooked, grilled or pan-fried variants
- Chicken breast fillet and skinless chicken breast: selected boiled, braised, oven-cooked, grilled or pan-fried variants
- Polished rice, brown rice and parboiled rice: selected pan-fried-without-fat variants; wild-rice rice mix: boiled
- Chicken eggs: boiled, baked and pan-fried without added fat
- Spinach: steamed and pan-fried without added fat
- Cauliflower: boiled, steamed and simmered
- Broccoli: boiled, steamed and pan-fried without added fat
- Zucchini: boiled, steamed, grilled and pan-fried without added fat
- Beetroot: boiled and steamed
- Potatoes: boiled, baked and pan-fried without added fat
- Sweet potatoes: boiled and baked
- Polished rice, brown rice, parboiled rice and wild rice: boiled
- Kidney beans and mung beans: cooked
- Chinese cabbage, savoy cabbage, white cabbage and red cabbage: boiled and/or steamed
- Celery stalk, celeriac, Romanesco and pak choi: boiled and/or steamed
- Green and yellow bell peppers, tomato, pumpkin and artichoke: selected cooked or grilled variants
- Kale, wax beans, broad beans, sugar snap peas and sweet corn: selected boiled, steamed or grilled variants
- Chicory, leek, parsnip and parsley root: selected steamed, baked or pan-fried-without-fat variants
- Green beans, green peas, Brussels sprouts, kohlrabi, red bell pepper, eggplant, leek, fennel and onions: selected boiled, steamed, baked, grilled or pan-fried-without-fat variants
- Bulgur and couscous: boiled
- Salmon and pollock: steamed, oven-cooked without added fat, grilled and pan-fried without added fat

## Important calculation boundary

These records are **cooked-food reference profiles**, not cooking yield factors and not nutrient-retention percentages. The BLS documentation defines "Rezeptberechnung" as a calculation from ingredients that accounts for processing-related weight and nutrient changes. The workbook does not expose a separate yield factor for each raw/cooked pair used here. Therefore the app must not derive a raw-to-cooked weight conversion or total nutrient-retention factor from the two per-100-g profiles.

When a user explicitly selects a matching cooked profile, the entered amount is interpreted as grams of the cooked ingredient. Without that selection, the original food values remain unchanged.

The selected profile values are copied directly from the matching cooked-food BLS row. The `dataOrigin` field preserves the workbook's origin label separately for each nutrient; values marked as literature, analysis, aggregation, nutrient database, formula calculation or recipe calculation are not presented as if they all came from direct laboratory analysis.

Some BLS foods include added fat and/or salt in their names. Those are not interchangeable with plain preparations. This curated set deliberately favors plain entries and explicitly named "without fat" variants; users must still confirm that the selected reference matches the actual ingredient and preparation.

BLS source citation: Max Rubner-Institut (2025): Bundeslebensmittelschlüssel (BLS), Version 4.0. Karlsruhe. The accompanying documentation states that the data are provided free of charge and without license barriers and recommends source attribution in publications.
