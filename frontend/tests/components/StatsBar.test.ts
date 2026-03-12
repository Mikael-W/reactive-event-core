import { mount } from '@vue/test-utils'
import { setActivePinia, createPinia } from 'pinia'
import StatsBar from '@/components/stats/StatsBar.vue'
import { useZonesStore } from '@/stores/zones.store'
import * as apiServiceModule from '@/services/api.service'
import * as sseServiceModule from '@/services/sse.service'

vi.mock('@/services/api.service', () => ({ apiService: { fetchZones: vi.fn() } }))
vi.mock('@/services/sse.service', () => ({
  sseService: { connect: vi.fn(), disconnect: vi.fn(), onZoneUpdate: vi.fn(), onReset: vi.fn(), onConnectionChange: vi.fn() },
}))

describe('given a StatsBar component', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  describe('when there are no zones in the store', () => {
    test('then all counts show 00', () => {
      const wrapper = mount(StatsBar)

      expect(wrapper.text()).toContain('00')
    })
  })

  describe('when two zones are present', () => {
    test('then total zones shows 02', async () => {
      const store = useZonesStore()
      store.applyZoneUpdate({ zoneId: 'zone-a', status: 'HEALTHY', locked: false })
      store.applyZoneUpdate({ zoneId: 'zone-b', status: 'CRITICAL', locked: true })

      const wrapper = mount(StatsBar)
      await wrapper.vm.$nextTick()

      expect(wrapper.text()).toContain('02')
    })
  })

  describe('when one zone is CRITICAL', () => {
    test('then the critical count shows 01', async () => {
      const store = useZonesStore()
      store.applyZoneUpdate({ zoneId: 'zone-c', status: 'CRITICAL', locked: false })

      const wrapper = mount(StatsBar)
      await wrapper.vm.$nextTick()

      expect(wrapper.text()).toContain('01')
    })
  })
})
