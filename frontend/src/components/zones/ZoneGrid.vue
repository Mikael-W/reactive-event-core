<script setup lang="ts">
import { computed } from 'vue'
import ZoneCard from '@/components/zones/ZoneCard.vue'
import { useZonesStore } from '@/stores/zones.store'

const store = useZonesStore()
const zones = computed(() => store.zoneList)
</script>

<template>
  <section id="zone-grid" class="space-y-4">
    <div class="flex justify-between items-center">
      <h2 class="text-lg font-semibold text-white">Zone Status</h2>
      <button
        class="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-sm text-gray-300 transition-colors border border-white/5"
        @click="store.fetchZones()"
      >
        <i class="fa-solid fa-arrows-rotate mr-2"></i>Refresh
      </button>
    </div>

    <div v-if="store.loading" class="text-center py-12 text-gray-500">
      <i class="fa-solid fa-spinner animate-spin text-2xl mb-2"></i>
      <p>Loading zones…</p>
    </div>

    <div v-else-if="zones.length === 0" class="text-center py-12 text-gray-600">
      <i class="fa-solid fa-inbox text-4xl mb-3"></i>
      <p class="text-sm">No zones yet. Send telemetry to start.</p>
    </div>

    <div v-else class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      <ZoneCard
        v-for="zone in zones"
        :key="zone.zoneId"
        :zone="zone"
        :history="store.tempHistory.get(zone.zoneId) ?? []"
      />
    </div>
  </section>
</template>
