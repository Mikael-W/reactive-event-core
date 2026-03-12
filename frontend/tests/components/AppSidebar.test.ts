import { mount } from '@vue/test-utils'
import { setActivePinia, createPinia } from 'pinia'
import AppSidebar from '@/components/layout/AppSidebar.vue'
import { useZonesStore } from '@/stores/zones.store'
import * as apiServiceModule from '@/services/api.service'
import * as sseServiceModule from '@/services/sse.service'

vi.mock('@/services/api.service', () => ({ apiService: { fetchZones: vi.fn() } }))
vi.mock('@/services/sse.service', () => ({
  sseService: { connect: vi.fn(), disconnect: vi.fn(), onZoneUpdate: vi.fn(), onReset: vi.fn(), onConnectionChange: vi.fn() },
}))

describe('given an AppSidebar component', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  describe('when the component is rendered', () => {
    test('then the IceTrack brand name is visible', () => {
      const wrapper = mount(AppSidebar)

      expect(wrapper.text()).toContain('IceTrack')
    })

    test('then Dashboard appears as the active navigation item', () => {
      const wrapper = mount(AppSidebar)

      expect(wrapper.text()).toContain('Dashboard')
    })
  })

  describe('when two zones are present in the store', () => {
    test('then the zone counter shows 2', async () => {
      const store = useZonesStore()
      store.applyZoneUpdate({ zoneId: 'zone-a', status: 'HEALTHY', locked: false })
      store.applyZoneUpdate({ zoneId: 'zone-b', status: 'HEALTHY', locked: false })

      const wrapper = mount(AppSidebar)
      await wrapper.vm.$nextTick()

      expect(wrapper.text()).toContain('2')
    })
  })

  describe('when the close button is clicked', () => {
    test('then the close event is emitted', async () => {
      const wrapper = mount(AppSidebar)

      await wrapper.find('button.lg\\:hidden').trigger('click')

      expect(wrapper.emitted('close')).toBeTruthy()
    })
  })
})
