<script>
export default {
  name: 'AIView'
}
</script>

<script setup>
import { ref, onMounted, nextTick, onUnmounted, computed, watch } from 'vue'
import { Refresh, Microphone, Mute, Promotion } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import { AudioRecorder } from '../utils/audio-recorder'
import { IatWebsocket } from '../utils/iat'
import { useChatStore } from '../stores/chat'
import logoImg from '../assets/logo.png'
import MarkdownIt from 'markdown-it'
import hljs from 'highlight.js'
import 'highlight.js/styles/atom-one-dark.css'

// 使用 chat store
const chatStore = useChatStore()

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

// 本地状态（仅用于UI控制）
const scroller = ref(null)
const recorder = ref(null)
const iatWs = ref(null)
let abortController = null

// 【重新设计的智能滚动机制】
const scrollToBottom = (force = false) => {
  nextTick(() => {
    if (!scroller.value) return

    // 尝试获取真正的滚动容器（兼容虚拟列表组件内部的实际滚动 div）
    let scrollContainer = scroller.value.$el || scroller.value
    if (scrollContainer && scrollContainer.classList && !scrollContainer.classList.contains('vue-recycle-scroller')) {
      const innerScroller = scrollContainer.querySelector('.vue-recycle-scroller')
      if (innerScroller) scrollContainer = innerScroller
    }

    if (scrollContainer && typeof scrollContainer.scrollTop !== 'undefined') {
      const { scrollTop, scrollHeight, clientHeight } = scrollContainer

      // 容差距离设为200px：距离底部超过200px说明用户划上去了
      const isAtBottom = (scrollHeight - scrollTop - clientHeight) <= 10

      if (!force && !isAtBottom) {
        return // 拦截：用户已向上翻阅，不执行滚动
      }
    }

    // 执行滚动
    if (typeof scroller.value.scrollToBottom === 'function') {
      scroller.value.scrollToBottom()
    } else if (scrollContainer && scrollContainer.scrollHeight) {
      scrollContainer.scrollTop = scrollContainer.scrollHeight
    }
  })
}

// 从 store 获取状态
const messages = computed(() => chatStore.currentMessages)
const inputMessage = computed({
  get: () => chatStore.inputMessage,
  set: (value) => chatStore.setInputMessage(value)
})
const isGenerating = computed(() => chatStore.isGenerating)
const isRecording = computed(() => chatStore.isRecording)

// 是否显示欢迎页（无消息时显示）
const showWelcome = computed(() => !chatStore.hasMessages)

// 监听全局新建对话事件（来自Sidebar）
onMounted(() => {
  // 1. 强制重置生成状态
  chatStore.setGenerating(false)
  if (abortController) {
    abortController.abort()
    abortController = null
  }

  if (scroller.value) {
    scroller.value.scrollToBottom()
  }

  // 2. 监听全局事件
  window.addEventListener('trigger-new-chat', startNewChat)
  window.addEventListener('switch-session', handleSwitchSession)
  window.addEventListener('refresh-history', handleRefreshHistory)

  // 3. 监听消息自动滚动
  watch(() => chatStore.currentMessages, () => {
    // 【关键修复】：绝对不能在这里传 true！否则打字时的每个字符都会强制置底！
    scrollToBottom()
  }, { deep: true })
})

onUnmounted(() => {
  // 销毁时移除监听，防止内存泄漏和多次绑定
  window.removeEventListener('trigger-new-chat', startNewChat)
  window.removeEventListener('switch-session', handleSwitchSession)
  window.removeEventListener('refresh-history', handleRefreshHistory)
  stopRecording()
})

// 切换会话
const handleSwitchSession = async (event) => {
  if (chatStore.isGenerating) {
    if (abortController) abortController.abort()
    chatStore.setGenerating(false)
  }

  chatStore.currentSessionId = event.detail

  // 切换到一个新场景后强行置底
  scrollToBottom(true)
}

// 刷新历史列表
const handleRefreshHistory = () => {
  chatStore.refreshSessions()
}

