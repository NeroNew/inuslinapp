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
  method: 'boil' | 'pan_fry';
  match: RegExp;
  weightChangePercent: number;
  sourceDescription: string;
  limitations: string;
};

export const experimentalCookingYieldFactors: ExperimentalYieldFactor[] = [
  {
    id: 'fsanz-dried-pasta-boiled',
    label: 'Trockene Teigwaren, gekocht',
    method: 'boil',
    match: /nudel|teigwaren|spaghetti|penne|macaroni|fusilli|tagliatelle/i,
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
    id: 'fsanz-chicken-pan-fried',
    label: 'Hähnchen, in der Pfanne gebraten',
    method: 'pan_fry',
    match: /haehnchen|hahnchen|huhn|huehnchen|chicken/i,
    weightChangePercent: -31,
    sourceDescription: 'FSANZ: chicken, pan-fried/deep-fried (−31 %)',
    limitations: 'Allgemeiner Hähnchen-Richtwert; Stückgröße, Haut, Gargrad und Fettzugabe verändern den Ertrag.',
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
  return foodName.normalize('NFD').replace(/[\\u0300-\\u036f]/g, '').toLowerCase();
}

export function getExperimentalYieldFactor(foodName: string, method: string) {
  const normalizedName = normalizeYieldFoodName(foodName);
  return experimentalCookingYieldFactors.find((factor) => factor.method === method && factor.match.test(normalizedName)) ?? null;
}

export function estimateCookedWeight(rawWeight: number, weightChangePercent: number) {
  return rawWeight * (1 + weightChangePercent / 100);
}
