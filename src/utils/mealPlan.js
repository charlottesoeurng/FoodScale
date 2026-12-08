/** mealPlan.js
 *  Algorithm for foodscale
 *  Author: Charlotte Soeurng
 *  Last Modified: 2026-10-26
 */

/**
 * Unit conversion to grams
 */
export const unitToGrams = {
    g: 1,
    lb: 453.592,
    oz: 28.3495,
    cup: 240,
    tbsp: 15,
    scoop: 30
}

/**
 * Greedily fill the calorie budget in protein-density order.
 * reverse=false → most protein-dense first (maximizes protein)
 * reverse=true  → least protein-dense first (minimizes protein)
 * Both variants hit the calorie goal exactly (assuming enough food is available).
 */
export function greedyFill(items, calorieGoal, reverse) {
    const n = items.length
    const grams = new Array(n).fill(0)
    let budgetLeft = calorieGoal
    for (let k = 0; k < n; k++) {
        const i = reverse ? n - 1 - k : k
        if (budgetLeft <= 0) break
        const usedCal = Math.min(items[i].maxGrams * items[i].calPer100g / 100, budgetLeft)
        grams[i] = items[i].calPer100g > 0 ? usedCal * 100 / items[i].calPer100g : 0
        budgetLeft -= usedCal
    }
    return grams
}

/**
 * Work out how many grams of each ingredient to eat for the day.
 * Computes a max-protein plan and a min-protein plan (both at exactly calorie goal),
 * then solves for the blend ratio t ∈ [0,1] so the blended plan hits the protein goal.
 * Blending two calorie-exact plans always stays calorie-exact, so both goals are met.
 * @param ingredients Ingredients with name, timing, amount, unit, calPer100g, proteinPer100g
 * @param calorieGoal Calories to eat
 * @param proteinGoal Protein (g) to eat
 * @returns Ingredients sorted by protein density, with unrounded grams, cal and protein
 */
export function planGrams(ingredients, calorieGoal, proteinGoal) {
    const items = ingredients.map(i => ({
        name: i.name,
        timing: i.timing,
        maxGrams: parseFloat(i.amount) * unitToGrams[i.unit],
        calPer100g: i.calPer100g,
        proteinPer100g: i.proteinPer100g
    })).sort((a, b) => (b.proteinPer100g / (b.calPer100g || 0.001)) - (a.proteinPer100g / (a.calPer100g || 0.001)))

    const proteinOf = g => items.reduce((sum, item, i) => sum + g[i] * item.proteinPer100g / 100, 0)
    const blend = (a, b, t) => a.map((_, i) => t * a[i] + (1 - t) * b[i])

    const maxG = greedyFill(items, calorieGoal, false)  // most protein-dense first
    const minG = greedyFill(items, calorieGoal, true)   // least protein-dense first (e.g. rice)
    const maxP = proteinOf(maxG)
    const minP = proteinOf(minG)

    // Protein is linear in blend ratio t (t=1 → maxP, t=0 → minP), so solve directly.
    // Goals outside [minP, maxP] fall back to the max or min protein plan.
    const t = proteinGoal >= maxP ? 1
        : proteinGoal <= minP ? 0
        : (proteinGoal - minP) / (maxP - minP)
    const finalGrams = blend(maxG, minG, t)

    return items.map((item, i) => ({
        name: item.name,
        timing: item.timing,
        grams: finalGrams[i],
        cal: finalGrams[i] * item.calPer100g / 100,
        protein: finalGrams[i] * item.proteinPer100g / 100
    }))
}

/**
 * Build the displayed meal plan: per-meal items split across meals, end-of-day items as totals.
 * @param ingredients Ingredients with name, timing, amount, unit, calPer100g, proteinPer100g
 * @param calorieGoal Calories to eat
 * @param proteinGoal Protein (g) to eat
 * @param numMeals Remaining meals
 * @returns Rounded plan and totals vs goal
 */
export function buildMealPlan(ingredients, calorieGoal, proteinGoal, numMeals) {
    const results = planGrams(ingredients, calorieGoal, proteinGoal)

    const mealItems = results.filter(i => i.timing === 'meal')
    const eodItems = results.filter(i => i.timing === 'eod')

    const mealPlan = mealItems.map(i => ({
        name: i.name,
        gramsPerMeal: Math.round(i.grams / numMeals),
        calPerMeal: Math.round(i.cal / numMeals),
        proteinPerMeal: Math.round(i.protein / numMeals * 10) / 10
    }))

    const eodPlan = eodItems.map(i => ({
        name: i.name,
        grams: Math.round(i.grams),
        cal: Math.round(i.cal),
        protein: Math.round(i.protein * 10) / 10
    }))

    const mealCalPerMeal = mealPlan.reduce((sum, i) => sum + i.calPerMeal, 0)
    const mealProteinPerMeal = mealPlan.reduce((sum, i) => sum + i.proteinPerMeal, 0)
    const eodCalTotal = eodPlan.reduce((sum, i) => sum + i.cal, 0)
    const eodProteinTotal = eodPlan.reduce((sum, i) => sum + i.protein, 0)
    const totalCalDisplay = mealCalPerMeal * numMeals + eodCalTotal
    const totalProteinDisplay = mealProteinPerMeal * numMeals + eodProteinTotal

    return {
        mealPlan,
        eodPlan,
        mealCalPerMeal,
        mealProteinPerMeal: Math.round(mealProteinPerMeal * 10) / 10,
        totalCal: totalCalDisplay,
        totalProtein: Math.round(totalProteinDisplay * 10) / 10,
        calDiff: Math.round(totalCalDisplay - calorieGoal),
        proteinDiff: Math.round((totalProteinDisplay - proteinGoal) * 10) / 10
    }
}
