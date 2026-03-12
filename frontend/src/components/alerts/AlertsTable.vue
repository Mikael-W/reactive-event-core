<script setup lang="ts">
import { computed } from 'vue'
import { useAlertsStore } from '@/stores/alerts.store'
import type { Alert } from '@/types/zone.types'

const store = useAlertsStore()
const alerts = computed(() => store.recentAlerts)

const STATUS_CLASSES: Record<Alert['status'], string> = {
  Triggered: 'bg-red-500/10 text-red-400 border border-red-500/20',
  System: 'bg-amber-500/10 text-amber-400 border border-amber-500/20',
  Resolved: 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20',
}

const DOT_CLASSES: Record<Alert['status'], string> = {
  Triggered: 'bg-red-500',
  System: 'bg-amber-500',
  Resolved: 'bg-emerald-500',
}
</script>

<template>
  <section id="alerts" class="glass-panel rounded-2xl overflow-hidden">
    <div class="p-5 border-b border-white/5 flex justify-between items-center bg-white/5">
      <h2 class="text-lg font-semibold text-white">Recent Alerts & Actions</h2>
      <button class="text-sm text-cyan-400 hover:text-cyan-300" @click="store.clearAlerts()">
        Clear
      </button>
    </div>

    <div v-if="alerts.length === 0" class="py-10 text-center text-gray-600 text-sm">
      No alerts yet.
    </div>

    <div v-else class="overflow-x-auto">
      <table class="w-full text-left text-sm whitespace-nowrap">
        <thead class="text-xs text-gray-400 uppercase bg-navy-900/50 border-b border-white/5">
          <tr>
            <th class="px-6 py-4 font-medium">Timestamp</th>
            <th class="px-6 py-4 font-medium">Zone</th>
            <th class="px-6 py-4 font-medium">Event</th>
            <th class="px-6 py-4 font-medium">Value</th>
            <th class="px-6 py-4 font-medium">Status</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-white/5">
          <tr
            v-for="alert in alerts"
            :key="alert.id"
            class="hover:bg-white/5 transition-colors"
          >
            <td class="px-6 py-4 text-gray-300">{{ alert.timestamp }}</td>
            <td class="px-6 py-4">
              <div class="flex items-center">
                <span class="w-2 h-2 rounded-full mr-2" :class="DOT_CLASSES[alert.status]"></span>
                <span class="font-medium text-white">{{ alert.zoneId }}</span>
              </div>
            </td>
            <td class="px-6 py-4 text-gray-300">{{ alert.event }}</td>
            <td class="px-6 py-4 font-medium" :class="alert.status === 'Triggered' ? 'text-red-400' : 'text-gray-400'">
              {{ alert.value }}
            </td>
            <td class="px-6 py-4">
              <span class="px-2 py-1 rounded text-xs" :class="STATUS_CLASSES[alert.status]">
                {{ alert.status }}
              </span>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>
