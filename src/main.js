import { createApp } from 'vue'
import { createPinia } from 'pinia'
import piniaPluginPersistedstate from 'pinia-plugin-persistedstate'
import App from './App.vue'
import router from './router'
import ElementPlus from 'element-plus'
import 'element-plus/dist/index.css'

// 【新增：导入 vue-virtual-scroller】
import VueVirtualScroller from 'vue-virtual-scroller'
import 'vue-virtual-scroller/dist/vue-virtual-scroller.css'

// 创建Vue应用实例
const app = createApp(App)
const pinia = createPinia()

// 【新增：注册持久化插件】
pinia.use(piniaPluginPersistedstate)

// 【新增：使用 Pinia】
app.use(pinia)

// 【新增：使用 vue-virtual-scroller】
app.use(VueVirtualScroller)

// 【新增：使用路由】
app.use(router)

app.use(ElementPlus)
app.mount('#app')
