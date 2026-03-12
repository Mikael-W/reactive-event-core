import { mount } from '@vue/test-utils'
import { setActivePinia, createPinia } from 'pinia'
import AppHeader from '@/components/layout/AppHeader.vue'
import { useAlertsStore } from '@/stores/alerts.store'
import * as sseServiceModule from '@/services/sse.service'
import * as apiServiceModule from '@/services/api.service'

vi.mock('@/services/api.service', () => ({ apiService: { fetchZones: vi.fn(), resetAll: vi.fn() } }))
vi.mock('@/services/sse.service', () => ({
  sseService: { connect: vi.fn(), disconnect: vi.fn(), onZoneUpdate: vi.fn(), onReset: vi.fn(), onConnectionChange: vi.fn() },
}))

describe('given an AppHeader component', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  describe('when the component is rendered', () => {
    test('then the page title is displayed', () => {
      const wrapper = mount(AppHeader)

      expect(wrapper.text()).toContain('Main Dashboard')
    })

    test('then the SIMULATOR button is present', () => {
      const wrapper = mount(AppHeader)

      expect(wrapper.text()).toContain('SIMULATOR')
    })
  })

  describe('when the hamburger button is clicked', () => {
    test('then toggle-sidebar is emitted', async () => {
      const wrapper = mount(AppHeader)

      await wrapper.find('button.lg\\:hidden').trigger('click')

      expect(wrapper.emitted('toggle-sidebar')).toBeTruthy()
    })
  })

  describe('when there are unread alerts in the store', () => {
    test('then the notification dot is visible', async () => {
      const store = useAlertsStore()
      store.addCriticalAlert('zone-a', 5.0)

      const wrapper = mount(AppHeader)
      await wrapper.vm.$nextTick()

      expect(wrapper.find('span.bg-red-500').exists()).toBe(true)
    })
  })

  describe('when there are no unread alerts', () => {
    test('then the notification dot is hidden', () => {
      const wrapper = mount(AppHeader)

      expect(wrapper.find('span.bg-red-500').exists()).toBe(false)
    })
  })

  describe('when the SIMULATOR button is clicked', () => {
    test('then the simulator drawer opens', async () => {
      const { useSimulatorStore } = await import('@/stores/simulator.store')
      const simStore = useSimulatorStore()

      const wrapper = mount(AppHeader)
      await wrapper.find('button.rounded-full').trigger('click')

      expect(simStore.isOpen).toBe(true)
    })
  })
})
