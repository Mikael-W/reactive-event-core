<script setup lang="ts">
import { computed } from 'vue'
import type { ZoneHealth, TempReading } from '@/types/zone.types'
import { resolveZoneStatusClasses } from '@/composables/useZoneStatus'
import StatusBadge from '@/components/common/StatusBadge.vue'
import ZoneSparkline from '@/components/zones/ZoneSparkline.vue'

const props = defineProps<{
  zone: ZoneHealth
  history: TempReading[]
}>()

const cls = computed(() => resolveZoneStatusClasses(props.zone.status))
const lastTemp = computed(() => {
  const last = props.history.at(-1)
  return last ? `${last.value.toFixed(1)}°C` : 'N/A'
})
const updatedAt = computed(() => {
  const last = props.history.at(-1)
  return last ? new Date(last.timestamp).toLocaleTimeString('fr-FR') : '—'
})
</script>

<template>
  <div
    class="glass-panel rounded-2xl p-5 border-l-4 relative overflow-hidden group cursor-pointer hover:bg-white/5 transition-all"
    :class="cls.border"
  >
    <div class="absolute top-0 right-0 p-4 opacity-10" :class="cls.iconColor">
      <i :class="`fa-solid ${cls.icon} text-6xl`"></i>
    </div>

    <div class="flex justify-between items-start mb-4 relative z-10">
      <div>
        <h3 class="text-xl font-bold text-white flex items-center">
          {{ zone.zoneId }}
          <i
            class="text-sm ml-3"
            :class="zone.locked ? 'fa-solid fa-lock text-amber-500' : 'fa-solid fa-lock-open text-gray-500'"
            :title="zone.locked ? 'Locked' : 'Unlocked'"
          ></i>
        </h3>
        <p class="text-xs text-gray-400 mt-1">ID: {{ zone.zoneId }}</p>
      </div>
      <StatusBadge :status="zone.status" />
    </div>

    <div class="grid grid-cols-2 gap-4 mb-4 relative z-10">
      <div
        class="rounded-lg p-3 border"
        :class="[cls.tempBg, cls.tempBorder]"
      >
        <p class="text-xs text-gray-500 mb-1">Temperature</p>
        <p class="text-lg font-semibold" :class="cls.tempText">
          {{ lastTemp }}
          <i v-if="zone.status === 'CRITICAL'" class="fa-solid fa-arrow-up text-xs ml-1"></i>
        </p>
      </div>
      <div class="bg-navy-900/50 rounded-lg p-3 border border-white/5">
        <p class="text-xs text-gray-500 mb-1">Readings</p>
        <p class="text-lg font-semibold text-white">{{ history.length }}</p>
      </div>
    </div>

    <ZoneSparkline :readings="history" :status="zone.status" class="mb-3" />

    <div class="flex justify-between items-center text-xs text-gray-500 border-t border-white/5 pt-3 relative z-10">
      <span>{{ zone.zoneId }}</span>
      <span>Updated: {{ updatedAt }}</span>
    </div>
  </div>
</template>
