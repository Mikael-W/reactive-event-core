<script setup lang="ts">
defineProps<{ connected: boolean }>()
</script>

<template>
  <div class="hidden sm:flex items-center space-x-2 text-sm text-gray-400">
    <i
      class="fa-solid fa-circle text-[8px]"
      :class="connected ? 'text-emerald-500 animate-pulse' : 'text-red-500'"
    ></i>
    <span>{{ connected ? 'SSE Connected' : 'SSE Disconnected' }}</span>
  </div>
</template>
