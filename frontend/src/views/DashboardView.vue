<script setup lang="ts">
import { onMounted, onUnmounted, ref, watch } from 'vue'
import AppSidebar from '@/components/layout/AppSidebar.vue'
import AppHeader from '@/components/layout/AppHeader.vue'
import StatsBar from '@/components/stats/StatsBar.vue'
import TemperatureHistoryChart from '@/components/charts/TemperatureHistoryChart.vue'
import SystemStatusDonut from '@/components/charts/SystemStatusDonut.vue'
import ZoneGrid from '@/components/zones/ZoneGrid.vue'
import AlertsTable from '@/components/alerts/AlertsTable.vue'
import SimulatorDrawer from '@/components/simulator/SimulatorDrawer.vue'
import { useZonesStore } from '@/stores/zones.store'
import { useAlertsStore } from '@/stores/alerts.store'

const zonesStore = useZonesStore()
const alertsStore = useAlertsStore()
const sidebarOpen = ref(false)

watch(() => zonesStore.zoneList, (zones, prev) => {
  if (!prev) return
  zones.forEach(zone => {
    const was = prev.find(z => z.zoneId === zone.zoneId)
    if (!was) return
    if (zone.status === 'CRITICAL' && was.status !== 'CRITICAL') {
      alertsStore.addCriticalAlert(zone.zoneId, 0)
    }
    if (zone.locked && !was.locked) {
      alertsStore.addLockAlert(zone.zoneId)
    }
  })
}, { deep: true })

onMounted(async () => {
  await zonesStore.fetchZones()
  zonesStore.initSse()
})

onUnmounted(() => {
  zonesStore.teardownSse()
})
</script>

<template>
  <div class="h-screen flex overflow-hidden selection:bg-accent-500 selection:text-white relative">
    <div
      v-if="sidebarOpen"
      class="fixed inset-0 bg-black/50 z-20 lg:hidden"
      @click="sidebarOpen = false"
    ></div>

    <div
      class="fixed inset-y-0 left-0 z-30 transition-transform duration-300 lg:static lg:flex-shrink-0 lg:w-64 lg:h-full"
      :class="sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'"
    >
      <AppSidebar @close="sidebarOpen = false" />
    </div>

    <main class="flex-1 flex flex-col min-w-0 overflow-hidden relative">
      <AppHeader @toggle-sidebar="sidebarOpen = !sidebarOpen" />

      <div class="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 space-y-6 lg:space-y-8">
        <StatsBar />

        <section id="temperature-history" class="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <TemperatureHistoryChart />
          <SystemStatusDonut />
        </section>

        <ZoneGrid />
        <AlertsTable />
      </div>
    </main>

    <SimulatorDrawer />
  </div>
</template>
