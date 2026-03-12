<script setup lang="ts">
import { Line } from 'vue-chartjs'
import {
  Chart as ChartJS,
  LineElement,
  PointElement,
  LinearScale,
  CategoryScale,
  Filler,
} from 'chart.js'
import { computed } from 'vue'
import type { TempReading } from '@/types/zone.types'
import type { ZoneStatus } from '@/types/zone.types'

ChartJS.register(LineElement, PointElement, LinearScale, CategoryScale, Filler)

const props = defineProps<{ readings: TempReading[]; status: ZoneStatus }>()

const COLOR_MAP: Record<ZoneStatus, string> = {
  HEALTHY: 'rgb(34, 197, 94)',
  WARNING: 'rgb(245, 158, 11)',
  CRITICAL: 'rgb(239, 68, 68)',
}

const lineColor = computed(() => COLOR_MAP[props.status] ?? COLOR_MAP.HEALTHY)

const chartData = computed(() => ({
  labels: props.readings.map((_, i) => i),
  datasets: [
    {
      data: props.readings.map(r => r.value),
      borderColor: lineColor.value,
      backgroundColor: lineColor.value.replace('rgb', 'rgba').replace(')', ', 0.1)'),
      borderWidth: 2,
      pointRadius: 0,
      fill: true,
      tension: 0.4,
    },
  ],
}))

const chartOptions = {
  responsive: true,
  maintainAspectRatio: false,
  animation: false as const,
  plugins: { legend: { display: false }, tooltip: { enabled: false } },
  scales: {
    x: { display: false },
    y: { display: false },
  },
}
</script>

<template>
  <div class="h-12 w-full">
    <Line v-if="readings.length > 1" :data="chartData" :options="chartOptions" />
    <div v-else class="h-full flex items-center justify-center text-xs text-gray-600">No data</div>
  </div>
</template>
