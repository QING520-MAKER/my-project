<script>
export default {
  name: 'AIView'
}
</script>

<script setup>
import { ref, onMounted, nextTick, onUnmounted, computed } from 'vue'
import { Refresh, Microphone, Mute, Promotion } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import { AudioRecorder } from '../utils/audio-recorder'
import { IatWebsocket } from '../utils/iat'
import logoImg from '../assets/logo.png'
import MarkdownIt from 'markdown-it'
import hljs from 'highlight.js'
import 'highlight.js/styles/atom-one-dark.css'

// 初始化 Markdown 解析器
const md = new MarkdownIt({
  html: false,
  linkify: true,
  typographer: true,
  highlight: function (str, lang) {
    if (lang && hljs.getLanguage(lang)) {
      try {
        return '<pre class="hljs"><code>' +
          hljs.highlight(str, { language: lang, ignoreIllegals: true }).value +
          '</code></pre>';
      } catch (__) { }
    }
    return '<pre class="hljs"><code>' + md.utils.escapeHtml(str) + '</code></pre>';
  }
})

// 语音听写配置
const IAT_CONFIG = {
  appId: '8d81f5ce',
  apiSecret: 'OGJkZDJhMWQ5ZWE1YzRkYjFkZTg1ZWI0',
  apiKey: '3ae52f7a84e315722cc9ca015d40bb36'
}

// 状态定义
const messages = ref([])
const inputMessage = ref('')
const scroller = ref(null) // 重命名自 chatContainer
const isGenerating = ref(false)
const isRecording = ref(false)
const recorder = ref(null)
const iatWs = ref(null)
let abortController = null
const currentSessionId = ref(null)

// 是否显示欢迎页（无消息时显示）
const showWelcome = computed(() => messages.value.length === 0)

// 监听全局新建对话事件（来自Sidebar）
onMounted(() => {
  window.addEventListener('trigger-new-chat', startNewChat)
  window.addEventListener('switch-session', handleSwitchSession)
  scrollToBottom()
})

onUnmounted(() => {
  window.removeEventListener('trigger-new-chat', startNewChat)
  window.removeEventListener('switch-session', handleSwitchSession)
  if (abortController) abortController.abort()
  stopRecording()
})

// 切换会话
const handleSwitchSession = async (event) => {
  const sessionId = event.detail
  if (sessionId === currentSessionId.value) return

  currentSessionId.value = sessionId
  await loadMessages(sessionId)
}

// 加载消息
const loadMessages = async (sessionId) => {
  try {
    const res = await fetch(`/api/sessions/${sessionId}/messages`)
    if (res.ok) {
      messages.value = await res.json()
      scrollToBottom()
    }
  } catch (e) {
    console.error('Failed to load messages', e)
  }
}

// 开启新对话
const startNewChat = () => {
  if (isGenerating.value) return
  currentSessionId.value = null
  messages.value = [] // 清空消息，触发显示Welcome页
  ElMessage.success('已开启新对话')
}

// 滚动到底部
const scrollToBottom = () => {
  nextTick(() => {
    if (scroller.value && messages.value.length > 0) {
      // 滚动到最后一个元素，并附加一个偏移量以确保完全可见
      scroller.value.scrollToBottom()
    }
  })
}

