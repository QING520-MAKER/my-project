<script setup>
import { 
  Connection, 
  Monitor, 
  DataAnalysis, 
  Lightning, 
  Cpu,
  Lock,
  MagicStick,
  Compass,
  Document,
  Tools
} from '@element-plus/icons-vue'

const features = [
  {
    icon: Monitor,
    title: '液态玻璃拟态 UI',
    desc: '采用前沿的 Glassmorphism 设计语言，结合动态流体背景与高斯模糊效果，打造极具现代感与沉浸式的视觉体验。'
  },
  {
    icon: MagicStick,
    title: 'rAF 极致流式渲染',
    desc: '革新传统的 timeout 阻塞渲染，采用 requestAnimationFrame 结合自适应队列，实现长文本高频生成的满帧丝滑打字效果。'
  },
  {
    icon: Compass,
    title: 'ReAct Agent 智能体',
    desc: '构建底层的 Thought-Action-Observation 思考框架，赋予大模型自主分析问题与决策调用外部工具的能力。'
  },
  {
    icon: Document,
    title: '轻型 RAG 知识库',
    desc: '内嵌本地化的向量检索增强引擎，包含文本切片与余弦相似度阈值拦截，向模型注入私域知识，有效消除幻觉。'
  },
  {
    icon: Tools,
    title: '智能工具链 (Tools)',
    desc: '无缝接入本地 Node.js 爬虫、精准计算器等外部工具，大模型可自动挂起到后台执行计算，突破算力与时效性瓶颈。'
  },
  {
    icon: Connection,
    title: 'WebSocket 全双工通信',
    desc: '基于 WebSocket 协议实现前端与星火大模型的实时低延迟连接，同时支持高频语音数据流的即时传输。'
  },
  {
    icon: Cpu,
    title: '虚拟滚动性能优化',
    desc: '集成 Virtual Scroller 技术，仅渲染可视区域内的消息节点，轻松应对长对话场景下的海量 DOM 渲染压力。'
  },
  {
    icon: Lightning,
    title: 'SSE 流式响应',
    desc: '后端采用 Server-Sent Events 技术推送 AI 回复，结合完善的跨域与异常降级策略，保障通信通道的稳健。'
  },
  {
    icon: DataAnalysis,
    title: '轻量级 NoSQL 数据库',
    desc: '自主研发基于 JSON 文件系统的嵌入式数据库引擎，支持原子性读写与数据持久化，零依赖快速部署。'
  },
  {
    icon: Lock,
    title: '企业级安全架构',
    desc: 'API Key 后端代理转发，前端零敏感信息泄露；支持 HMAC-SHA256 鉴权机制，保障通信链路安全。'
  }
]
</script>

<template>
  <div class="about-page">
    <div class="header-section">
      <div class="logo-wrapper">
        <span class="logo-text">Qing Chat</span>
      </div>
      <h1 class="main-title">新一代校园智能助手</h1>
      <p class="subtitle">融合前沿 AI 技术与极致交互体验，重新定义校园生活方式</p>
    </div>

    <div class="tech-grid">
      <div v-for="(item, index) in features" :key="index" class="tech-card glass-panel">
        <div class="icon-box">
          <el-icon :size="28"><component :is="item.icon" /></el-icon>
        </div>
        <h3>{{ item.title }}</h3>
        <p>{{ item.desc }}</p>
      </div>
    </div>

    <div class="footer-info">
      <p>Designed & Developed by <strong>Qing-chat-vue Team</strong></p>
      <p class="version">Current Version 1.0.0 (Beta)</p>
    </div>
  </div>
</template>

<style scoped>
.about-page {
  padding: 4rem 2rem;
  max-width: 1200px;
  margin: 0 auto;
  min-height: 100vh;
  color: #1e293b;
}

.header-section {
  text-align: center;
  margin-bottom: 5rem;
  position: relative;
}

.logo-wrapper {
  display: inline-block;
  background: linear-gradient(135deg, #0EA5E9 0%, #0284C7 100%);
  padding: 0.5rem 1rem;
  border-radius: 12px;
  margin-bottom: 1.5rem;
  box-shadow: 0 10px 25px rgba(14, 165, 233, 0.3);
}

.logo-text {
  color: white;
  font-weight: 800;
  font-size: 1.2rem;
  letter-spacing: 1px;
}

.main-title {
  font-size: 3.5rem;
  font-weight: 800;
  background: linear-gradient(to right, #1e293b, #475569);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  margin-bottom: 1rem;
  letter-spacing: -1px;
}

.subtitle {
  font-size: 1.25rem;
  color: #64748b;
  max-width: 600px;
  margin: 0 auto;
  line-height: 1.6;
}

.tech-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(320px, 1fr));
  gap: 2rem;
  margin-bottom: 5rem;
}

.tech-card {
  padding: 2rem;
  border-radius: 24px;
  transition: all 0.4s cubic-bezier(0.4, 0, 0.2, 1);
  background: rgba(255, 255, 255, 0.6);
  border: 1px solid rgba(255, 255, 255, 0.4);
  position: relative;
  overflow: hidden;
}

.tech-card:hover {
  transform: translateY(-8px);
  background: rgba(255, 255, 255, 0.85);
  box-shadow: 0 20px 40px rgba(0, 0, 0, 0.08);
}

.icon-box {
  width: 56px;
  height: 56px;
  border-radius: 16px;
  background: linear-gradient(135deg, #e0f2fe 0%, #bae6fd 100%);
  color: #0284c7;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 1.5rem;
  transition: transform 0.3s ease;
}

.tech-card:hover .icon-box {
  transform: scale(1.1) rotate(5deg);
  background: linear-gradient(135deg, #0EA5E9 0%, #0284C7 100%);
  color: white;
}

.tech-card h3 {
  font-size: 1.25rem;
  font-weight: 700;
  margin-bottom: 0.75rem;
  color: #0f172a;
}

.tech-card p {
  font-size: 0.95rem;
  color: #64748b;
  line-height: 1.6;
}

.footer-info {
  text-align: center;
  border-top: 1px solid rgba(0, 0, 0, 0.05);
  padding-top: 3rem;
  color: #94a3b8;
}

.footer-info strong {
  color: #475569;
}

.version {
  font-size: 0.85rem;
  margin-top: 0.5rem;
  opacity: 0.8;
}

.glass-panel {
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
}

@media (max-width: 768px) {
  .about-page {
    padding: 2rem 1.5rem;
  }
  
  .main-title {
    font-size: 2.5rem;
  }
  
  .tech-grid {
    grid-template-columns: 1fr;
  }
}
</style>