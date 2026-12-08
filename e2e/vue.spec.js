import { test, expect } from '@playwright/test'

// See here how to get started:
// https://playwright.dev/docs/intro
test('visits the demo page', async ({ page }) => {
  await page.goto('/demo')
  await expect(page.locator('nav')).toContainText('FoodScale')
  await expect(page.getByRole('button', { name: 'Calculate' })).toBeVisible()
})

test('explains what is missing instead of showing a blank plan', async ({ page }) => {
  await page.goto('/demo')
  await page.getByRole('button', { name: 'Calculate' }).click()
  await expect(page.locator('.output-error')).toHaveText('Enter your calories, protein, and remaining meals.')
})
