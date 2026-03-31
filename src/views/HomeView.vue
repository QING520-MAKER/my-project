<script setup>
import { ref, onMounted, computed } from 'vue'
import { useRouter } from 'vue-router'
import { useUserStore } from '../stores/user'
import {
  ChatDotRound,
  Tickets,
  Bell,
  Reading,
  PartlyCloudy,
  ArrowRight,
  DataBoard
} from '@element-plus/icons-vue'

const router = useRouter()
const userStore = useUserStore()
const currentDate = ref(new Date())

// 每分钟更新时间
setInterval(() => {
  currentDate.value = new Date()
}, 60000)

// 动态问候语
const greeting = computed(() => {
  const hour = currentDate.value.getHours()
  if (hour < 12) return '早上好'
  if (hour < 18) return '下午好'
  return '晚上好'
})

// 模拟天气
const weather = {
  temp: '23°C',
  desc: '多云',
  icon: PartlyCloudy
}

// 快捷操作
const quickActions = [
  {
    title: 'AI 智能助手',
    desc: '解答学术问题、代码调试或闲聊',
    icon: ChatDotRound,
    route: '/ai',
    color: '#8B5CF6'
  },
  {
    title: '校园事务大厅',
    desc: '教务查询、生活服务一站式办理',
    icon: DataBoard,
    route: '/todo',
    color: '#3B82F6'
  },
  {
    title: '请假申请',
    desc: '在线提交请假流程，实时查看进度',
    icon: Tickets,
    route: '/todo/leave',
    color: '#F59E0B'
  },
  {
    title: '关于项目',
    desc: '技术亮点与版本信息',
    icon: Reading,
    route: '/about',
    color: '#10B981'
  }
]

// 最近通知（模拟）
const notifications = [
  { id: 1, title: '您的请假申请已通过辅导员审批', time: '10分钟前', type: 'success' },
  { id: 2, title: '图书馆《Vue.js设计与实现》即将到期', time: '2小时前', type: 'warning' },
  { id: 3, title: '教务处发布了新的选课通知', time: '昨天', type: 'info' }
]

const navigateTo = (path) => {
  router.push(path)
}
</script>

<template>
  <div class="home-dashboard">
    <!-- 头部区域 -->
    <div class="dashboard-header">
      <div class="greeting-section">
        <h1 class="greeting-text">
          {{ greeting }}，<span class="username">{{ userStore.userNickname }}</span>
        </h1>
        <p class="date-text">
          {{ currentDate.toLocaleDateString('zh-CN', {
            weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
          }) }}
        </p>
      </div>
      <div class="weather-widget glass-panel-sm">
        <el-icon :size="24" class="weather-icon">
          <component :is="weather.icon" />
        </el-icon>
        <div class="weather-info">
          <span class="weather-temp">{{ weather.temp }}</span>
          <span class="weather-desc">{{ weather.desc }}</span>
        </div>
      </div>
    </div>

    <!-- 主内容网格 -->
    <div class="dashboard-grid">
      <!-- 左侧：快捷操作 -->
      <section class="quick-actions-section">
        <h2 class="section-title">快捷访问</h2>
        <div class="actions-grid">
          <div v-for="(action, index) in quickActions" :key="index" class="action-card glass-panel"
            @click="navigateTo(action.route)">
            <div class="icon-wrapper" :style="{ background: action.color + '20', color: action.color }">
              <el-icon :size="28">
                <component :is="action.icon" />
              </el-icon>
            </div>
            <div class="action-info">
              <h3>{{ action.title }}</h3>
              <p>{{ action.desc }}</p>
            </div>
            <div class="arrow-icon">
              <el-icon>
                <ArrowRight />
              </el-icon>
            </div>
          </div>
        </div>
      </section>

      <!-- 右侧：通知与语录 -->
      <aside class="sidebar-section">
        <!-- Notifications -->
        <div class="notifications-card glass-panel">
          <div class="card-header">
            <h3><el-icon>
                <Bell />
              </el-icon> 最新消息</h3>
            <span class="badge">3</span>
          </div>
          <div class="notification-list">
            <div v-for="note in notifications" :key="note.id" class="notification-item">
              <div class="dot" :class="note.type"></div>
              <div class="note-content">
                <p class="note-title">{{ note.title }}</p>
                <span class="note-time">{{ note.time }}</span>
              </div>
            </div>
          </div>
        </div>

        <!-- Daily Quote -->
        <div class="quote-card glass-panel">
          <p class="quote-text">“学习不是为了填满水桶，而是为了点燃火种。”</p>
          <p class="quote-author">— 普鲁塔克</p>
        </div>
      </aside>
    </div>
  </div>
</template>

<style scoped>
.home-dashboard {
  padding: 2rem;
  max-width: 1400px;
  margin: 0 auto;
  min-height: 100vh;
  color: #1e293b;
}

/* 头部 */
.dashboard-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  margin-bottom: 3rem;
}

.greeting-text {
  font-size: 2.5rem;
  font-weight: 800;
  margin-bottom: 0.5rem;
  color: #0f172a;
}

