import { mount } from '@vue/test-utils'
import ConnectionBadge from '@/components/common/ConnectionBadge.vue'

describe('given a ConnectionBadge component', () => {
  describe('when connected is true', () => {
    test('then SSE Connected label is displayed', () => {
      const wrapper = mount(ConnectionBadge, { props: { connected: true } })

      expect(wrapper.text()).toContain('SSE Connected')
    })

    test('then the indicator has animate-pulse class', () => {
      const wrapper = mount(ConnectionBadge, { props: { connected: true } })

      expect(wrapper.find('i').classes()).toContain('animate-pulse')
    })
  })

  describe('when connected is false', () => {
    test('then SSE Disconnected label is displayed', () => {
      const wrapper = mount(ConnectionBadge, { props: { connected: false } })

      expect(wrapper.text()).toContain('SSE Disconnected')
    })

    test('then animate-pulse is not applied', () => {
      const wrapper = mount(ConnectionBadge, { props: { connected: false } })

      expect(wrapper.find('i').classes()).not.toContain('animate-pulse')
    })
  })
})