// 开启新对话
const startNewChat = async () => {
  // 开启新对话时，中断正在进行的请求并重置状态
  if (chatStore.isGenerating) {
    if (abortController) {
      abortController.abort()
    }
    chatStore.setGenerating(false)
  }

  try {
    // 1. 创建新会话
    await chatStore.createSession()

    // 2. 强制刷新列表获取最新数据
    await chatStore.refreshSessions()

    // 3. 将当前选中的会话设置为最新的会话（假设最新创建的在列表第一位返回）
    if (chatStore.sessions && chatStore.sessions.length > 0) {
      chatStore.currentSessionId = chatStore.sessions[0].id
    }

    window.dispatchEvent(new Event('refresh-history'))
  } catch (error) {
    console.error('新建对话失败:', error)
    chatStore.currentSessionId = null
  }

  if (window.innerWidth <= 768) {
    // 移动端开启新对话时，强制滚动到底部以显示输入框
    setTimeout(() => {
      if (scroller.value) {
        scroller.value.scrollToBottom()
      }
    }, 100)
  }
}

// 发送消息
const sendMessage = async () => {
  if (!inputMessage.value.trim() || chatStore.isGenerating) return

  const content = inputMessage.value.trim()
  chatStore.setInputMessage('')
  chatStore.setGenerating(true)

  // 此时一定是有 currentSessionId 的，直接往当前对话塞入消息即可
  const userMessageId = Date.now()
  chatStore.addMessage({
    id: userMessageId,
    role: 'user',
    content: content,
    timestamp: new Date().toLocaleString()
  })

  // 刚发了消息，主动抢夺视线，传 true 强制滚动到底部
  scrollToBottom(true)

  const aiReplyId = Date.now() + 1
  chatStore.addMessage({
    id: aiReplyId,
    role: 'assistant',
    content: '',
    timestamp: new Date().toLocaleString()
  })

  // 准备发送给后端的上下文（排除最后一条空的AI消息）
  const context = chatStore.getContext().slice(0, -1)

  // 用于存储累积的内容（在 try 块外定义，以便 catch 可以访问）
  let accumulatedContent = ''
  let timeoutId = null
  let animationFrameId = null // 新增 rAF ID

  // 清理函数重构
  const cleanup = () => {
    if (animationFrameId) {
      cancelAnimationFrame(animationFrameId)
      animationFrameId = null
    }
    if (timeoutId) {
      clearTimeout(timeoutId)
      timeoutId = null
    }
    chatStore.setGenerating(false)
  }

  try {
    // （删除了原本在这里的 if(!chatStore.currentSessionId) ... 块）

    abortController = new AbortController()

    // 设置超时（60秒）
    timeoutId = setTimeout(() => {
      if (chatStore.isGenerating) {
        console.warn('Request timeout')
        ElMessage.warning('请求超时，请重试')
        cleanup()
        if (accumulatedContent) {
          chatStore.updateMessage(aiReplyId, accumulatedContent + '\n[请求超时]')
        } else {
          chatStore.updateMessage(aiReplyId, '[请求超时，请重试]')
        }
      }
    }, 60000)

    console.log('Fetching /api/chat with:', {
      messages: context.length,
      sessionId: chatStore.currentSessionId
    })

    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messages: context,
        sessionId: chatStore.currentSessionId
      }),
      signal: abortController.signal
    })

    console.log('Response status:', response.status, response.statusText)

    // 再次刷新列表以更新标题（因为第一条消息会生成标题）
    setTimeout(() => window.dispatchEvent(new Event('refresh-history')), 1000)

    if (!response.ok) {
      const errorText = await response.text().catch(() => 'Unknown error')
      console.error('Response error:', errorText)
      throw new Error(`HTTP error! status: ${response.status}, message: ${errorText}`)
    }

    // 检查响应体是否存在
    if (!response.body) {
      throw new Error('Response body is null')
    }

    const reader = response.body.getReader()
    const decoder = new TextDecoder()

    // 流式打字机效果缓冲队列
    const bufferQueue = []
    let streamEnded = false

    // 重构：基于 requestAnimationFrame 的高性能消费队列
    const processBuffer = () => {
      if (bufferQueue.length > 0) {
        // 自适应渲染：如果队列积压多，则每帧多渲染几个字符，防止长文本堆积
        const chunkCount = Math.max(1, Math.ceil(bufferQueue.length / 5));
        for (let i = 0; i < chunkCount && bufferQueue.length > 0; i++) {
          accumulatedContent += bufferQueue.shift();
        }

        // 使用 store 更新消息
        chatStore.updateMessage(aiReplyId, accumulatedContent)
        scrollToBottom()
      }

      // 如果流已结束且队列清空，则结束渲染
      if (streamEnded && bufferQueue.length === 0) {
        cleanup()
        return
      }

      animationFrameId = requestAnimationFrame(processBuffer)
    }

    // 启动 rAF 渲染循环
    animationFrameId = requestAnimationFrame(processBuffer);

    const finishStream = () => {
      streamEnded = true
      // 这里不需要再设置 setInterval 等待，因为 processBuffer 的 rAF 循环会自动检测结束状态
    }

    try {
      while (true) {
        const { done, value } = await reader.read()

        if (done) {
          // 流结束，等待缓冲区处理完毕
          finishStream()
          break
        }

        if (!value) continue

        const chunk = decoder.decode(value, { stream: true })
        const lines = chunk.split('\n')

        for (const line of lines) {
          if (!line.trim()) continue

          if (line.startsWith('data: ')) {
            const dataStr = line.slice(6).trim()
            if (dataStr === '[DONE]') {
              finishStream()
              return
            }

            try {
              const data = JSON.parse(dataStr)

              // 处理错误响应
              if (data.error) {
                console.error('API Error:', data.error)
                ElMessage.error(data.error || '服务器返回错误')
                finishStream()
                chatStore.updateMessage(aiReplyId, accumulatedContent || '[服务器错误]')
                return
              }

              // 处理内容
              if (data.content) {
                // 将内容按字符推入缓冲队列
                for (const char of data.content) {
                  bufferQueue.push(char)
                }
                // 注意：这里删除了 processBuffer() 调用，由 rAF 自动消费
              }
            } catch (e) {
              console.error('Error parsing SSE data:', e, 'Raw data:', dataStr)
              // 如果不是JSON格式，可能是其他格式的数据，尝试直接使用
              if (dataStr && dataStr !== '[DONE]') {
                for (const char of dataStr) {
                  bufferQueue.push(char)
                }
              }
            }
          } else if (line.trim()) {
            // 处理没有 "data: " 前缀的行（某些服务器可能直接发送JSON）
            try {
              const data = JSON.parse(line.trim())
              if (data.content) {
                for (const char of data.content) {
                  bufferQueue.push(char)
                }
              }
            } catch (e) {
              // 忽略解析错误
            }
          }
        }
      }
    } catch (readError) {
      console.error('Error reading stream:', readError)
      if (!streamEnded) {
        finishStream()
        if (accumulatedContent) {
          chatStore.updateMessage(aiReplyId, accumulatedContent + '\n[读取流时发生错误]')
        } else {
          chatStore.updateMessage(aiReplyId, '[读取流时发生错误]')
        }
      }
    }
  } catch (error) {
    if (error.name !== 'AbortError') {
      console.error('Fetch Error:', error)
      ElMessage.error(error.message || '连接发生错误')
      // 如果已经有内容，追加错误信息；否则直接设置错误信息
      const errorMsg = accumulatedContent
        ? accumulatedContent + '\n[连接发生错误]'
        : '[连接发生错误]'
      chatStore.updateMessage(aiReplyId, errorMsg)
    }
    cleanup()
  } finally {
    if (timeoutId) {
      clearTimeout(timeoutId)
      timeoutId = null
    }
    abortController = null
  }
}

// 录音功能
const toggleRecording = async () => {
  if (chatStore.isRecording) stopRecording()
  else startRecording()
}

const startRecording = async () => {
  try {
    chatStore.setRecording(true)
    recorder.value = new AudioRecorder()
    iatWs.value = new IatWebsocket(IAT_CONFIG)
    iatWs.value.connect()

    let isFirstFrame = true
    iatWs.value.onTextChange = (text) => {
      chatStore.setInputMessage(chatStore.inputMessage + text)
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
    chatStore.setRecording(false)
  }
}

const stopRecording = () => {
  if (!chatStore.isRecording) return
  chatStore.setRecording(false)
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
  padding: 5px;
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

/* 找到对应的类名，例如类名是 .input-container，加上 margin-top */
.input-container {
  margin-top: 30px;
  /* 调整这个数值来控制间距 */
  /* 其他已有样式... */
}
</style>
