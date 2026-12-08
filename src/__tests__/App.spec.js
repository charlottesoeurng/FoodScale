import { describe, it, expect } from 'vitest'

import { mount } from '@vue/test-utils'
import { createRouter, createMemoryHistory } from 'vue-router'
import App from '../App.vue'
import DemoView from '../views/DemoView.vue'

// Only the demo route: the full router pulls in HomeView, whose images can't load in jsdom
const router = createRouter({
  history: createMemoryHistory(),
  routes: [{ path: '/', component: DemoView }]
})

describe('App', () => {
  it('renders the nav bar and the demo on the home page', async () => {
    router.push('/')
    await router.isReady()
    const wrapper = mount(App, { global: { plugins: [router] } })
    expect(wrapper.find('nav').text()).toContain('FoodScale')
    expect(wrapper.find('.calculate-btn').exists()).toBe(true)
  })

  it('shows what is missing when calculating with empty goals', async () => {
    router.push('/')
    await router.isReady()
    const wrapper = mount(App, { global: { plugins: [router] } })
    await wrapper.find('.calculate-btn').trigger('click')
    expect(wrapper.find('.output-error').text()).toBe('Enter your calories, protein, and remaining meals.')
  })
})
