export type MealType = 'Frühstück' | 'Mittagessen' | 'Abendessen' | 'Snack'

export interface Nutrition {
  kcal: number
  carbohydrates: number
  sugar: number
  fiber: number
  protein: number
  fat: number
}

export interface Meal {
  id: string
  name: string
  eatenAt?: string
  mealType?: string
  time: string
  type: MealType
  nutrition: Nutrition
  items?: { name: string; amount: number; unit: 'g' | 'ml' }[]
}
