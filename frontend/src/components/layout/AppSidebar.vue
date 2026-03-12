<script setup lang="ts">
import { useZonesStore } from '@/stores/zones.store'
import { computed } from 'vue'

const emit = defineEmits<{ (e: 'close'): void }>()
const zonesStore = useZonesStore()
const totalZones = computed(() => zonesStore.totalZones)
const zoneList = computed(() => zonesStore.zoneList)

function scrollTo(id: string): void {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  emit('close')
}
</script>

<template>
  <aside class="fixed inset-y-0 left-0 w-72 h-full min-h-screen lg:static lg:w-64 lg:min-h-0 glass-panel border-r border-white/5 flex flex-col z-30">
    <div class="p-6 border-b border-white/5 flex items-center justify-between">
      <div class="flex items-center space-x-3">
        <div class="w-8 h-8 rounded-lg bg-gradient-to-br from-cyan-400 to-blue-600 flex items-center justify-center">
          <i class="fa-solid fa-snowflake text-white text-lg"></i>
        </div>
        <span class="text-xl font-bold tracking-wider text-white">IceTrack</span>
      </div>
      <button
        type="button"
        class="lg:hidden w-10 h-10 rounded-lg flex items-center justify-center bg-white/10 hover:bg-white/20 text-white"
        aria-label="Fermer le menu"
        @click="emit('close')"
      >
        <i class="fa-solid fa-xmark text-xl !text-white" aria-hidden="true"></i>
      </button>
    </div>

    <nav class="flex-1 overflow-y-auto py-6 px-4 space-y-2">
      <a
        href="#"
        class="flex items-center space-x-3 px-4 py-3 rounded-xl bg-cyan-400/10 text-cyan-400 border border-cyan-400/20 transition-all"
        @click.prevent="scrollTo('zone-grid')"
      >
        <i class="fa-solid fa-chart-line w-5"></i>
        <span class="font-medium">Dashboard</span>
      </a>

      <div class="pt-4 pb-2 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Zones</div>

      <a
        href="#zone-grid"
        class="flex items-center justify-between px-4 py-2.5 rounded-lg text-gray-400 hover:text-white hover:bg-white/5 transition-colors"
        @click.prevent="scrollTo('zone-grid')"
      >
        <div class="flex items-center space-x-3">
          <i class="fa-solid fa-layer-group w-5"></i>
          <span>All Zones</span>
        </div>
        <span class="bg-white/10 text-xs py-0.5 px-2 rounded-full">{{ totalZones }}</span>
      </a>
      <a
        v-for="zone in zoneList"
        :key="zone.zoneId"
        href="#zone-grid"
        class="flex items-center space-x-3 px-4 py-2.5 rounded-lg transition-colors"
        :class="zone.status === 'CRITICAL'
          ? 'text-red-400 hover:bg-red-500/10'
          : zone.status === 'WARNING'
            ? 'text-amber-400 hover:bg-amber-500/10'
            : 'text-gray-400 hover:text-white hover:bg-white/5'"
        @click.prevent="scrollTo('zone-grid')"
      >
        <i class="fa-solid fa-layer-group w-5 shrink-0"></i>
        <span class="truncate">{{ zone.zoneId }}</span>
        <span v-if="zone.locked" class="shrink-0" title="Verrouillée"><i class="fa-solid fa-lock text-xs"></i></span>
      </a>
      <a
        href="#alerts"
        class="flex items-center space-x-3 px-4 py-2.5 rounded-lg text-gray-400 hover:text-white hover:bg-white/5 transition-colors"
        @click.prevent="scrollTo('alerts')"
      >
        <i class="fa-solid fa-triangle-exclamation w-5 text-amber-500/70"></i>
        <span>Alerts</span>
      </a>
      <a
        href="#temperature-history"
        class="flex items-center space-x-3 px-4 py-2.5 rounded-lg text-gray-400 hover:text-white hover:bg-white/5 transition-colors"
        @click.prevent="scrollTo('temperature-history')"
      >
        <i class="fa-solid fa-clock-rotate-left w-5"></i>
        <span>History</span>
      </a>
    </nav>

    <div class="p-4 border-t border-white/5">
      <div class="flex items-center space-x-3 px-4 py-3 rounded-xl bg-white/5 border border-white/5">
        <div class="w-8 h-8 rounded-full border border-white/20 bg-cyan-500/20 flex items-center justify-center">
          <i class="fa-solid fa-user text-cyan-400 text-xs"></i>
        </div>
        <div class="flex-1 min-w-0">
          <p class="text-sm font-medium text-white truncate">Admin User</p>
          <p class="text-xs text-gray-500 truncate">System Operator</p>
        </div>
      </div>
    </div>
  </aside>
</template>
