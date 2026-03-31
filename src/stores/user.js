import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

export const useUserStore = defineStore('user', () => {
  // 用户信息状态
  // 注意：持久化已由 pinia-plugin-persistedstate 自动处理
  const userInfo = ref(null)

  // 登录操作
  const login = (user) => {
    userInfo.value = user
    // 持久化插件会自动保存，无需手动调用 localStorage
  }

  // 登出操作
  const logout = () => {
    userInfo.value = null
    // 持久化插件会自动更新存储
  }

  // 计算属性：是否已登录
  const isAuthenticated = computed(() => !!userInfo.value)

  // 计算属性：获取头像（带默认值）
  const userAvatar = computed(() => {
    return userInfo.value?.avatar || 'https://cube.elemecdn.com/0/88/03b0d39583f48206768a7534e55bcpng.png'
  })

  // 计算属性：获取昵称（优先昵称，其次用户名，默认'未登录'）
  const userNickname = computed(() => {
    return userInfo.value?.nickname || userInfo.value?.username || '未登录'
  })

  return {
    userInfo,
    isAuthenticated,
    userAvatar,
    userNickname,
    login,
    logout
  }
}, {
  // ==================== 持久化配置 ====================
  persist: {
    key: 'user-store',
    storage: localStorage,
    paths: ['userInfo']
  }
})