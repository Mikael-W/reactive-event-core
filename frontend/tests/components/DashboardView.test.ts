import { mount, flushPromises } from '@vue/test-utils'
import { setActivePinia, createPinia } from 'pinia'
import DashboardView from '@/views/DashboardView.vue'
import * as apiServiceModule from '@/services/api.service'
import * as sseServiceModule from '@/services/sse.service'

vi.mock('@/services/api.service', () => ({
  apiService: { fetchZones: vi.fn(), resetAll: vi.fn(), sendTelemetry: vi.fn() },
}))
vi.mock('@/services/sse.service', () => ({
  sseService: { connect: vi.fn(), disconnect: vi.fn(), onZoneUpdate: vi.fn(), onReset: vi.fn(), onConnectionChange: vi.fn() },
}))
vi.mock('chart.js', async (importOriginal) => {
  const actual = await importOriginal<typeof import('chart.js')>()
  return { ...actual }
})
vi.mock('vue-chartjs', () => ({
  Bar: { template: '<canvas />' },
  Doughnut: { template: '<canvas />' },
  Line: { template: '<canvas />' },
}))

const mockApi = apiServiceModule.apiService as unknown as Record<string, ReturnType<typeof vi.fn>>
const mockSse = sseServiceModule.sseService as unknown as Record<string, ReturnType<typeof vi.fn>>

describe('given a DashboardView', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    mockApi.fetchZones.mockResolvedValue([])
    mockSse.onZoneUpdate.mockImplementation(() => {})
    mockSse.onReset.mockImplementation(() => {})
    mockSse.onConnectionChange.mockImplementation(() => {})
  })

  describe('when the component mounts', () => {
    test('then it renders without errors', async () => {
      const wrapper = mount(DashboardView)
      await wrapper.vm.$nextTick()

      expect(wrapper.exists()).toBe(true)
    })

    test('then fetchZones and SSE connect are called', async () => {
      mount(DashboardView)
      await flushPromises()

      expect(mockApi.fetchZones).toHaveBeenCalledOnce()
      expect(mockSse.connect).toHaveBeenCalledOnce()
    })
  })

  describe('when the component unmounts', () => {
    test('then the SSE connection is torn down', async () => {
      const wrapper = mount(DashboardView)
      await wrapper.vm.$nextTick()

      wrapper.unmount()

      expect(mockSse.disconnect).toHaveBeenCalledOnce()
    })
  })

  describe('when the sidebar toggle is triggered', () => {
    test('then the overlay becomes visible', async () => {
      const wrapper = mount(DashboardView)
      await wrapper.vm.$nextTick()

      wrapper.findComponent({ name: 'AppHeader' }).vm.$emit('toggle-sidebar')
      await wrapper.vm.$nextTick()

      expect(wrapper.find('.bg-black\\/50').exists()).toBe(true)
    })
  })

  describe('when a zone transitions to CRITICAL', () => {
    test('then a Triggered alert is added to the store', async () => {
      const { useZonesStore } = await import('@/stores/zones.store')
      const { useAlertsStore } = await import('@/stores/alerts.store')
      const zonesStore = useZonesStore()
      const alertsStore = useAlertsStore()

      mount(DashboardView)
      await flushPromises()

      zonesStore.applyZoneUpdate({ zoneId: 'zone-a', status: 'HEALTHY', locked: false })
      await flushPromises()
      zonesStore.applyZoneUpdate({ zoneId: 'zone-a', status: 'CRITICAL', locked: false })
      await flushPromises()

      expect(alertsStore.alerts.some(a => a.zoneId === 'zone-a' && a.status === 'Triggered')).toBe(true)
    })
  })

  describe('when a zone becomes locked', () => {
    test('then a System alert is added to the store', async () => {
      const { useZonesStore } = await import('@/stores/zones.store')
      const { useAlertsStore } = await import('@/stores/alerts.store')
      const zonesStore = useZonesStore()
      const alertsStore = useAlertsStore()

      mount(DashboardView)
      await flushPromises()

      zonesStore.applyZoneUpdate({ zoneId: 'zone-b', status: 'WARNING', locked: false })
      await flushPromises()
      zonesStore.applyZoneUpdate({ zoneId: 'zone-b', status: 'WARNING', locked: true })
      await flushPromises()

      expect(alertsStore.alerts.some(a => a.zoneId === 'zone-b' && a.status === 'System')).toBe(true)
    })
  })
})
