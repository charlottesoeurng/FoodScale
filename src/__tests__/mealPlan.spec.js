import { describe, it, expect } from 'vitest'
import { greedyFill, planGrams, buildMealPlan, unitToGrams } from '../utils/mealPlan'

// USDA-style values per 100g
const chicken = { name: 'chicken', timing: 'meal', amount: '1000', unit: 'g', calPer100g: 165, proteinPer100g: 31 }
const rice = { name: 'rice', timing: 'meal', amount: '2000', unit: 'g', calPer100g: 130, proteinPer100g: 2.7 }
const shake = { name: 'shake', timing: 'eod', amount: '3', unit: 'scoop', calPer100g: 400, proteinPer100g: 80 }

const sum = (plan, key) => plan.reduce((s, i) => s + i[key], 0)
const byName = (plan, name) => plan.find(i => i.name === name)

describe('greedyFill', () => {
    const items = [
        { maxGrams: 500, calPer100g: 165, proteinPer100g: 31 },
        { maxGrams: 1000, calPer100g: 130, proteinPer100g: 2.7 }
    ]

    it('fills from the first item when not reversed', () => {
        const grams = greedyFill(items, 1000, false)
        expect(grams[0]).toBe(500)          // all 825 cal of chicken
        expect(grams[1]).toBeCloseTo(134.6, 1) // remaining 175 cal of rice
    })

    it('fills from the last item when reversed', () => {
        const grams = greedyFill(items, 1000, true)
        expect(grams[0]).toBe(0)
        expect(grams[1]).toBeCloseTo(769.2, 1) // 1000 cal of rice alone
    })

    it('stops at the food available when the calorie goal is too high', () => {
        expect(greedyFill(items, 100000, false)).toEqual([500, 1000])
    })

    it('gives zero grams to a zero-calorie food', () => {
        const grams = greedyFill([{ maxGrams: 300, calPer100g: 0, proteinPer100g: 0 }], 500, false)
        expect(grams).toEqual([0])
    })
})

describe('planGrams', () => {
    it('hits both the calorie and protein goals when they are achievable', () => {
        const plan = planGrams([chicken, rice], 2000, 150)
        expect(sum(plan, 'cal')).toBeCloseTo(2000)
        expect(sum(plan, 'protein')).toBeCloseTo(150)
    })

    it('sorts ingredients by protein density, highest first', () => {
        const plan = planGrams([rice, chicken], 2000, 150)
        expect(plan.map(i => i.name)).toEqual(['chicken', 'rice'])
    })

    it('uses the max-protein plan when the protein goal is too high', () => {
        const plan = planGrams([chicken, rice], 2000, 1000)
        expect(byName(plan, 'chicken').grams).toBe(1000) // all the chicken
        expect(sum(plan, 'cal')).toBeCloseTo(2000)
        expect(sum(plan, 'protein')).toBeLessThan(1000)
    })

    it('uses the min-protein plan when the protein goal is too low', () => {
        const plan = planGrams([chicken, rice], 1000, 1)
        expect(byName(plan, 'chicken').grams).toBe(0)
        expect(sum(plan, 'cal')).toBeCloseTo(1000)
    })

    it('uses all the food when there is not enough to hit the calorie goal', () => {
        const plan = planGrams([chicken, rice], 100000, 150)
        expect(byName(plan, 'chicken').grams).toBe(1000)
        expect(byName(plan, 'rice').grams).toBe(2000)
    })

    it('falls back to the min-protein plan when the cheapest way to hit calories still overshoots protein', () => {
        // Only 1000g rice: even the min plan needs ~424g chicken, giving ~158.5g protein
        const plan = planGrams([chicken, { ...rice, amount: '1000' }], 2000, 150)
        expect(byName(plan, 'rice').grams).toBe(1000)
        expect(sum(plan, 'cal')).toBeCloseTo(2000)
        expect(sum(plan, 'protein')).toBeCloseTo(158.5, 1)
    })

    it('never uses more of a food than was entered', () => {
        const small = { ...chicken, amount: '200' }
        const plan = planGrams([small, rice], 2000, 150)
        expect(byName(plan, 'chicken').grams).toBeLessThanOrEqual(200 + 1e-9)
    })

    it('converts units to grams', () => {
        const lb = { ...chicken, amount: '1', unit: 'lb' }
        const plan = planGrams([lb], 100000, 1000)
        expect(plan[0].grams).toBeCloseTo(unitToGrams.lb)
    })
})

describe('buildMealPlan', () => {
    it('splits per-meal items across meals and keeps end-of-day items whole', () => {
        const result = buildMealPlan([chicken, rice, shake], 2000, 150, 3)
        expect(result.mealPlan.map(i => i.name)).toEqual(['chicken', 'rice'])
        expect(result.eodPlan.map(i => i.name)).toEqual(['shake'])

        const plan = planGrams([chicken, rice, shake], 2000, 150)
        expect(byName(result.mealPlan, 'rice').gramsPerMeal).toBe(Math.round(byName(plan, 'rice').grams / 3))
        expect(byName(result.eodPlan, 'shake').grams).toBe(Math.round(byName(plan, 'shake').grams))
    })

    it('reports totals within rounding of the goals', () => {
        const result = buildMealPlan([chicken, rice], 2000, 150, 3)
        expect(Math.abs(result.calDiff)).toBeLessThanOrEqual(3)
        expect(Math.abs(result.proteinDiff)).toBeLessThanOrEqual(0.3)
        expect(result.totalCal).toBe(result.mealCalPerMeal * 3)
    })

    it('reports a shortfall when the goals cannot be reached', () => {
        const result = buildMealPlan([{ ...rice, amount: '100' }], 2000, 150, 2)
        expect(result.calDiff).toBe(130 - 2000)
        expect(result.proteinDiff).toBeLessThan(0)
    })
})
