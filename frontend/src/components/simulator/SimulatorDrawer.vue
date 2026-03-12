<script setup lang="ts">
import { computed, watch } from 'vue'
import { useSimulatorStore } from '@/stores/simulator.store'

const store = useSimulatorStore()

const sensors = computed(() => store.sensorsForZone(store.selectedZone))
const canTriggerReset = computed(() => store.mode === 'zone' || (store.mode === 'sensor' && store.selectedSensor))

watch(() => store.selectedZone, zone => store.selectZone(zone))
</script>

<template>
  <Transition name="drawer">
    <div
      v-if="store.isOpen"
      class="fixed bottom-0 right-0 w-full sm:w-96 bg-navy-800 border-t sm:border-l border-white/10 shadow-2xl z-40"
    >
      <div class="p-4 border-b border-white/5 flex justify-between items-center bg-navy-900/50">
        <h3 class="font-bold text-white flex items-center">
          <i class="fa-solid fa-vial-virus mr-2 text-cyan-400"></i> System Simulator
        </h3>
        <button
          type="button"
          class="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center text-white"
          aria-label="Fermer"
          @click="store.toggle()"
        >
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" class="w-6 h-6" aria-hidden="true">
            <path fill-rule="evenodd" d="M5.47 5.47a.75.75 0 0 1 1.06 0L12 10.94l5.47-5.47a.75.75 0 1 1 1.06 1.06L13.06 12l5.47 5.47a.75.75 0 1 1-1.06 1.06L12 13.06l-5.47 5.47a.75.75 0 0 1-1.06-1.06L10.94 12 5.47 6.53a.75.75 0 0 1 0-1.06Z" clip-rule="evenodd" />
          </svg>
        </button>
      </div>

      <div class="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
        <div class="flex gap-1 p-1 rounded-lg bg-white/5">
          <button
            v-for="m in (['zone', 'sensor', 'telemetry'] as const)"
            :key="m"
            class="flex-1 py-1.5 rounded text-xs font-medium transition-colors"
            :class="store.mode === m
              ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30'
              : 'text-gray-400 hover:text-white border border-transparent'"
            @click="store.setMode(m)"
          >
            {{ m === 'zone' ? 'Zone' : m === 'sensor' ? 'Capteur' : 'Télémétrie' }}
          </button>
        </div>

        <div v-if="store.mode === 'zone'" class="grid grid-cols-2 gap-4">
          <div class="space-y-1">
            <label class="text-xs text-gray-400">Zone</label>
            <select
              v-model="store.selectedZone"
              class="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-cyan-400"
            >
              <option v-for="z in store.zones" :key="z" :value="z">{{ z }}</option>
            </select>
          </div>
          <div class="space-y-1">
            <label class="text-xs text-gray-400">Capteur</label>
            <select
              v-model="store.selectedSensor"
              class="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-cyan-400"
            >
              <option v-for="s in sensors" :key="s" :value="s">{{ s }}</option>
            </select>
          </div>
        </div>

        <div v-else-if="store.mode === 'sensor'" class="space-y-1">
          <label class="text-xs text-gray-400">Capteur</label>
          <select
            v-model="store.selectedSensor"
            class="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-cyan-400"
          >
            <option v-for="s in store.allSensors" :key="s" :value="s">{{ s }}</option>
          </select>
        </div>

        <div v-else class="space-y-1">
          <label class="text-xs text-gray-400">ID Capteur (libre)</label>
          <input
            v-model="store.customSensorId"
            type="text"
            placeholder="sensor-001"
            class="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-cyan-400"
          />
        </div>

        <div class="space-y-1">
          <label class="text-xs text-gray-400">Température: {{ store.temperature }}°C</label>
          <input
            v-model.number="store.temperature"
            type="range"
            min="-25"
            max="10"
            step="0.1"
            class="w-full h-1.5 bg-white/10 rounded-lg appearance-none cursor-pointer accent-cyan-400"
          />
          <div class="flex justify-between text-xs text-gray-600">
            <span>-25°C</span>
            <span class="text-amber-400">4°C seuil</span>
            <span>10°C</span>
          </div>
        </div>

        <div class="space-y-1">
          <label class="text-xs text-gray-400">Humidité: {{ store.humidity }}%</label>
          <input
            v-model.number="store.humidity"
            type="range"
            min="0"
            max="100"
            class="w-full h-1.5 bg-white/10 rounded-lg appearance-none cursor-pointer accent-cyan-400"
          />
        </div>

        <div class="grid grid-cols-2 gap-2 pt-2">
          <button
            class="py-2 rounded-lg bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-400 text-sm font-medium border border-cyan-500/20 transition-colors disabled:opacity-50"
            :disabled="store.isSending || !store.effectiveSensorId"
            @click="store.sendOnce()"
          >
            <i class="fa-solid fa-paper-plane mr-1"></i> Envoyer
          </button>
          <button
            class="py-2 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-400 text-sm font-medium border border-red-500/20 transition-colors disabled:opacity-50"
            :disabled="store.isSending || !canTriggerReset"
            @click="store.triggerAlert()"
          >
            <i class="fa-solid fa-triangle-exclamation mr-1"></i> Alerte
          </button>
          <button
            class="py-2 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 text-sm font-medium border border-emerald-500/20 transition-colors disabled:opacity-50"
            :disabled="store.isSending || !canTriggerReset"
            @click="store.resetZone()"
          >
            <i class="fa-solid fa-rotate-left mr-1"></i> Reset zone
          </button>
          <button
            class="py-2 rounded-lg bg-white/5 hover:bg-white/10 text-gray-300 text-sm font-medium border border-white/10 transition-colors disabled:opacity-50"
            :disabled="store.isSending"
            @click="store.hardReset()"
          >
            <i class="fa-solid fa-trash mr-1"></i> Hard Reset
          </button>
        </div>

        <div v-if="store.logs.length > 0" class="space-y-1 pt-2">
          <p class="text-xs text-gray-500 uppercase tracking-wider">Log</p>
          <div class="max-h-36 overflow-y-auto space-y-1 font-mono text-xs">
            <div
              v-for="(log, idx) in store.logs"
              :key="idx"
              class="flex justify-between px-2 py-1 rounded"
              :class="(log.ok && log.temp <= 4) ? 'bg-emerald-500/5 text-emerald-400' : 'bg-red-500/5 text-red-400'"
            >
              <span>{{ log.timestamp }} {{ log.sensorId }}</span>
              <span>{{ log.temp }}°C {{ log.ok ? `HTTP ${log.httpStatus}` : 'ERR' }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </Transition>
</template>

<style scoped>
.drawer-enter-active,
.drawer-leave-active {
  transition: transform 0.3s ease;
}
.drawer-enter-from,
.drawer-leave-to {
  transform: translateY(100%);
}
</style>
