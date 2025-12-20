<template>
  <div class="app-container">
    <Game />
  </div>
</template>

<script setup>
import Game from './components/Game.vue'
</script>


<style scoped>
.app-container {
  width: 100%;
  min-height: 100vh;
  display: flex;
  justify-content: center;
  align-items: center;
}
</style>