.username {
  background: linear-gradient(135deg, #0EA5E9 0%, #0284C7 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
}

.date-text {
  font-size: 1.1rem;
  color: #64748b;
  font-weight: 500;
}

.weather-widget {
  display: flex;
  align-items: center;
  gap: 1rem;
  padding: 1rem 1.5rem;
  border-radius: 20px;
  color: #0f172a;
}

.weather-info {
  display: flex;
  flex-direction: column;
}

.weather-temp {
  font-weight: 800;
  font-size: 1.2rem;
}

.weather-desc {
  font-size: 0.9rem;
  color: #64748b;
}

/* 网格布局 */
.dashboard-grid {
  display: grid;
  grid-template-columns: 2fr 1fr;
  gap: 2rem;
}

.section-title {
  font-size: 1.5rem;
  font-weight: 700;
  margin-bottom: 1.5rem;
  color: #334155;
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.section-title::before {
  content: '';
  display: block;
  width: 6px;
  height: 24px;
  background: #0EA5E9;
  border-radius: 3px;
}

/* 操作网格 */
.actions-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
  gap: 1.5rem;
}

.action-card {
  display: flex;
  align-items: center;
  padding: 1.5rem;
  border-radius: 20px;
  cursor: pointer;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  position: relative;
  background: rgba(255, 255, 255, 0.6);
  border: 1px solid rgba(255, 255, 255, 0.4);
}

.action-card:hover {
  transform: translateY(-5px);
  background: rgba(255, 255, 255, 0.85);
  box-shadow: 0 15px 30px rgba(0, 0, 0, 0.08);
}

.icon-wrapper {
  width: 64px;
  height: 64px;
  border-radius: 18px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-right: 1.25rem;
  transition: transform 0.3s ease;
}

.action-card:hover .icon-wrapper {
  transform: scale(1.1) rotate(5deg);
}

.action-info h3 {
  font-size: 1.15rem;
  font-weight: 700;
  margin-bottom: 0.35rem;
  color: #1e293b;
}

.action-info p {
  font-size: 0.9rem;
  color: #64748b;
  line-height: 1.4;
}

.arrow-icon {
  margin-left: auto;
  opacity: 0;
  transform: translateX(-10px);
  transition: all 0.3s ease;
  color: #94a3b8;
}

.action-card:hover .arrow-icon {
  opacity: 1;
  transform: translateX(0);
}

/* Sidebar Section */
.sidebar-section {
  display: flex;
  flex-direction: column;
  gap: 2rem;
}

.notifications-card {
  padding: 1.5rem;
  border-radius: 20px;
  background: rgba(255, 255, 255, 0.5);
  border: 1px solid rgba(255, 255, 255, 0.3);
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1.5rem;
  font-weight: 700;
  color: #334155;
}

.card-header h3 {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 1.1rem;
}

.badge {
  background: #ef4444;
  color: white;
  padding: 0.2rem 0.6rem;
  border-radius: 12px;
  font-size: 0.75rem;
  font-weight: 700;
}

.notification-list {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.notification-item {
  display: flex;
  gap: 1rem;
  align-items: flex-start;
  padding: 0.8rem;
  border-radius: 12px;
  transition: background 0.2s;
}

.notification-item:hover {
  background: rgba(255, 255, 255, 0.4);
}

.dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  margin-top: 8px;
  flex-shrink: 0;
  box-shadow: 0 0 0 2px rgba(255, 255, 255, 0.5);
}

.dot.success {
  background: #10b981;
}

.dot.warning {
  background: #f59e0b;
}

.dot.info {
  background: #3b82f6;
}

.note-title {
  font-size: 0.95rem;
  color: #334155;
  margin-bottom: 0.25rem;
  line-height: 1.4;
  font-weight: 500;
}

.note-time {
  font-size: 0.8rem;
  color: #94a3b8;
}

.quote-card {
  padding: 2.5rem 2rem;
  border-radius: 20px;
  background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%);
  color: white;
  text-align: center;
  box-shadow: 0 10px 30px rgba(99, 102, 241, 0.3);
  position: relative;
  overflow: hidden;
}

.quote-card::before {
  content: '"';
  position: absolute;
  top: -20px;
  left: 20px;
  font-size: 150px;
  font-family: serif;
  color: rgba(255, 255, 255, 0.1);
  pointer-events: none;
}

.quote-text {
  font-size: 1.2rem;
  font-style: italic;
  margin-bottom: 1.5rem;
  line-height: 1.6;
  font-weight: 500;
  position: relative;
  z-index: 1;
}

.quote-author {
  font-size: 0.95rem;
  opacity: 0.9;
  font-weight: 600;
}

/* 工具类 */
.glass-panel {
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
}

.glass-panel-sm {
  background: rgba(255, 255, 255, 0.4);
  backdrop-filter: blur(8px);
  border: 1px solid rgba(255, 255, 255, 0.2);
}

@media (max-width: 1024px) {
  .dashboard-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 768px) {
  .dashboard-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 1.5rem;
  }

  .greeting-text {
    font-size: 2rem;
  }

  .home-dashboard {
    padding: 1.5rem;
  }
}
</style>