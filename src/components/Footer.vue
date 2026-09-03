<script>

</script>
<template>
    <nav class="footer">
        <div class="attributions">
            <a href="https://www.flaticon.com/free-icons/food-and-restaurant" title="food and restaurant icons">Food and restaurant icons created by IconMarketPK - Flaticon</a><br>
            <a href="https://www.flaticon.com/free-icons/hamburger" title="hamburger icons">Hamburger icons created by See Icons - Flaticon</a>
        </div>
        <div class="navLinks">
            <ul class="navList">
                <RouterLink to="/demo" class="menuBtn">Demo</RouterLink>
            </ul>
        </div>
    </nav>
</template>

<style>
    .footer {
        background: var(--white);
        bottom: 0;
        left: 0;
        width: 100%;
        box-sizing: border-box;
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 0 var(--space-sm);
    }
    .footer .attributions {
        font-size: 10px;
    }
    .footer .attributions a {
        text-decoration: none;
        color: var(--gray);
    }
    .footer .menuBtn {
        font-size: var(--title-size);
        color: var(--green);
        text-decoration: none;

    }
    .footer .menuBtn:hover {
        color: var(--green-hover)
    }
</style>