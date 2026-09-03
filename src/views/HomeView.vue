<script>
/** HomeView.vue
 *  This file contains home page for the application
 *  Author: Charlotte Soeurng
 *  Last Modified: 2026-06-10
 */
</script>

<template>
    <section class="hero">
        <div>
            <p class ="title">Every Gram Matters</p>
            <p class="subtext">Not a meal planner. Not a calorie tracker. A <span>calculator.</span></p>
        </div>
    </section>
    <section class="intro">
        <div class="subtext">
            <div class="text">
                <div class="summary">
                    <span>About foodscale</span>
                    <div>
                        <p>Macronutrient calculator for strict dieters with limited food constraints who spend too long adjusting portions in calorie counters.</p>
                        <p>Most apps count what you ate. foodscale tells you what to eat.</p>
                    </div>
                </div>
                <div class="example">
                    <div class="input">
                        <p>2,000 cal · 150g protein · ground beef, broccoli, rice, whey · 3 meals</p>
                    </div>
                    <div class="output">
                        <p>Per meal — 150g ground beef · 150g rice · 150g broccoli</p>
                        <p>End of day — 2 bananas · 1 tbsp avocado oil · 1.5 scoops whey</p>
                        <p class="totals">2,022 cal · 153g protein</p>
                    </div>
                </div>
            </div>   
            <img src="/natalie-sum-j1k_yBthB-s-unsplash.jpg">

        </div>
    </section>
    <!-- <section class="steps-section">
        <div class="subtext">
            <span>Get Started</span>
        </div>
        <div class="steps">
            <div class="step">
                <span>01</span>
                <p>Set your calorie and macro targets.</p>
            </div>
            <div class="step">
                <span>02</span>
                <p>Enter what's already in your fridge.</p>
            </div>
            <div class="step">
                <span>03</span>
                <p>Choose how many meals remain.</p>
            </div>
            <div class="step">
                <span>04</span>
                <p>Get exact portions per meal.</p>
            </div>
        </div>
    </section> -->
    <section class="demo">
    </section>
</template>

<style scoped>
    .hero {
        height: 75vh;
        overflow: hidden;
        background-image: url(/faran-raufi-J9oSRkyFT-A-unsplash.jpg);
        background-size: cover;
        background-position: center;
        text-align: left;
        margin-top: 3rem;
        display: flex;
        flex-direction: column;
        justify-content: center;
    }
    .intro,
    .steps-section {
        padding: var(--space-sm) var(--space-sm) var(--space-sm) var(--space-sm);
        margin-left: 0;
        position: relative;
    }
    .intro::after,
    .steps-section::after {
        content: '';
        text-align: center;
        display: block;
        margin-top: var(--space-sm)
    }
    .intro .subtext .summary span,
    .steps-section .subtext span {
        font-size: var(--hero-size-sm);
        font-weight: var(--bold-black);
        display: block;
        padding: var(--space-sm) 0;
        text-align: center;
    }
    .intro .subtext .summary p,
    .steps-section .subtext p {
        margin: 0;
        padding: 0;
        font-size: var(--medium-size);
    }
    .title,
    .hero .subtext {
        padding: 0 var(--space-sm);
        background-color: var(--white);
        margin-top: var(--space-sm);
    }
    .title {
        margin-bottom: var(--space-sm);
        font-size: var(--hero-size);
        font-weight: var(--bold-black);
    }
    .hero .subtext {
        font-size: var(--hero-size-sm);
        color: var(--gray);
        position: relative;
        bottom: 0;
    }
    .hero .subtext span {
        font-size: var(--hero-size-l);
        color: var(--green);
    }
    .intro .subtext {
        display: flex;
        flex-wrap: wrap;
    }
    .intro .subtext img {
        width: 40%;;
        margin-top: var(--space-sm);
        align-self: stretch;
        object-fit: cover;
    }
    .intro .subtext .text {
        display: flex;
        flex-direction: column;
        flex: 1;
        padding-right: var(--space-sm);
    }
    .intro .subtext .summary p {
        text-indent: var(--space-sm);
    }
    .intro .subtext .example {
        margin-top: auto;
        border-left: var(--border) solid var(--gray);
        padding-left: 1rem;
        padding-top: var(--space-sm);
    }
    .input p,
    .output p,
    .totals p {
        font-size: var(--smaller-size);
        margin: 0;
        padding: 0;
    }
    .intro .subtext .example .input p {
        color: var(--gray);
        font-style: italic;
    }
    .intro .subtext .example .output p {
        margin-top: 1rem;
    }
    .intro .subtext .example .totals {
        font-weight: var(--bold-black);
        margin-top: 1rem;
    }
    .steps {
        display: grid;
        grid-template-columns: repeat(4, 1fr);
        gap: 0 var(--space-sm);
    }
    .step {
        font-size: var(--smaller-size);
        text-align: left;
        border-left: var(--border) solid var(--gray);
        padding-left: 1rem;
        margin-bottom: 0.25rem;
    }
    .step p {
        padding: 0;
        margin: 0;
    }
    .step span {
        font-weight: var(--bold-black);
    }
    @media (max-width: 1100px) {
        .steps {
            grid-template-columns: repeat(2, 1fr);
            gap: 0.5rem 0rem;
        }
        .step {
            padding-right: 1rem;
        }
        .intro {
            padding: 0 var(--space-sm);
        }
        .intro .subtext {
            display: flex;
            flex-direction: column;
        }
        .intro .subtext .text {
            padding-right: 0rem;
        }
        .intro .subtext img {
            order:1;
            width: calc(100% + 2 * var(--space-sm));
            margin-left: calc(-1 * var(--space-sm));
            margin-right: calc(-1 * var(--space-sm));
            height: 15rem;
        }
        .intro .subtext .example .input-output {
            padding-right: 1rem
        }
    }
</style>