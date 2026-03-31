<script setup>
import { onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useUserStore } from './stores/user'
import { useChatStore } from './stores/chat'
import {
  HomeFilled,
  Grid,
  Document,
  Setting,
  ChatRound,
  Plus,
  SwitchButton,
  User,
  Moon
} from '@element-plus/icons-vue'

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()
const chatStore = useChatStore()

const handleCommand = (command) => {
  if (command === 'logout') {
    handleLogout()
  } else if (command === 'profile') {
    // TODO: Navigate to profile
  }
}

const handleLogout = () => {
  if (confirm('确定要退出登录吗？')) {
    userStore.logout()
    router.push('/')
  }
}

const handleNewChat = () => {
  if (route.path !== '/ai') {
    router.push('/ai')
  }
  window.dispatchEvent(new Event('trigger-new-chat'))
}

const handleHistoryClick = (session) => {
  if (route.path !== '/ai') {
    router.push('/ai')
  }
  // Use CustomEvent to pass data
  window.dispatchEvent(new CustomEvent('switch-session', { detail: session.id }))
}

onMounted(() => {
  // 初始化时加载会话列表
  chatStore.refreshSessions()
  // 监听刷新事件
  window.addEventListener('refresh-history', () => {
    chatStore.refreshSessions()
  })
})
</script>

<template>
  <div class="app-container">
    <!-- 全局流体背景 -->
    <div class="liquid-background">
      <div class="blob blob-1"></div>
      <div class="blob blob-2"></div>
      <div class="blob blob-3"></div>
    </div>

    <!-- 使用Element Plus的Container布局组件 -->
    <el-container v-if="!route.meta.hideLayout" style="height: 100vh; position: relative; z-index: 1;">

      <!-- 一级全局导航 (Global Sidebar) -->
      <el-aside width="80px" class="global-sidebar glass-panel">
        <div class="global-nav-item" :class="{ active: route.path === '/home' }" @click="router.push('/home')">
          <el-icon>
            <HomeFilled />
          </el-icon>
        </div>
        <div class="global-nav-item" :class="{ active: route.path === '/todo' }" @click="router.push('/todo')">
          <el-icon>
            <Grid />
          </el-icon>
        </div>
        <div class="global-nav-item" :class="{ active: route.path === '/ai' }" @click="router.push('/ai')">
          <el-icon>
            <ChatRound />
          </el-icon>
        </div>
        <div class="global-nav-item" :class="{ active: route.path === '/about' }" @click="router.push('/about')">
          <el-icon>
            <Document />
          </el-icon>
        </div>
        <div style="flex: 1"></div>

        <!-- Settings Dropdown -->
        <el-dropdown trigger="click" placement="right-start" popper-class="glass-dropdown" @command="handleCommand">
          <div class="global-nav-item setting-btn">
            <el-icon>
              <Setting />
            </el-icon>
          </div>
          <template #dropdown>
            <el-dropdown-menu>
              <el-dropdown-item command="profile">
                <el-icon>
                  <User />
                </el-icon>个人中心
              </el-dropdown-item>
              <el-dropdown-item command="theme">
                <el-icon>
                  <Moon />
                </el-icon>深色模式
              </el-dropdown-item>
              <el-dropdown-item divided command="logout" class="danger-item">
                <el-icon>
                  <SwitchButton />
                </el-icon>退出登录
              </el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>
      </el-aside>

      <!-- 二级侧边栏 (AI页面专属，仿豆包) -->
      <el-aside v-if="route.path === '/ai'" width="260px" class="doubao-sidebar glass-panel-light">
        <!-- 顶部Logo与新对话 -->
        <div class="sidebar-header">
          <div class="user-profile">
            <el-avatar :size="32" :src="userStore.userAvatar" />
            <span class="username">{{ userStore.userNickname }}</span>
          </div>

          <el-button class="new-chat-btn" @click="handleNewChat">
            <el-icon>
              <Plus />
            </el-icon>
            <span>新对话</span>
          </el-button>
        </div>

        <!-- 导航菜单 -->
        <div class="nav-section">
          <div class="nav-item active">
            <el-icon>
              <ChatRound />
            </el-icon>
            <span>AI 创作</span>
          </div>
          <div class="nav-item">
            <el-icon>
              <Document />
            </el-icon>
            <span>云盘</span>
          </div>
        </div>

        <!-- 历史对话 -->
        <div class="history-section">
          <div class="section-title">历史对话</div>
          <div class="history-list">
            <div 
              v-for="item in chatStore.sortedSessions" 
              :key="item.id" 
              class="history-item" 
              :class="{ active: item.id === chatStore.currentSessionId }"
              @click="handleHistoryClick(item)">
              {{ item.title }}
            </div>
            <div v-if="chatStore.sortedSessions.length === 0" class="empty-history">
              暂无历史记录
            </div>
          </div>
        </div>
      </el-aside>

      <!-- 主内容区 -->
      <el-main class="main-content">
        <!-- 使用RouterView组件显示当前路由对应的组件，并使用KeepAlive缓存AIView -->
        <router-view v-slot="{ Component }">
          <keep-alive include="AIView">
            <component :is="Component" />
          </keep-alive>
        </router-view>
      </el-main>
    </el-container>

    <!-- 全屏布局（用于登录页） -->
    <router-view v-else />
  </div>
