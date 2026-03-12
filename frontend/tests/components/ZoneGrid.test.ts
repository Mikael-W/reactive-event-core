import { mount } from '@vue/test-utils'
import { setActivePinia, createPinia } from 'pinia'
import ZoneGrid from '@/components/zones/ZoneGrid.vue'
import { useZonesStore } from '@/stores/zones.store'
import * as apiServiceModule from '@/services/api.service'
import * as sseServiceModule from '@/services/sse.service'

vi.mock('@/services/api.service', () => ({
  apiService: { fetchZones: vi.fn() },
}))
vi.mock('@/services/sse.service', () => ({
  sseService: { connect: vi.fn(), disconnect: vi.fn(), onZoneUpdate: vi.fn(), onReset: vi.fn(), onConnectionChange: vi.fn() },
}))
vi.mock('chart.js', async (importOriginal) => {
  const actual = await importOriginal<typeof import('chart.js')>()
  return { ...actual }
})
vi.mock('vue-chartjs', () => ({ Line: { template: '<canvas />' } }))

const mockApi = apiServiceModule.apiService as unknown as Record<string, ReturnType<typeof vi.fn>>

describe('given a ZoneGrid component', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    mockApi.fetchZones = vi.fn()
  })

  describe('when there are no zones in the store', () => {
    test('then the empty state message is shown', () => {
      const wrapper = mount(ZoneGrid)

      expect(wrapper.text()).toContain('No zones yet')
    })
  })

  describe('when two zones are present in the store', () => {
    test('then a card is rendered for each zone', async () => {
      const store = useZonesStore()
      store.applyZoneUpdate({ zoneId: 'zone-a', status: 'HEALTHY', locked: false })
      store.applyZoneUpdate({ zoneId: 'zone-b', status: 'CRITICAL', locked: true })

      const wrapper = mount(ZoneGrid)
      await wrapper.vm.$nextTick()

      expect(wrapper.findAll('[class*="glass-panel"]').length).toBeGreaterThanOrEqual(2)
    })
  })

  describe('when the Refresh button is clicked', () => {
    test('then fetchZones is called', async () => {
      mockApi.fetchZones.mockResolvedValue([])

      const wrapper = mount(ZoneGrid)
      await wrapper.find('button').trigger('click')

      expect(mockApi.fetchZones).toHaveBeenCalledOnce()
    })
  })

  describe('when the store is loading', () => {
    test('then the loading indicator is shown', async () => {
      let resolve: () => void
      mockApi.fetchZones.mockReturnValue(new Promise(r => { resolve = () => r() }))
      const store = useZonesStore()

      const fetchPromise = store.fetchZones()
      const wrapper = mount(ZoneGrid)
      await wrapper.vm.$nextTick()

      expect(wrapper.text()).toContain('Loading zones')

      resolve!()
      await fetchPromise
    })
  })
})
