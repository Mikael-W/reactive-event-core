import { mount } from '@vue/test-utils'
import { setActivePinia, createPinia } from 'pinia'
import SimulatorDrawer from '@/components/simulator/SimulatorDrawer.vue'
import { useSimulatorStore } from '@/stores/simulator.store'
import * as apiServiceModule from '@/services/api.service'

vi.mock('@/services/api.service', () => ({
  apiService: { sendTelemetry: vi.fn(), resetAll: vi.fn() },
}))

const mockApi = apiServiceModule.apiService as unknown as Record<string, ReturnType<typeof vi.fn>>

describe('given a SimulatorDrawer component', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    mockApi.sendTelemetry = vi.fn().mockResolvedValue(undefined)
    mockApi.resetAll = vi.fn().mockResolvedValue(undefined)
  })

  describe('when the drawer is closed', () => {
    test('then the drawer content is not rendered', () => {
      const wrapper = mount(SimulatorDrawer)

      expect(wrapper.find('[class*="fixed bottom-0"]').exists()).toBe(false)
    })
  })

  describe('when the drawer is open', () => {
    test('then the System Simulator title is visible', async () => {
      const store = useSimulatorStore()
      store.toggle()

      const wrapper = mount(SimulatorDrawer)
      await wrapper.vm.$nextTick()

      expect(wrapper.text()).toContain('System Simulator')
    })
  })

  describe('when the close button is clicked', () => {
    test('then the drawer closes', async () => {
      const store = useSimulatorStore()
      store.toggle()

      const wrapper = mount(SimulatorDrawer)
      await wrapper.vm.$nextTick()
      await wrapper.find('button').trigger('click')

      expect(store.isOpen).toBe(false)
    })
  })

  describe('when the Send button is clicked', () => {
    test('then sendTelemetry is called once', async () => {
      const store = useSimulatorStore()
      store.toggle()

      const wrapper = mount(SimulatorDrawer)
      await wrapper.vm.$nextTick()

      const sendBtn = wrapper.findAll('button').find(b => b.text().includes('Envoyer'))
      await sendBtn?.trigger('click')
      await new Promise(r => setTimeout(r, 0))

      expect(mockApi.sendTelemetry).toHaveBeenCalledOnce()
    })
  })

  describe('when the Trigger button is clicked', () => {
    test('then sendTelemetry is called 3 times', async () => {
      const store = useSimulatorStore()
      store.toggle()

      const wrapper = mount(SimulatorDrawer)
      await wrapper.vm.$nextTick()

      const triggerBtn = wrapper.findAll('button').find(b => b.text().includes('Alerte'))
      await triggerBtn?.trigger('click')
      await new Promise(r => setTimeout(r, 0))

      expect(mockApi.sendTelemetry).toHaveBeenCalledTimes(3)
    })
  })

  describe('when the selected zone changes', () => {
    test('then the first sensor of the new zone is preselected', async () => {
      const store = useSimulatorStore()
      store.toggle()
      store.setMode('zone')

      const wrapper = mount(SimulatorDrawer)
      await wrapper.vm.$nextTick()

      store.selectedZone = 'zone-B'
      await wrapper.vm.$nextTick()

      expect(store.selectedSensor).toBe('sensor-003')
    })
  })
})