</template>

<style>
/* 全局样式重置 */
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

html,
body {
  height: 100%;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
  background-color: #f0f4f8;
  /* 浅灰底色作为兜底 */
  color: #1f2937;
  overflow: hidden;
}

.app-container {
  height: 100%;
  position: relative;
  overflow: hidden;
}

/* 流体背景动画 */
.liquid-background {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  overflow: hidden;
  z-index: 0;
  background: linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%);
}

.blob {
  position: absolute;
  border-radius: 50%;
  filter: blur(60px);
  opacity: 0.6;
  animation: float 20s infinite alternate;
}

.blob-1 {
  top: -10%;
  left: -10%;
  width: 50vw;
  height: 50vw;
  background: linear-gradient(135deg, #a18cd1 0%, #fbc2eb 100%);
  animation-duration: 25s;
}

.blob-2 {
  bottom: -10%;
  right: -10%;
  width: 40vw;
  height: 40vw;
  background: linear-gradient(135deg, #84fab0 0%, #8fd3f4 100%);
  animation-duration: 30s;
  animation-delay: -5s;
}

.blob-3 {
  top: 40%;
  left: 40%;
  width: 30vw;
  height: 30vw;
  background: linear-gradient(135deg, #e0c3fc 0%, #8ec5fc 100%);
  animation-duration: 20s;
  animation-delay: -10s;
}

@keyframes float {
  0% {
    transform: translate(0, 0) scale(1);
  }

  33% {
    transform: translate(30px, -50px) scale(1.1);
  }

  66% {
    transform: translate(-20px, 20px) scale(0.9);
  }

  100% {
    transform: translate(0, 0) scale(1);
  }
}

/* 玻璃拟态通用类 */
.glass-panel {
  background: rgba(255, 255, 255, 0.25);
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
  border-right: 1px solid rgba(255, 255, 255, 0.3);
  box-shadow: 0 4px 30px rgba(0, 0, 0, 0.05);
}

.glass-panel-light {
  background: rgba(255, 255, 255, 0.4);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  border-right: 1px solid rgba(255, 255, 255, 0.3);
}

/* Dropdown Styles */
:global(.glass-dropdown) {
  background: rgba(255, 255, 255, 0.8) !important;
  backdrop-filter: blur(12px) !important;
  border: 1px solid rgba(255, 255, 255, 0.5) !important;
  border-radius: 12px !important;
  padding: 8px !important;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.1) !important;
}

:global(.glass-dropdown .el-dropdown-menu__item) {
  border-radius: 8px;
  margin-bottom: 2px;
  color: #475569;
}

:global(.glass-dropdown .el-dropdown-menu__item:hover) {
  background: rgba(37, 99, 235, 0.1) !important;
  color: #2563eb !important;
}

:global(.glass-dropdown .danger-item) {
  color: #ef4444;
}

:global(.glass-dropdown .danger-item:hover) {
  background: rgba(239, 68, 68, 0.1) !important;
  color: #ef4444 !important;
}

/* 一级全局侧边栏 */
.global-sidebar {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 24px 0;
  z-index: 20;
}

.global-nav-item {
  width: 48px;
  height: 48px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 16px;
  margin-bottom: 16px;
  cursor: pointer;
  color: #5c6b7f;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  background: rgba(255, 255, 255, 0.1);
}

.global-nav-item:hover {
  background: rgba(255, 255, 255, 0.5);
  color: #2563eb;
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(37, 99, 235, 0.1);
}

.global-nav-item.active {
  background: rgba(255, 255, 255, 0.8);
  color: #2563eb;
  box-shadow: 0 8px 20px rgba(37, 99, 235, 0.15);
}

.global-nav-item .el-icon {
  font-size: 24px;
}

/* 二级侧边栏 */
.doubao-sidebar {
  display: flex;
  flex-direction: column;
  padding: 20px;
  transition: width 0.3s;
}

.sidebar-header {
  margin-bottom: 24px;
}

.user-profile {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 20px;
  font-weight: 600;
  font-size: 15px;
  color: #334155;
  padding: 8px;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.3);
}

.user-profile .username {
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.logout-icon {
  cursor: pointer;
  color: #94a3b8;
  transition: color 0.2s;
}

.logout-icon:hover {
  color: #ef4444;
}

.new-chat-btn {
  width: 100%;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  border: none;
  border-radius: 16px;
  padding: 12px;
  justify-content: center;
  font-weight: 600;
  transition: all 0.3s ease;
  box-shadow: 0 4px 15px rgba(118, 75, 162, 0.3);
}

.new-chat-btn:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(118, 75, 162, 0.4);
  background: linear-gradient(135deg, #764ba2 0%, #667eea 100%);
  color: white;
}

/* 导航项 */
.nav-section {
  margin-bottom: 24px;
}

.nav-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 16px;
  border-radius: 12px;
  cursor: pointer;
  color: #64748b;
  font-size: 14px;
  transition: all 0.2s;
  margin-bottom: 4px;
}

.nav-item:hover {
  background: rgba(255, 255, 255, 0.4);
  color: #334155;
}

.nav-item.active {
  background: rgba(255, 255, 255, 0.6);
  color: #2563eb;
  font-weight: 600;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
}

/* 历史记录 */
.history-section {
  flex: 1;
  overflow-y: auto;
  padding-right: 4px;
}

/* 自定义滚动条 */
.history-section::-webkit-scrollbar {
  width: 4px;
}

.history-section::-webkit-scrollbar-thumb {
  background: rgba(0, 0, 0, 0.1);
  border-radius: 4px;
}

.section-title {
  font-size: 12px;
  color: #94a3b8;
  margin-bottom: 12px;
  padding-left: 12px;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.history-list {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.history-item {
  padding: 10px 16px;
  border-radius: 12px;
  font-size: 13px;
  color: #475569;
  cursor: pointer;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  transition: all 0.2s;
}

.history-item:hover {
  background: rgba(255, 255, 255, 0.4);
  transform: translateX(4px);
}

.history-item.active {
  background: rgba(37, 99, 235, 0.15);
  color: #2563eb;
  font-weight: 600;
}

.empty-history {
  padding: 20px;
  text-align: center;
  color: #94a3b8;
  font-size: 13px;
  background: rgba(255, 255, 255, 0.2);
  border-radius: 12px;
  margin: 10px;
}

/* 主内容区 */
.main-content {
  padding: 0 !important;
  background-color: transparent !important;
  /* 让背景透出来 */
}
</style>
