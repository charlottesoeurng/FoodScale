<script setup>
/** NavBar.vue
    This component contains the navigation bar
    Author: Charlotte Soeurng
    Last Modified: 2026-05-28
 */
// import { ref, computed } from 'vue';
// import { useRoute } from 'vue-router';
// const route = useRoute();

// const isOpen = ref(false);
</script>

<template>
    <nav class="navBar">
        <RouterLink to="/" class="logo">FoodScale</RouterLink>
        <!-- <button @click="isOpen = !isOpen" class="hamburger">
            <p></p>
            <p></p>
            <p></p>
        </button>
        <div class="navLinks" :class="{open: isOpen}">
            <ul class="navList">
                <li><RouterLink to="/calculator" class="menuBtn">Calculator</RouterLink></li>
                <li><RouterLink to="/login" class="menuBtn">Login</RouterLink></li>
            </ul>
        </div> -->
    </nav>
</template>

<style scoped>
    .navBar {
        position: fixed;
        right: 0;
        left: 0;
        top: 0;
        display: flex;
        height: 3rem;
        padding: 0 var(--space-sm);
        background-color: var(--white);
        align-items: center;
        justify-content: space-between;
        z-index: 100;
        /*border-bottom: var(--border) solid var(--gray); */
    }
    .logo {
        font-size: var(--logo-size);
        font-weight: var(--bold-black);
        text-transform: lowercase;
        text-decoration: none;
        color: var(--green);
    }
    .navLinks .navList {
        display: flex;
        list-style: none;
        gap: var(--space-sm);
        text-transform: lowercase;
        padding: 0;
        margin: 0;
    }
    .menuBtn {
        text-decoration: none;
        color: var(--gray);
    }
    .menuBtn:hover {
        color: var(--gray-hover)
    }
    .hamburger {
        display: none;
    }
    @media (max-width: 1100px)  {
        .hamburger {
            display: block;
            border: none;
            padding: 0;
        }
        .hamburger p {
            text-align: right;
            height: 3.5px;
            background-color: var(--gray);
            margin: 4px 0;
            text-align: right;
            width: 1.75rem;
        }
        .hamburger:hover p {
            background-color: var(--gray-hover);
        }
        .hamburger img {
            width: var(--logo-size);
            display: block;
        }
        .navLinks {
            display: none;
            position: absolute;
            right: var(--space-sm);
            top: 100%;
        }
        .navLinks.open {
            display: block;
        }
        .navList {
            flex-direction: column;
        }
    }
</style>