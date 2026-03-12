<script setup lang="ts">
import { Bar } from 'vue-chartjs'
import {
  Chart as ChartJS,
  BarElement,
  CategoryScale,
  LinearScale,
  Tooltip,
  Legend,
} from 'chart.js'
import { computed } from 'vue'
import { useZonesStore } from '@/stores/zones.store'

ChartJS.register(BarElement, CategoryScale, LinearScale, Tooltip, Legend)

const store = useZonesStore()

const CHART_COLORS = [
  'rgba(34, 211, 238, 0.7)',
  'rgba(52, 211, 153, 0.7)',
  'rgba(251, 191, 36, 0.7)',
]
const CHART_HOVER_COLORS = [
  'rgba(34, 211, 238, 1)',
  'rgba(52, 211, 153, 1)',
  'rgba(251, 191, 36, 1)',
]

const chartData = computed(() => {
  const zoneList = store.zoneList
  const datasets = zoneList.map((zone, idx) => {
    const history = store.tempHistory.get(zone.zoneId) ?? []
    return {
      label: zone.zoneId,
      data: history.slice(-20).map(r => r.value),
      backgroundColor: CHART_COLORS[idx % CHART_COLORS.length],
      hoverBackgroundColor: CHART_HOVER_COLORS[idx % CHART_HOVER_COLORS.length],
      borderRadius: 4,
    }
  })

  const maxLen = Math.max(...datasets.map(d => d.data.length), 1)
  const labels = Array.from({ length: maxLen }, (_, i) => `T-${maxLen - i}`)

  return { labels, datasets }
})

const chartOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: {
      display: true,
      labels: { color: '#94a3b8', font: { family: 'Inter' } },
    },
    tooltip: { enabled: true },
  },
  scales: {
    x: {
      grid: { display: false },
      ticks: { color: '#64748b', display: false },
    },
    y: {
      grid: { color: 'rgba(255,255,255,0.05)' },
      ticks: { color: '#64748b' },
    },
  },
}
</script>

<template>
  <div class="glass-panel rounded-2xl p-6 lg:col-span-2 flex flex-col">
    <div class="flex justify-between items-center mb-6">
      <h2 class="text-lg font-semibold text-white">
        Temperature History
        <span class="text-sm font-normal text-gray-400 ml-2">Last 20 Readings</span>
      </h2>
    </div>
    <div class="flex-1 min-h-[300px]">
      <Bar :data="chartData" :options="chartOptions" />
    </div>
  </div>
</template>