// 发送消息
const sendMessage = async () => {
  if (!inputMessage.value.trim() || isGenerating.value) return

  const content = inputMessage.value.trim()
  inputMessage.value = ''
  isGenerating.value = true

  // 添加用户消息
  messages.value.push({
    id: Date.now(),
    role: 'user',
    content: content,
    timestamp: new Date().toLocaleString()
  })
  scrollToBottom()

  // 准备AI回复占位
  const aiReply = {
    id: Date.now() + 1,
    role: 'assistant',
    content: '',
    timestamp: new Date().toLocaleString()
  }
  messages.value.push(aiReply)

  // 准备发送给后端的上下文
  const context = messages.value
    .slice(0, -1)
    .filter(msg => msg.role === 'user' || msg.role === 'assistant')
    .map(msg => ({ role: msg.role, content: msg.content }))

  try {
    // 如果是新会话，先创建会话
    if (!currentSessionId.value) {
      const sessionRes = await fetch('/api/sessions', { method: 'POST' })
      if (sessionRes.ok) {
        const session = await sessionRes.json()
        currentSessionId.value = session.id
        // 通知Sidebar刷新列表
        window.dispatchEvent(new Event('refresh-history'))
      }
    }

    abortController = new AbortController()
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messages: context,
        sessionId: currentSessionId.value
      }),
      signal: abortController.signal
    })

    // 再次刷新列表以更新标题（因为第一条消息会生成标题）
    setTimeout(() => window.dispatchEvent(new Event('refresh-history')), 1000)

    if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`)

    const reader = response.body.getReader()
    const decoder = new TextDecoder()

    // 流式打字机效果缓冲队列
    const bufferQueue = []
    let isTyping = false

    const processBuffer = async () => {
      if (isTyping || bufferQueue.length === 0) return
      isTyping = true

      while (bufferQueue.length > 0) {
        const char = bufferQueue.shift()
        aiReply.content += char
        // 每次更新都强制触发响应式更新
        messages.value = [...messages.value]
        scrollToBottom()
        // 模拟打字速度：随机 10-30ms
        await new Promise(resolve => setTimeout(resolve, Math.random() * 20 + 10))
      }

      isTyping = false
    }

    while (true) {
      const { done, value } = await reader.read()
      if (done) break

      const chunk = decoder.decode(value)
      const lines = chunk.split('\n')

      for (const line of lines) {
        if (line.startsWith('data: ')) {
          const dataStr = line.slice(6).trim()
          if (dataStr === '[DONE]') {
            // 等待缓冲区处理完毕
            const checkDone = setInterval(() => {
              if (bufferQueue.length === 0 && !isTyping) {
                clearInterval(checkDone)
                isGenerating.value = false
              }
            }, 100)
            return
          }
          try {
            const data = JSON.parse(dataStr)
            if (data.content) {
              // 将内容按字符推入缓冲队列
              for (const char of data.content) {
                bufferQueue.push(char)
              }
              processBuffer()
            }
          } catch (e) {
            console.error('Error parsing SSE data:', e)
          }
        }
      }
    }
  } catch (error) {
    if (error.name !== 'AbortError') {
      console.error('Fetch Error:', error)
      ElMessage.error('连接发生错误')
      aiReply.content += '\n[连接发生错误]'
    }
  } finally {
    // 移除这里的 isGenerating.value = false，改为在 [DONE] 处处理
    abortController = null
  }
}

// 录音功能
const toggleRecording = async () => {
  if (isRecording.value) stopRecording()
  else startRecording()
}

const startRecording = async () => {
  try {
    isRecording.value = true
    recorder.value = new AudioRecorder()
    iatWs.value = new IatWebsocket(IAT_CONFIG)
    iatWs.value.connect()

    let isFirstFrame = true
    iatWs.value.onTextChange = (text) => {
      inputMessage.value += text
    }

    await recorder.value.start()
    recorder.value.onDataAvailable = (buffer) => {
      if (iatWs.value?.socket?.readyState === WebSocket.OPEN) {
        iatWs.value.sendAudio(buffer, isFirstFrame ? 0 : 1)
        isFirstFrame = false
      }
    }
    ElMessage.success('开始录音...')
  } catch (e) {
    console.error(e)
    ElMessage.error('无法启动录音')
    isRecording.value = false
  }
}

const stopRecording = () => {
  if (!isRecording.value) return
  isRecording.value = false
  if (iatWs.value) {
    iatWs.value.sendAudio(new Int16Array(0), 2)
    setTimeout(() => iatWs.value?.close(), 1000)
  }
  recorder.value?.stop()
}
</script>

<template>
  <div class="doubao-container glass-container">
    <!-- 欢迎页 (空状态) -->
    <div v-if="showWelcome" class="welcome-screen">
      <h1 class="welcome-title glass-text">有什么我能帮你的吗？</h1>
    </div>

    <!-- 聊天记录区域 (Virtual Scroller) -->
    <DynamicScroller v-else class="chat-flow" ref="scroller" :items="messages" :min-item-size="60" key-field="id">
      <template v-slot="{ item, index, active }">
        <DynamicScrollerItem :item="item" :active="active" :size-dependencies="[
          item.content,
          item.role
        ]" :data-index="index">
          <div :class="['message-row', item.role]">
            <!-- 头像 -->
            <div class="avatar-col">
              <div v-if="item.role === 'assistant'" class="ai-avatar glass-avatar">
                <img :src="logoImg" alt="AI" />
              </div>
              <div v-else class="user-avatar glass-avatar">
                <img src="https://cube.elemecdn.com/0/88/03b0d39583f48206768a7534e55bcpng.png" alt="Me" />
              </div>
            </div>

            <!-- 消息气泡 -->
            <div class="content-col">
              <div class="bubble glass-bubble" :class="item.role">
                <div class="markdown-body" v-html="md.render(item.content)"></div>
                <span v-if="item.role === 'assistant' && isGenerating && index === messages.length - 1 && !item.content"
                  class="cursor">|</span>
              </div>
            </div>
          </div>
        </DynamicScrollerItem>
      </template>
      <template #after>
        <div style="height: 180px;"></div>
      </template>
    </DynamicScroller>

    <!-- 底部悬浮输入框 -->
    <div class="input-wrapper">
      <div class="input-card glass-input">
        <!-- 输入框 -->
        <textarea v-model="inputMessage" class="custom-textarea" placeholder="发消息"
          @keydown.enter.prevent="sendMessage"></textarea>

        <!-- 底部右侧按钮 -->
        <div class="toolbar-right">
          <div class="send-actions">
            <div class="icon-btn voice-btn" :class="{ recording: isRecording }" @click="toggleRecording">
              <el-icon>
                <Microphone />
              </el-icon>
            </div>
            <div class="icon-btn send-btn" :class="{ active: inputMessage.trim() }" @click="sendMessage">
              <el-icon v-if="!isGenerating">
                <Promotion />
              </el-icon>
              <el-icon v-else class="spinning">
                <Refresh />
              </el-icon>
            </div>
          </div>
        </div>
      </div>
      <div class="footer-tip">AI 生成的内容可能不准确，请核对重要信息</div>
    </div>
  </div>
</template>

<style scoped>
.doubao-container {
  display: flex;
  flex-direction: column;
  height: 100%;
  position: relative;
  background-color: transparent;
  /* 透明背景以显示全局流体 */
}

/* 欢迎页样式 */
.welcome-screen {
  flex: 1;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  padding-bottom: 120px;
}

.welcome-title {
  font-size: 32px;
  font-weight: 700;
  color: #334155;
  margin-bottom: 40px;
  text-shadow: 0 2px 4px rgba(255, 255, 255, 0.5);
}

/* 聊天流样式 */
.chat-flow {
  flex: 1;
  /* overflow-y: auto;  <-- Removed for virtual scroller */
  padding: 20px 20px 0 20px;
  /* 底部内边距减少，因为现在使用了占位符 */
  max-width: 900px;
  margin: 0 auto;
  width: 100%;
}

.message-row {
  display: flex;
  gap: 16px;
  padding-bottom: 24px;
  /* 从 margin-bottom 改为 padding-bottom 以确保高度测量准确 */
}

.message-row.user {
  flex-direction: row-reverse;
}

.avatar-col img {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  object-fit: cover;
  border: 2px solid rgba(255, 255, 255, 0.8);
  box-shadow: 0 4px 10px rgba(0, 0, 0, 0.1);
}

.content-col {
  max-width: 80%;
}

/* 玻璃气泡 */
.bubble {
  padding: 16px 20px;
  border-radius: 16px;
  font-size: 15px;
  line-height: 1.6;
  position: relative;
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  box-shadow: 0 4px 15px rgba(0, 0, 0, 0.05);
}

.user .bubble {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  border-radius: 16px 16px 4px 16px;
  border: 1px solid rgba(255, 255, 255, 0.2);
}

/* 覆盖 markdown 内部样式以适应深色背景 */
.user .bubble :deep(.markdown-body) {
  color: white;
}

.assistant .bubble {
  background: rgba(255, 255, 255, 0.7);
  color: #1e293b;
  border-radius: 16px 16px 16px 4px;
  border: 1px solid rgba(255, 255, 255, 0.5);
}

/* 底部输入框样式 */
.input-wrapper {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  padding: 24px;
  background: linear-gradient(to bottom, rgba(255, 255, 255, 0) 0%, rgba(255, 255, 255, 0.8) 40%, rgba(255, 255, 255, 0.95) 100%);
  display: flex;
  flex-direction: column;
  align-items: center;
  z-index: 100;
}

.input-card {
  width: 100%;
  max-width: 800px;
  background: rgba(255, 255, 255, 0.65);
  backdrop-filter: blur(20px);
  -webkit-backdrop-filter: blur(20px);
  border-radius: 24px;
  box-shadow: 0 8px 32px rgba(31, 38, 135, 0.1);
  border: 1px solid rgba(255, 255, 255, 0.6);
  padding: 16px 20px;
  position: relative;
  transition: all 0.3s ease;
}

.input-card:focus-within {
  box-shadow: 0 12px 40px rgba(31, 38, 135, 0.15);
  background: rgba(255, 255, 255, 0.85);
  border-color: rgba(255, 255, 255, 0.9);
  transform: translateY(-2px);
}

.custom-textarea {
  width: 100%;
  border: none;
  outline: none;
  resize: none;
  height: 50px;
  font-size: 16px;
  font-family: inherit;
  margin: 8px 0;
  padding: 0;
  background: transparent;
  color: #334155;
}

.custom-textarea::placeholder {
  color: #94a3b8;
}

.toolbar-right {
  display: flex;
  justify-content: flex-end;
  align-items: center;
  margin-top: 8px;
}

.send-actions {
  display: flex;
  align-items: center;
  gap: 12px;
}

.icon-btn {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  background: rgba(255, 255, 255, 0.5);
  color: #64748b;
  border: 1px solid rgba(255, 255, 255, 0.5);
}

.icon-btn:hover {
  background: white;
  transform: scale(1.1);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
}

.send-btn.active {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  border: none;
  box-shadow: 0 4px 15px rgba(118, 75, 162, 0.3);
}

.voice-btn.recording {
  background: #fee2e2;
  color: #ef4444;
  animation: pulse 1.5s infinite;
}

.footer-tip {
  font-size: 12px;
  color: #64748b;
  margin-top: 16px;
  text-shadow: 0 1px 2px rgba(255, 255, 255, 0.8);
}

.cursor {
  display: inline-block;
  width: 2px;
  height: 16px;
  background: currentColor;
  animation: blink 1s infinite;
  vertical-align: middle;
}

@keyframes blink {

  0%,
  100% {
    opacity: 1;
  }

  50% {
    opacity: 0;
  }
}

@keyframes pulse {
  0% {
    transform: scale(1);
  }

  50% {
    transform: scale(1.1);
  }

  100% {
    transform: scale(1);
  }
}

.spinning {
  animation: rotate 1s linear infinite;
}

@keyframes rotate {
  from {
    transform: rotate(0deg);
  }

  to {
    transform: rotate(360deg);
  }
}
</style>
