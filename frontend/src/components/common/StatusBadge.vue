<script setup lang="ts">
import type { ZoneStatus } from '@/types/zone.types'
import { resolveZoneStatusClasses } from '@/composables/useZoneStatus'
import { computed } from 'vue'

const props = defineProps<{ status: ZoneStatus }>()
const cls = computed(() => resolveZoneStatusClasses(props.status))
</script>

<template>
  <span
    class="px-2.5 py-1 rounded-full text-xs font-semibold tracking-wide border"
    :class="[cls.badge, cls.badgeText, { 'animate-pulse': cls.animate }]"
  >
    {{ status }}
  </span>
</template>
