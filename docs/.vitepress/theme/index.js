import Layout from './Layout.vue'
import PortalTool from './PortalTool.vue'
import './style.css'

export default {
  Layout,
  enhanceApp({ app }) {
    if (typeof document !== 'undefined') document.documentElement.classList.add('js')
    app.component('PortalTool', PortalTool)
  }
}
