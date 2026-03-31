<script setup>
import { ref } from 'vue'
import {
  Reading,
  CreditCard,
  Calendar,
  Trophy,
  House,
  Tickets,
  Timer,
  Printer
} from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'

import { useRouter } from 'vue-router'

const router = useRouter()

const services = ref([
  {
    category: '教务服务',
    items: [
      { id: 1, name: '课表查询', icon: Calendar, color: '#409EFF', desc: '查看本学期课程安排' },
      { id: 2, name: '成绩查询', icon: Trophy, color: '#E6A23C', desc: '期末成绩与绩点查询' },
      { id: 3, name: '考试安排', icon: Timer, color: '#F56C6C', desc: '考场与时间安排' },
    ]
  },
  {
    category: '校园生活',
    items: [
      { id: 4, name: '一卡通充值', icon: CreditCard, color: '#67C23A', desc: '在线充值与余额查询' },
      { id: 5, name: '宿舍报修', icon: House, color: '#909399', desc: '宿舍设施故障报修' },
      { id: 6, name: '图书馆选座', icon: Reading, color: '#409EFF', desc: '图书馆座位预约' },
    ]
  },
  {
    category: '行政办理',
    items: [
      { id: 7, name: '请假申请', icon: Tickets, color: '#E6A23C', desc: '学生在线请假' },
      { id: 8, name: '证明打印', icon: Printer, color: '#409EFF', desc: '在读证明自助打印' },
    ]
  }
])

const handleServiceClick = (item) => {
  if (item.name === '请假申请') {
    router.push('/todo/leave')
    return
  }
  ElMessage.success(`正在进入${item.name}系统...`)
}
</script>

<template>
  <div class="campus-affairs">
    <div class="page-header">
      <h1>校园事务大厅</h1>
      <p>一站式校园生活服务平台</p>
    </div>

    <div class="service-container">
      <div v-for="(group, index) in services" :key="index" class="service-group">
        <h2 class="group-title">{{ group.category }}</h2>
        <div class="card-grid">
          <div v-for="item in group.items" :key="item.id" class="service-card glass-panel"
            @click="handleServiceClick(item)">
            <div class="icon-wrapper" :style="{ backgroundColor: item.color + '20', color: item.color }">
              <el-icon :size="24">
                <component :is="item.icon" />
              </el-icon>
            </div>
            <div class="card-content">
              <h3>{{ item.name }}</h3>
              <p>{{ item.desc }}</p>
            </div>
            <div class="hover-arrow">→</div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.campus-affairs {
  padding: 2rem;
  max-width: 1200px;
  margin: 0 auto;
  min-height: 100vh;
}

.page-header {
  margin-bottom: 3rem;
  text-align: center;
}

.page-header h1 {
  font-size: 2.5rem;
  color: #1f2937;
  margin-bottom: 0.5rem;
  font-weight: 800;
}

.page-header p {
  color: #6b7280;
  font-size: 1.1rem;
}

.service-group {
  margin-bottom: 3rem;
}

.group-title {
  font-size: 1.5rem;
  color: #374151;
  margin-bottom: 1.5rem;
  padding-left: 1rem;
  border-left: 4px solid #409EFF;
  font-weight: 700;
}

.card-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 1.5rem;
}

.service-card {
  display: flex;
  align-items: center;
  padding: 1.5rem;
  border-radius: 16px;
  cursor: pointer;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  position: relative;
  overflow: hidden;
  background: rgba(255, 255, 255, 0.6);
  border: 1px solid rgba(255, 255, 255, 0.4);
}

.service-card:hover {
  transform: translateY(-4px);
  background: rgba(255, 255, 255, 0.8);
  box-shadow: 0 10px 25px rgba(0, 0, 0, 0.05);
}

.icon-wrapper {
  width: 56px;
  height: 56px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-right: 1.25rem;
  transition: transform 0.3s ease;
}

.service-card:hover .icon-wrapper {
  transform: scale(1.1) rotate(5deg);
}

.card-content h3 {
  font-size: 1.1rem;
  color: #1f2937;
  margin-bottom: 0.25rem;
  font-weight: 600;
}

.card-content p {
  font-size: 0.875rem;
  color: #6b7280;
  line-height: 1.4;
}

.hover-arrow {
  position: absolute;
  right: 1.5rem;
  opacity: 0;
  transform: translateX(-10px);
  transition: all 0.3s ease;
  color: #9ca3af;
  font-weight: bold;
}

.service-card:hover .hover-arrow {
  opacity: 1;
  transform: translateX(0);
}

/* Glassmorphism utility if not globally available */
.glass-panel {
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
}

@media (max-width: 768px) {
  .campus-affairs {
    padding: 1rem;
  }

  .card-grid {
    grid-template-columns: 1fr;
  }
}
</style>