/** index.js
 *  This file contains router configuration for the application
 *  Author: Charlotte Soeurng
 *  Last Modified: 2026-05-28
 */

import { createRouter, createWebHistory } from 'vue-router'
import HomeView from '../views/HomeView.vue'
import LoginView from '../views/LoginView.vue'
import SignupView from '../views/SignupView.vue'
import DemoView from '../views/DemoView.vue'
import CalculatorView from '@/views/CalculatorView.vue'

const routes = [
    {
        path: '/',
        name: 'Home',
        components: {
            default: DemoView
        }
    },
    {
        path: '/login',
        name: 'Login',
        component: LoginView
    },
    {
        path: '/signup',
        name: 'Signup',
        component: SignupView
    },
    {
        path: '/demo',
        name: 'Demo',
        component: DemoView
    },
    {
        path: '/calculator',
        name: 'Calculator',
        component: CalculatorView
    }
]

const router = createRouter({
    history: createWebHistory(),
    routes
})

export default router