<script setup>
/** DemoView.vue
 *  This file contains the demo for foodscale
 *  Author: Charlotte Soeurng
 *  Last Modified: 2026-07-28
 */
import { ref } from 'vue'

const calories = ref('')
const protein = ref('')
const meals = ref('')
const ingredients = ref([
    { name: '', amount: '', unit: 'g', calPer100g: null, proteinPer100g: null, timing: 'meal', searchResults: [], searching: false }
])
const result = ref(null)

/**
 * Unit conversion to grams
 */
const unitToGrams = {
    g: 1,
    lb: 453.592,
    oz: 28.3495,
    cup: 240,
    tbsp: 15,
    scoop: 30
}

const searchTimers = {}

/**
 * Get nutrient value for food item by nutrient ID
 * @param food Food item
 * @param id NutrientID for food item
 * @returns Nutrient value or 0 if not found
 */
const nutrient = (food, id) => food.foodNutrients?.find(n => n.nutrientId === id)?.value ?? 0

/**
 * Search function for food item
 * @param food Food item
 * @param n Index for food item in ingredient list
 */
async function searchFood(food, n) {
    const query = food.name.trim()
    food.calPer100g = null
    food.proteinPer100g = null
    food.searchResults = []

    if (query.length < 2) {
        return
    }

    clearTimeout(searchTimers[n])
    /**
     * Delay search by 50ms to avoid excessive API calls while typing
     */
    searchTimers[n] = setTimeout(async () => {
        food.searching = true
        try {
            const key = import.meta.env.VITE_USDA_API_KEY
            const url = `https://api.nal.usda.gov/fdc/v1/foods/search?query=${encodeURIComponent(query)}&api_key=${key}&pageSize=20&dataType=SR%20Legacy,Foundation`
            const res = await fetch(url)
            const data = await res.json()
            food.searchResults = (data.foods || []).map(food => {
                const calories = nutrient(food, 1008) || nutrient(food, 2047) || nutrient(food, 2048) // kcal, fallbacks for incomplete entries
                const protein = nutrient(food, 1003) // usda nutrient id for protein
                return {
                    name: food.description, // Read description from API
                    calPer100g: Math.round(calories),
                    proteinPer100g: Math.round(protein * 10) / 10 
                }
            })
        } catch {
            food.searchResults = []
        }
        food.searching = false
    }, 50)
}

/**
 * Select food item from search result
 * @param n Index for food item in ingredient list
 * @param food Selected food item
 */
function selectFood(n, food) {
    n.name = food.name
    n.calPer100g = food.calPer100g
    n.proteinPer100g = food.proteinPer100g
    n.searchResults = []
}

/**
 * Add new ingredient row
 */
function addIngredient() {
    ingredients.value.push({ name: '', amount: '', unit: 'g', calPer100g: null, proteinPer100g: null, timing: 'meal', searchResults: [], searching: false })
}

/**
 * Remove ingredient row
 * @param index Index of ingredient to remove
 */
function removeIngredient(n) {
    ingredients.value.splice(n, 1)
}

/**
 * Greedily fill the calorie budget in protein-density order.
 * reverse=false → most protein-dense first (maximizes protein)
 * reverse=true  → least protein-dense first (minimizes protein)
 * Both variants hit the calorie goal exactly (assuming enough food is available).
 */
function greedyFill(items, calorieGoal, reverse) {
    const n = items.length
    const grams = new Array(n).fill(0)
    let budgetLeft = calorieGoal
    const order = reverse
        ? Array.from({ length: n }, (_, i) => n - 1 - i)
        : Array.from({ length: n }, (_, i) => i)
    for (const i of order) {
        if (budgetLeft <= 0) break
        const usedCal = Math.min(items[i].maxGrams * items[i].calPer100g / 100, budgetLeft)
        grams[i] = items[i].calPer100g > 0 ? usedCal * 100 / items[i].calPer100g : 0
        budgetLeft -= usedCal
    }
    return grams
}

/**
 * Calculate meal plan based on user input.
 * Computes a max-protein plan and a min-protein plan (both at exactly calorie goal),
 * then binary searches a blend ratio t ∈ [0,1] so the blended plan hits the protein goal.
 * Blending two calorie-exact plans always stays calorie-exact, so both goals are met.
 */
