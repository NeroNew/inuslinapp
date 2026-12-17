/**
 * Experimental household cooking-yield factors for recipe testing.
 * Source: Food Standards Australia New Zealand (FSANZ), Weight change factors.
 * https://www.foodstandards.gov.au/business/labelling/nutrition-panel-calculator/weight-change-factors
 *
 * FSANZ describes these as indicative guides drawn from multiple local and
 * overseas sources. They are weight changes (not nutrient-retention factors).
 */
export type ExperimentalYieldFactor = {
  id: string;
  label: string;
  method: 'boil' | 'pan_fry' | 'steam' | 'oven' | 'grill';
  match: RegExp;
  weightChangePercent: number;
  sourceDescription: string;
  limitations: string;
};

export const experimentalCookingYieldFactors: ExperimentalYieldFactor[] = [
  // Noodles must precede the generic dried-pasta rule to avoid false matches.
  {
    id: 'fsanz-asian-noodles-boiled',
    label: 'Asiatische Nudeln, gekocht',
    method: 'boil',
    match: /reisnudel|glasnudel|eiernudel|mie[- ]?nudel|udon|soba|asiatisch.*nudel|nudel.*asiatisch/i,
    weightChangePercent: 156,
    sourceDescription: 'FSANZ: noodles including Asian-style and egg noodles, boiled (+156 %)',
    limitations: 'Richtwert für trockene asiatische bzw. Eiernudeln; nicht für bereits gekochte Nudeln.',
  },
  {
    id: 'fsanz-fresh-pasta-boiled',
    label: 'Frische, ungefüllte Pasta, gekocht',
    method: 'boil',
    match: /frische pasta|frische nudel|frisch.*teigwaren/i,
    weightChangePercent: 76,
    sourceDescription: 'FSANZ: fresh pasta, unfilled, boiled (+76 %)',
    limitations: 'Nur für frische, ungefüllte Pasta; gefüllte Pasta ist nicht abgedeckt.',
  },
  {
    id: 'fsanz-dried-pasta-boiled',
    label: 'Trockene Teigwaren, gekocht',
    method: 'boil',
    match: /teigwaren|spaghetti|penne|macaroni|fusilli|tagliatelle|trockene nudeln|trockene pasta/i,
    weightChangePercent: 131,
    sourceDescription: 'FSANZ: dried pasta, white or wholewheat, boiled (+131 %)',
    limitations: 'Gilt für trockene, ungefüllte Pasta; nicht für frische oder bereits gekochte Nudeln.',
  },
  {
    id: 'fsanz-rice-boiled',
    label: 'Reis, gekocht',
    method: 'boil',
    match: /reis/i,
    weightChangePercent: 170,
    sourceDescription: 'FSANZ: rice grain, boiled/stewed (+170 %)',
    limitations: 'Richtwert für Reis beim Kochen; Sorte und Wasserverhältnis beeinflussen das Ergebnis.',
  },
  {
    id: 'fsanz-millet-boiled',
    label: 'Hirse, gekocht',
    method: 'boil',
    match: /hirse|millet/i,
    weightChangePercent: 140,
    sourceDescription: 'FSANZ: millet, boiled (+140 %)',
    limitations: 'Richtwert für Hirse; Wassermenge und Kochdauer beeinflussen das Ergebnis.',
  },
  {
    id: 'fsanz-spelt-boiled',
    label: 'Dinkel, gekocht',
    method: 'boil',
    match: /dinkel|spelt/i,
    weightChangePercent: 80,
    sourceDescription: 'FSANZ: spelt, boiled (+80 %)',
    limitations: 'Für Dinkelkörner; nicht automatisch für Dinkelmehl oder Backwaren.',
  },
  {
    id: 'fsanz-other-grains-boiled',
    label: 'Weitere Getreidekörner, gekocht',
    method: 'boil',
    match: /quinoa|buchweizen|buchweizengruetze|gerste|graupen|haferkoerner|amaranth|weizenkoerner/i,
    weightChangePercent: 200,
    sourceDescription: 'FSANZ: grains other than rice, including barley, buckwheat, oats, amaranth, quinoa and wheat, boiled (+200 %)',
    limitations: 'Sammelrichtwert der Quelle für verschiedene Getreidekörner; Sorte und Wasserverhältnis können deutlich abweichen.',
  },
  {
    id: 'fsanz-eggs-boiled',
    label: 'Hühnerei, gekocht',
    method: 'boil',
    match: /(?:^|\\b)(?:ei|eier|huehnerei|huehnereier)(?:\\b|$)/i,
    weightChangePercent: -12,
    sourceDescription: 'FSANZ: chicken eggs, boiled/fried/scrambled (−12 %)',
    limitations: 'Quelle fasst mehrere Zubereitungen zusammen; hier nur für gekochte Hühnereier verwendet.',
  },
  {
    id: 'fsanz-fish-fillets-boiled',
    label: 'Fischfilet, gekocht',
    method: 'boil',
    match: /fischfilet|filet.*fisch|lachsfilet|kabeljaufilet|seelachsfilet|forellenfilet/i,
    weightChangePercent: -16,
    sourceDescription: 'FSANZ: fresh/frozen fin-fish fillets, boiled/poached (−16 %)',
    limitations: 'Nur für frische oder tiefgekühlte Fischfilets; nicht für panierte Produkte oder Fischstäbchen.',
  },
  {
    id: 'fsanz-fish-fillets-steamed',
    label: 'Fischfilet, gedämpft',
    method: 'steam',
    match: /fischfilet|filet.*fisch|lachsfilet|kabeljaufilet|seelachsfilet|forellenfilet/i,
    weightChangePercent: -16,
    sourceDescription: 'FSANZ: fresh/frozen fin-fish fillets, steamed (−16 %)',
    limitations: 'Nur für frische oder tiefgekühlte Fischfilets; nicht für panierte Produkte oder Fischstäbchen.',
  },
  {
    id: 'fsanz-fish-baked',
    label: 'Fisch, gebacken',
    method: 'oven',
    match: /fischfilet|filet.*fisch|lachsfilet|kabeljaufilet|seelachsfilet|forellenfilet/i,
    weightChangePercent: -24,
    sourceDescription: 'FSANZ: fresh/frozen whole fish or fillets, baked/grilled/barbecued (−24 %)',
    limitations: 'Richtwert für frischen oder tiefgekühlten Fisch; Größe und Gargrad beeinflussen das Ergebnis.',
  },
  {
    id: 'fsanz-fish-grilled',
    label: 'Fisch, gegrillt',
    method: 'grill',
    match: /fischfilet|filet.*fisch|lachsfilet|kabeljaufilet|seelachsfilet|forellenfilet/i,
    weightChangePercent: -24,
    sourceDescription: 'FSANZ: fresh/frozen whole fish or fillets, baked/grilled/barbecued (−24 %)',
    limitations: 'Richtwert für frischen oder tiefgekühlten Fisch; Größe und Gargrad beeinflussen das Ergebnis.',
  },
  {
    id: 'fsanz-potatoes-boiled',
    label: 'Kartoffeln, gekocht',
    method: 'boil',
    match: /kartoffel/i,
    weightChangePercent: -2,
    sourceDescription: 'FSANZ: potatoes with or without peel, boiled/steamed (−2 %)',
    limitations: 'Richtwert für Kartoffeln ohne zusätzliche Zutaten; Püree und Gerichte mit Fettzugabe sind nicht abgedeckt.',
  },
  {
    id: 'fsanz-potatoes-steamed',
    label: 'Kartoffeln, gedämpft',
    method: 'steam',
    match: /kartoffel/i,
    weightChangePercent: -2,
    sourceDescription: 'FSANZ: potatoes with or without peel, boiled/steamed (−2 %)',
    limitations: 'Richtwert für Kartoffeln ohne zusätzliche Zutaten; Püree und Gerichte mit Fettzugabe sind nicht abgedeckt.',
  },
  {
    id: 'fsanz-sweet-potato-boiled',
    label: 'Süßkartoffel, gekocht',
    method: 'boil',
    match: /suesskartoffel|batate/i,
    weightChangePercent: 5,
    sourceDescription: 'FSANZ: sweet potato, boiled (+5 %)',
    limitations: 'Richtwert für gekochte Süßkartoffel; Sorte und Wasseraufnahme können abweichen.',
  },
  {
    id: 'fsanz-sweet-potato-steamed',
    label: 'Süßkartoffel, gedämpft',
    method: 'steam',
    match: /suesskartoffel|batate/i,
    weightChangePercent: -5,
    sourceDescription: 'FSANZ: sweet potato, steamed (−5 %)',
    limitations: 'Richtwert für gedämpfte Süßkartoffel; Sorte und Stückgröße können abweichen.',
  },
  {
    id: 'fsanz-sweet-potato-oven',
    label: 'Süßkartoffel, gebacken',
    method: 'oven',
    match: /suesskartoffel|batate/i,
    weightChangePercent: -20,
    sourceDescription: 'FSANZ: sweet potato, fried/baked (−20 %)',
    limitations: 'Richtwert für gebackene Süßkartoffel; Ölzugabe wird dadurch nicht separat bilanziert.',
  },
  {
    id: 'fsanz-root-vegetables-boiled',
    label: 'Wurzelgemüse, gekocht',
    method: 'boil',
    match: /karotte|moehre|pastinake|sellerieknolle|rote bete|rote beete|rettich|ruebe/i,
    weightChangePercent: -8,
    sourceDescription: 'FSANZ: root vegetables other than sweet potato, boiled/baked/stewed (−8 %)',
    limitations: 'Sammelrichtwert für verschiedene Wurzelgemüse; einzelne Sorten können abweichen.',
  },
  {
    id: 'fsanz-root-vegetables-steamed',
    label: 'Wurzelgemüse, gedämpft',
    method: 'steam',
    match: /karotte|moehre|pastinake|sellerieknolle|rote bete|rote beete|rettich|ruebe/i,
    weightChangePercent: -12,
    sourceDescription: 'FSANZ: root vegetables other than sweet potato, steamed/microwaved (−12 %)',
    limitations: 'Sammelrichtwert für verschiedene Wurzelgemüse; einzelne Sorten können abweichen.',
  },
  {
    id: 'fsanz-leafy-vegetables-boiled',
    label: 'Blattgemüse, gekocht',
    method: 'boil',
    match: /spinat|mangold|pak choi|bok choy|gruenkohl|mangold|blattgemuese/i,
    weightChangePercent: -14,
    sourceDescription: 'FSANZ: leafy vegetables, boiled/steamed/stewed (−14 %)',
    limitations: 'Sammelrichtwert für Blattgemüse; ob Kochwasser mitverwendet wird, beeinflusst die tatsächliche Masse.',
  },
  {
    id: 'fsanz-leafy-vegetables-steamed',
    label: 'Blattgemüse, gedämpft',
    method: 'steam',
    match: /spinat|mangold|pak choi|bok choy|gruenkohl|blattgemuese/i,
    weightChangePercent: -14,
    sourceDescription: 'FSANZ: leafy vegetables, boiled/steamed/stewed (−14 %)',
    limitations: 'Sammelrichtwert für Blattgemüse; einzelne Sorten können abweichen.',
  },
  {
    id: 'fsanz-pumpkin-boiled',
    label: 'Kürbis, gekocht',
    method: 'boil',
    match: /kuerbis|butternut|hokkaido/i,
    weightChangePercent: -4,
    sourceDescription: 'FSANZ: pumpkin, boiled (−4 %)',
    limitations: 'Richtwert für Kürbis; Sorte und Stückgröße können abweichen.',
  },
  {
    id: 'fsanz-pumpkin-oven',
    label: 'Kürbis, gebacken',
    method: 'oven',
    match: /kuerbis|butternut|hokkaido/i,
    weightChangePercent: -15,
    sourceDescription: 'FSANZ: pumpkin, baked (−15 %)',
    limitations: 'Richtwert für Kürbis; Sorte, Stückgröße und Ofeneinstellung können abweichen.',
  },
  {
    id: 'fsanz-chicken-pan-fried',
    label: 'Hähnchen, in der Pfanne gebraten',
    method: 'pan_fry',
    match: /haehnchen|hahnchen|huhn|huehnchen|chicken/i,
    weightChangePercent: -31,
    sourceDescription: 'FSANZ: chicken, pan-fried/deep-fried (−31 %)',
    limitations: 'Allgemeiner Hähnchen-Richtwert; Stückgröße, Haut, Gargrad und Fettzugabe verändern den Ertrag.',
  },
  {
    id: 'fsanz-chicken-oven',
    label: 'Hähnchen, gebacken',
    method: 'oven',
    match: /haehnchen|hahnchen|huhn|huehnchen|chicken/i,
    weightChangePercent: -33,
    sourceDescription: 'FSANZ: chicken, roasted/baked (−33 %)',
    limitations: 'Allgemeiner Hähnchen-Richtwert; Stückgröße, Haut, Gargrad und Fettzugabe verändern den Ertrag.',
  },
  {
    id: 'fsanz-chicken-grilled',
    label: 'Hähnchen, gegrillt',
    method: 'grill',
    match: /haehnchen|hahnchen|huhn|huehnchen|chicken/i,
    weightChangePercent: -27,
    sourceDescription: 'FSANZ: chicken, grilled (−27 %)',
    limitations: 'Allgemeiner Hähnchen-Richtwert; Stückgröße, Haut und Gargrad verändern den Ertrag.',
  },
  {
    id: 'fsanz-turkey-pan-fried',
    label: 'Putenbrust, in der Pfanne gebraten',
    method: 'pan_fry',
    match: /pute|putenbrust|truthahn|turkey/i,
    weightChangePercent: -24,
    sourceDescription: 'FSANZ: turkey breast/escalope, pan-fried (−24 %)',
    limitations: 'Gilt für Putenbrust oder Putenschnitzel; nicht für ganze Putenkeulen.',
  },
  {
    id: 'fsanz-pork-steak-pan-fried',
    label: 'Schweinesteak, in der Pfanne gebraten',
    method: 'pan_fry',
    match: /schwein.*(steak|kotelett)|(?:steak|kotelett).*schwein|schweinefilet/i,
    weightChangePercent: -17,
    sourceDescription: 'FSANZ: pork steak, pan-fried (−17 %)',
    limitations: 'Gilt für Schweinesteak; nicht für Hackfleisch oder Schmorgerichte.',
  },
  {
    id: 'fsanz-pork-roast-pan-fried',
    label: 'Schweinefleisch, gebraten',
    method: 'pan_fry',
    match: /schweinebraten|schweinefleisch|schweinenacken|schweineschulter|schweinebauch/i,
    weightChangePercent: -29,
    sourceDescription: 'FSANZ: pork roast/chop/stir-fry strips/diced, roasted/baked/pan-fried/barbecued (−29 %)',
    limitations: 'Sammelrichtwert für bestimmte Schweinefleischstücke; Fettanteil und Zuschnitt beeinflussen den Ertrag.',
  },
  {
    id: 'fsanz-pork-roast-oven',
    label: 'Schweinefleisch, im Ofen gegart',
    method: 'oven',
    match: /schweinebraten|schweinefleisch|schweinenacken|schweineschulter|schweinebauch/i,
    weightChangePercent: -29,
    sourceDescription: 'FSANZ: pork roast/chop/stir-fry strips/diced, roasted/baked/pan-fried/barbecued (−29 %)',
    limitations: 'Sammelrichtwert für bestimmte Schweinefleischstücke; Fettanteil und Zuschnitt beeinflussen den Ertrag.',
  },
  {
    id: 'fsanz-lamb-grilled',
    label: 'Lammfleisch, gegrillt',
    method: 'grill',
    match: /lamm|mutton/i,
    weightChangePercent: -29,
    sourceDescription: 'FSANZ: lamb, grilled (−29 %)',
    limitations: 'Allgemeiner Lamm-Richtwert; Stück und Gargrad beeinflussen den Ertrag.',
  },
  {
    id: 'fsanz-lamb-oven',
    label: 'Lammfleisch, gebacken/gebraten',
    method: 'oven',
    match: /lamm|mutton/i,
    weightChangePercent: -29,
    sourceDescription: 'FSANZ: lamb/mutton, roasted/baked (−29 %)',
    limitations: 'Allgemeiner Lamm-Richtwert; Stück und Gargrad beeinflussen den Ertrag.',
  },
  {
    id: 'fsanz-beef-steak-pan-fried',
    label: 'Rindersteak, medium, in der Pfanne',
    method: 'pan_fry',
    match: /(?:rind(?:er)?|beef).*(?:steak|filet)|(?:steak|filet).*(?:rind(?:er)?|beef)/i,
    weightChangePercent: -29,
    sourceDescription: 'FSANZ: beef steak, medium, pan-fried (−29 %)',
    limitations: 'Gilt als Richtwert für Rindersteak medium; nicht automatisch für Hackfleisch, Schmorgerichte oder durchgebratenes Fleisch.',
  },
];

export function normalizeYieldFoodName(foodName: string) {
  return foodName.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}

export function getExperimentalYieldFactor(foodName: string, method: string) {
  const normalizedName = normalizeYieldFoodName(foodName);
  return experimentalCookingYieldFactors.find((factor) => factor.method === method && factor.match.test(normalizedName)) ?? null;
}

export function estimateCookedWeight(rawWeight: number, weightChangePercent: number) {
  return rawWeight * (1 + weightChangePercent / 100);
}
