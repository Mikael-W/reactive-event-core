<script setup lang="ts">
import ConnectionBadge from '@/components/common/ConnectionBadge.vue'
import { useZonesStore } from '@/stores/zones.store'
import { useAlertsStore } from '@/stores/alerts.store'
import { useSimulatorStore } from '@/stores/simulator.store'
import { computed } from 'vue'

const emit = defineEmits<{ (e: 'toggle-sidebar'): void }>()

const zonesStore = useZonesStore()
const alertsStore = useAlertsStore()
const simulatorStore = useSimulatorStore()

const sseConnected = computed(() => zonesStore.sseConnected)
const unreadCount = computed(() => alertsStore.unreadCount)
</script>

<template>
  <header class="h-20 glass-panel border-b border-white/5 flex items-center justify-between px-4 sm:px-6 lg:px-8 z-10">
    <div class="flex items-center space-x-4">
      <button class="lg:hidden text-gray-400 hover:text-white p-2" @click="emit('toggle-sidebar')">
        <i class="fa-solid fa-bars text-xl"></i>
      </button>
      <h1 class="text-lg sm:text-xl font-semibold text-white truncate">Main Dashboard</h1>
    </div>

    <div class="flex items-center space-x-2 sm:space-x-4 lg:space-x-6">
      <button
        class="px-3 py-1.5 sm:px-4 sm:py-2 rounded-full bg-cyan-400/10 text-cyan-400 text-xs sm:text-sm font-medium border border-cyan-400/20 hover:bg-cyan-400/20 transition-colors"
        @click="simulatorStore.toggle()"
      >
        SIMULATOR
      </button>

      <ConnectionBadge :connected="sseConnected" />

      <button class="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center text-gray-400 hover:text-white hover:bg-white/10 transition-colors relative">
        <i class="fa-solid fa-bell"></i>
        <span
          v-if="unreadCount > 0"
          class="absolute top-2 right-2.5 w-2 h-2 rounded-full bg-red-500 border border-navy-900"
        ></span>
      </button>
    </div>
  </header>
</template>
