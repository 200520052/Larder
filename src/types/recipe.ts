export interface RecipeIngredient {
  item: string;
  amount: string;
  source: 'leftover' | 'pantry' | 'optional';
}

export interface RecipeStep {
  stepNumber: number;
  instruction: string;
  durationMinutes?: number;
}

export interface Recipe {
  id: string;
  title: string;
  summary: string;
  prepMinutes: number;
  cookMinutes: number;
  servings: number;
  method: string;
  usedLeftoversCount: number;
  usedLeftovers: string[];
  ingredients: RecipeIngredient[];
  steps: RecipeStep[];
  wasteSavingTip: string;
  storageNote: string;
}

export type CuisineStyle =
  | 'any'
  | 'pan-african'
  | 'east-african'
  | 'west-african'
  | 'north-african'
  | 'southern-african';

export interface GenerateRecipesRequest {
  ingredients: string[];
  cookTime: 'any' | '15' | '30' | '45';
  mealType: 'any' | 'breakfast' | 'lunch' | 'dinner' | 'snack';
  dietary: 'none' | 'vegetarian' | 'vegan' | 'gluten-free' | 'dairy-free';
  cuisineStyle?: CuisineStyle;
  servings: number;
  pantryStaples: boolean;
}

export interface AdaptRecipeRequest {
  recipe: Recipe;
  adaptation: string;
  availableLeftovers: string[];
}

export interface IngredientSubstitute {
  substitute: string;
  ratio: string;
  note: string;
}

export interface MealPlanSlot {
  title: string;
  summary: string;
  usesIngredients: string[];
  prepMinutes: number;
}

export interface MealPlanDay {
  dayLabel: string;
  lunch: MealPlanSlot;
  dinner: MealPlanSlot;
}

export interface WeeklyMealPlan {
  prepStrategy: string;
  days: MealPlanDay[];
  shoppingExtras: string[];
}

export interface CookLogEntry {
  logId: string;
  recipeTitle: string;
  leftoversUsedCount: number;
  estimatedGramsSaved: number;
  estimatedDollarsSaved: number;
  cookedAtMs: number;
}

export interface ShoppingListItem {
  itemId: string;
  item: string;
  amount: string;
  recipeTitle: string;
  checked: boolean;
}
