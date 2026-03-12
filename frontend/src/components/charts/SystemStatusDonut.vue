<script setup lang="ts">
import { Doughnut } from 'vue-chartjs'
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from 'chart.js'
import { computed } from 'vue'
import { useZonesStore } from '@/stores/zones.store'

ChartJS.register(ArcElement, Tooltip, Legend)

const store = useZonesStore()

const healthy = computed(() => store.zoneList.filter(z => z.status === 'HEALTHY').length)
const critical = computed(() => store.zoneList.filter(z => z.status === 'CRITICAL').length)
const total = computed(() => store.totalZones)

const uptime = computed(() => {
  if (total.value === 0) return '—'
  return `${Math.round((healthy.value / total.value) * 100)}%`
})

const chartData = computed(() => ({
  labels: ['Healthy', 'Critical'],
  datasets: [
    {
      data: [healthy.value || 1, critical.value],
      backgroundColor: ['#22d3ee', '#f43f5e'],
      borderWidth: 0,
      hoverOffset: 4,
    },
  ],
}))

const chartOptions = {
  responsive: true,
  maintainAspectRatio: false,
  cutout: '75%',
  plugins: {
    legend: { display: false },
    tooltip: { enabled: true },
  },
}
</script>

<template>
  <div class="glass-panel rounded-2xl p-6 flex flex-col">
    <h2 class="text-lg font-semibold text-white mb-6">System Status Overview</h2>

    <div class="flex-1 min-h-[250px] relative flex items-center justify-center">
      <div class="absolute inset-0 flex flex-col items-center justify-center pointer-events-none z-10">
        <span class="text-3xl font-bold text-white">{{ uptime }}</span>
        <span class="text-xs text-gray-400 mt-1">Healthy</span>
      </div>
      <Doughnut :data="chartData" :options="chartOptions" />
    </div>

    <div class="flex justify-between mt-4 px-4">
      <div class="flex items-center space-x-2">
        <span class="w-3 h-3 rounded-full bg-cyan-400"></span>
        <span class="text-sm text-gray-400">Healthy ({{ healthy }})</span>
      </div>
      <div class="flex items-center space-x-2">
        <span class="w-3 h-3 rounded-full bg-red-500"></span>
        <span class="text-sm text-gray-400">Critical ({{ critical }})</span>
      </div>
    </div>
  </div>
</template>