function calculate() {
    const numMeals = parseInt(meals.value)
    const calorieGoal = parseFloat(calories.value)
    const proteinGoal = parseFloat(protein.value)
    if (!numMeals || !calorieGoal || !proteinGoal) return

    const valid = ingredients.value.filter(
        i => i.name && i.amount && i.calPer100g != null && i.proteinPer100g != null
    )
    if (valid.length === 0) return

    const items = valid.map(i => ({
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

    let finalGrams
    if (proteinGoal >= maxP) {
        finalGrams = maxG   // goal above max achievable — use max protein plan
    } else if (proteinGoal <= minP) {
        finalGrams = minG   // goal below min achievable — use min protein plan
    } else {
        // Binary search on blend ratio: t=1 → maxP, t=0 → minP
        let lo = 0, hi = 1
        for (let iter = 0; iter < 60; iter++) {
            const mid = (lo + hi) / 2
            proteinOf(blend(maxG, minG, mid)) < proteinGoal ? lo = mid : hi = mid
        }
        finalGrams = blend(maxG, minG, (lo + hi) / 2)
    }

    const results = items.map((item, i) => ({
        name: item.name,
        timing: item.timing,
        grams: finalGrams[i],
        cal: finalGrams[i] * item.calPer100g / 100,
        protein: finalGrams[i] * item.proteinPer100g / 100
    }))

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

    result.value = {
        mealPlan,
        eodPlan,
        mealCalPerMeal: Math.round(mealCalPerMeal),
        mealProteinPerMeal: Math.round(mealProteinPerMeal * 10) / 10,
        totalCal: Math.round(totalCalDisplay),
        totalProtein: Math.round(totalProteinDisplay * 10) / 10,
        calDiff: Math.round(totalCalDisplay - calorieGoal),
        proteinDiff: Math.round((totalProteinDisplay - proteinGoal) * 10) / 10
    }
}
</script>

<template>
    <div class="demo">
        <div class="demo-content">
            <section class="inputs">
                <div class="input-section">
                    <span>Goals</span>
                    <div class="fields">
                        <div class="field">
                            <label>Calories</label>
                            <input v-model="calories" type="number" placeholder="2000" />
                        </div>
                        <div class="field">
                            <label>Protein (g)</label>
                            <input v-model="protein" type="number" placeholder="150" />
                        </div>
                        <div class="field">
                            <label>Remaining meals</label>
                            <input v-model="meals" type="number" placeholder="3" />
                        </div>
                    </div>
                </div>

                <div class="input-section">
                    <span>Ingredients</span>
                    <div class="ingredient-header">
                        <span>Food</span>
                    </div>
                    <div class="ingredient-row" v-for="(ingredient, index) in ingredients" :key="index">
                        <div class="search-wrapper">
                            <input
                                v-model="ingredient.name"
                                @input="searchFood(ingredient, index)"
                                type="text"
                                placeholder="Search food..."
                                :class="{ resolved: ingredient.calPer100g != null }"
                                autocomplete="off"
                            />
                            <span class="search-status" v-if="ingredient.searching">searching…</span>
                            <span class="resolved-tag" v-else-if="ingredient.calPer100g != null">
                                {{ ingredient.calPer100g }} cal · {{ ingredient.proteinPer100g }}g prot / 100g
                            </span>
                            <div class="search-dropdown" v-if="ingredient.searchResults.length">
                                <div
                                    v-for="food in ingredient.searchResults"
                                    :key="food.name"
                                    class="search-result"
                                    @mousedown.prevent="selectFood(ingredient, food)"
                                >
                                    <span class="result-name">{{ food.name }}</span>
                                    <span class="result-macros">{{ food.calPer100g }} cal · {{ food.proteinPer100g }}g protein</span>
                                </div>
                            </div>
                        </div>
                        <input v-model="ingredient.amount" type="number" placeholder="500" />
                        <select v-model="ingredient.unit">
                            <option>g</option>
                            <option>lb</option>
                            <option>oz</option>
                            <option>cup</option>
                            <option>tbsp</option>
                            <option>scoop</option>
                        </select>
                        <button
                            class="timing-btn"
                            :class="{ eod: ingredient.timing === 'eod' }"
                            @click="ingredient.timing = ingredient.timing === 'meal' ? 'eod' : 'meal'"
                        >{{ ingredient.timing === 'meal' ? 'per meal' : 'end of day' }}</button>
                        <button @click="removeIngredient(index)" class="remove-btn" v-if="ingredients.length > 1">✕</button>
                    </div>
                    <button @click="addIngredient" class="add-btn">+ Add ingredient</button>
                </div>

                <button @click="calculate" class="calculate-btn">Calculate</button>
            </section>

            <section class="output">
                <span>Your Plan</span>
                <div v-if="result">
                    <div v-if="result.mealPlan.length">
                        <p class="output-label">Per meal ×{{ meals }}</p>
                        <div v-for="item in result.mealPlan" :key="item.name" class="output-row">
                            <span class="output-name">{{ item.name }}</span>
                            <span class="output-amount">{{ item.gramsPerMeal }}g</span>
                            <span class="output-macros">{{ item.calPerMeal }} cal · {{ item.proteinPerMeal }}g protein</span>
                        </div>
                        <p class="output-subtotal">{{ result.mealCalPerMeal }} cal · {{ result.mealProteinPerMeal }}g protein per meal</p>
                    </div>

                    <div v-if="result.eodPlan.length" class="output-eod">
                        <p class="output-label">End of day</p>
                        <div v-for="item in result.eodPlan" :key="item.name" class="output-row">
                            <span class="output-name">{{ item.name }}</span>
                            <span class="output-amount">{{ item.grams }}g</span>
                            <span class="output-macros">{{ item.cal }} cal · {{ item.protein }}g protein</span>
                        </div>
                    </div>

                    <div class="output-totals">
                        <p>{{ result.totalCal }} cal · {{ result.totalProtein }}g protein total</p>
                        <p class="output-diff" :class="{ over: result.calDiff > 0, under: result.calDiff < 0 }">
                            {{ result.calDiff > 0 ? '+' : '' }}{{ result.calDiff }} cal vs goal
                        </p>
                        <p class="output-diff" :class="{ over: result.proteinDiff > 0, under: result.proteinDiff < 0 }">
                            {{ result.proteinDiff > 0 ? '+' : '' }}{{ result.proteinDiff }}g protein vs goal
                        </p>
                    </div>
                </div>
                <p v-else class="output-placeholder">Enter your goals and ingredients to see your plan.</p>
            </section>
        </div>
    </div>
</template>

<style scoped>
    .demo {
        margin-top: 3rem;
        min-height: calc(100vh - 3rem);
    }
    .demo-content {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: var(--space-m);
        padding: var(--space-sm);
    }
    .input-section {
        margin-bottom: var(--space-sm);
        border-left: var(--border) solid var(--gray);
        padding-left: 1rem;
    }
    .input-section > span {
        font-size: var(--hero-size-sm);
        font-weight: var(--bold-black);
        display: block;
        padding: var(--space-sm) 0 0.5rem 0;
    }
    .fields {
        display: flex;
        gap: var(--space-sm);
        flex-wrap: wrap;
    }
    .field {
        display: flex;
        flex-direction: column;
        gap: 0.25rem;
    }
    label {
        font-size: var(--smaller-size);
        font-weight: var(--bold);
    }
    input, select {
        font-family: 'playfair display', serif;
        font-size: var(--smaller-size);
        font-weight: var(--bold);
        border: var(--border) solid var(--gray);
        background: transparent;
        padding: 0.4rem 0.6rem;
        color: var(--gray);
        outline: none;
        width: 100%;
        box-sizing: border-box;
        text-align: left;
        line-height: 1.2;
    }
    select {
        appearance: none;
        -webkit-appearance: none;
        background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6' viewBox='0 0 10 6'%3E%3Cpath d='M0 0l5 5 5-5' fill='none' stroke='%23393e46' stroke-width='1.5'/%3E%3C%2Fsvg%3E");
        background-repeat: no-repeat;
        background-position: right 0.6rem center;
        padding-right: 1.8rem;
    }
    input:focus, select:focus {
        border-color: var(--green);
    }
    input.resolved {
        border-color: var(--green);
    }
    .ingredient-header {
        display: grid;
        grid-template-columns: 3fr 1fr 1fr auto;
        gap: 0.5rem;
        margin-bottom: 0.25rem;
    }
    .ingredient-header span {
        font-size: var(--smaller-size);
        font-weight: var(--bold-black);
    }
    .ingredient-row {
        display: grid;
        grid-template-columns: 3fr 1fr 1fr auto auto;
        gap: 0.5rem;
        align-items: start;
        margin-bottom: 0.5rem;
    }
    .timing-btn {
        background: none;
        border: var(--border) solid var(--gray);
        color: var(--gray);
        font-family: 'playfair display', serif;
        font-size: var(--smaller-size);
        font-weight: var(--bold);
        cursor: pointer;
        padding: 0.4rem 0.6rem;
        white-space: nowrap;
        align-self: start;
        text-align: left;
        box-sizing: border-box;
        width: 100%;
        line-height: 1.2;
    }
    .timing-btn.eod {
        border-color: var(--orange);
        color: var(--orange);
    }
    .timing-btn:hover { border-color: var(--green); color: var(--green); }
    .search-wrapper {
        position: relative;
    }
    .search-status {
        display: block;
        font-size: calc(var(--smaller-size) * 0.85);
        font-style: italic;
        color: var(--gray);
        margin-top: 0.2rem;
    }
    .resolved-tag {
        display: block;
        font-size: calc(var(--smaller-size) * 0.85);
        color: var(--green);
        margin-top: 0.2rem;
        font-weight: var(--bold);
    }
    .search-dropdown {
        position: absolute;
        top: 100%;
        left: 0;
        right: 0;
        background: var(--white);
        border: var(--border) solid var(--gray);
        border-top: none;
        z-index: 200;
        max-height: 14rem;
        overflow-y: auto;
    }
    .search-result {
        padding: 0.4rem 0.6rem;
        cursor: pointer;
        display: flex;
        flex-direction: column;
        gap: 0.1rem;
        border-bottom: var(--border) solid var(--white-hover);
    }
    .search-result:last-child { border-bottom: none; }
    .search-result:hover { background: var(--white-hover); }
    .result-name {
        font-size: var(--smaller-size);
        font-weight: var(--bold);
        color: var(--gray);
    }
    .result-macros {
        font-size: calc(var(--smaller-size) * 0.85);
        color: var(--gray);
    }
    .remove-btn {
        background: none;
        border: none;
        color: var(--gray);
        cursor: pointer;
        font-size: var(--smaller-size);
        padding: 0.4rem 0.25rem;
        align-self: start;
    }
    .remove-btn:hover { color: var(--orange); }
    .add-btn {
        background: none;
        border: none;
        color: var(--green);
        font-family: 'playfair display', serif;
        font-size: var(--smaller-size);
        font-weight: var(--bold);
        cursor: pointer;
        padding: 0;
        margin-top: 0.25rem;
    }
    .add-btn:hover { color: var(--gray); }
    .calculate-btn {
        background: var(--gray);
        color: var(--white);
        border: none;
        font-family: 'playfair display', serif;
        font-size: var(--medium-size);
        font-weight: var(--bold-black);
        padding: 0.75rem var(--space-sm);
        cursor: pointer;
        width: 100%;
        text-transform: lowercase;
        margin-top: var(--space-sm);
    }
    .calculate-btn:hover { background: var(--green); }
    .output {
        border-left: var(--border) solid var(--gray);
        padding-left: 1rem;
    }
    .output > span {
        font-size: var(--hero-size-sm);
        font-weight: var(--bold-black);
        display: block;
        padding: var(--space-sm) 0 0.5rem 0;
    }
    .output-placeholder {
        font-size: var(--smaller-size);
        font-style: italic;
        color: var(--gray);
        margin: 0;
    }
    .output-label {
        font-size: var(--smaller-size);
        font-weight: var(--bold-black);
        margin: 0 0 0.5rem 0;
    }
    .output-row {
        display: grid;
        grid-template-columns: 2fr 1fr 2fr;
        gap: 0.5rem;
        font-size: var(--smaller-size);
        margin-bottom: 0.25rem;
    }
    .output-name { font-weight: var(--bold); }
    .output-amount { font-weight: var(--bold-black); }
    .output-macros { color: var(--gray); }
    .output-subtotal {
        font-size: calc(var(--smaller-size) * 0.9);
        color: var(--gray);
        margin: 0.25rem 0 0 0;
        font-style: italic;
    }
    .output-eod {
        margin-top: var(--space-sm);
    }
    .output-totals {
        border-top: var(--border) solid var(--gray);
        padding-top: 0.5rem;
        margin-top: var(--space-sm);
        font-size: var(--smaller-size);
    }
    .output-totals p { margin: 0.25rem 0; font-weight: var(--bold-black); }
    .over { color: var(--green); }
    .under { color: var(--orange); }
    @media (max-width: 1100px) {
        .demo-content { grid-template-columns: 1fr; }
        .fields { flex-direction: column; }
        .ingredient-header { grid-template-columns: 3fr 1fr 1fr auto; }
        .ingredient-row { grid-template-columns: 3fr 1fr 1fr auto auto; }
    }
</style>
