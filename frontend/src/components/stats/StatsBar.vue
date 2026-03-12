<script setup lang="ts">
import { computed } from 'vue'
import { useZonesStore } from '@/stores/zones.store'

const store = useZonesStore()
const total = computed(() => String(store.totalZones).padStart(2, '0'))
const critical = computed(() => String(store.criticalCount).padStart(2, '0'))
const locked = computed(() => String(store.lockedCount).padStart(2, '0'))
</script>

<template>
  <section class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6">
    <div class="glass-panel rounded-2xl p-5 flex items-center justify-between">
      <div>
        <p class="text-sm text-gray-400 font-medium mb-1">Total Zones</p>
        <h3 class="text-2xl font-bold text-white">{{ total }}</h3>
      </div>
      <div class="w-12 h-12 rounded-full bg-white/5 flex items-center justify-center border border-white/10">
        <i class="fa-solid fa-layer-group text-gray-300"></i>
      </div>
    </div>

    <div class="glass-panel rounded-2xl p-5 flex items-center justify-between">
      <div>
        <p class="text-sm text-gray-400 font-medium mb-1">Critical Zones</p>
        <h3 class="text-2xl font-bold text-red-400">{{ critical }}</h3>
      </div>
      <div class="w-12 h-12 rounded-full bg-red-500/10 flex items-center justify-center border border-red-500/20">
        <i class="fa-solid fa-triangle-exclamation text-red-400"></i>
      </div>
    </div>

    <div class="glass-panel rounded-2xl p-5 flex items-center justify-between">
      <div>
        <p class="text-sm text-gray-400 font-medium mb-1">Locked Zones</p>
        <h3 class="text-2xl font-bold text-amber-400">{{ locked }}</h3>
      </div>
      <div class="w-12 h-12 rounded-full bg-amber-500/10 flex items-center justify-center border border-amber-500/20">
        <i class="fa-solid fa-lock text-amber-400"></i>
      </div>
    </div>

    <div class="glass-panel rounded-2xl p-5 flex items-center justify-between">
      <div>
        <p class="text-sm text-gray-400 font-medium mb-1">Active Sensors</p>
        <h3 class="text-2xl font-bold text-emerald-400">05</h3>
      </div>
      <div class="w-12 h-12 rounded-full bg-emerald-500/10 flex items-center justify-center border border-emerald-500/20">
        <i class="fa-solid fa-satellite-dish text-emerald-400"></i>
      </div>
    </div>
  </section>
</template>
