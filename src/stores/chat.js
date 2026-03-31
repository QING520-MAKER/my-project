import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

/**
 * 对话上下文管理 Store
 * 负责管理会话、消息和对话状态
 * 
 * 使用 pinia-plugin-persistedstate 实现状态持久化
 * 页面刷新后自动恢复状态，无需手动处理
 */
export const useChatStore = defineStore('chat', () => {
  // ==================== 状态定义 ====================

  // 会话列表：存储所有会话信息
  const sessions = ref([])

  // 当前会话ID
  const currentSessionId = ref(null)

  // 消息映射：key为sessionId，value为该会话的消息数组
  const messagesMap = ref(new Map())

  // 是否正在生成回复
  const isGenerating = ref(false)

  // 是否正在录音
  const isRecording = ref(false)

  // 当前输入的消息内容
  const inputMessage = ref('')

  // 会话标题缓存（用于快速显示，避免每次都计算）
  const sessionTitles = ref(new Map())

  // ==================== 计算属性 ====================

  /**
   * 当前会话的消息列表
   */
  const currentMessages = computed(() => {
    if (!currentSessionId.value) return []
    return messagesMap.value.get(currentSessionId.value) || []
  })

  /**
   * 当前会话对象
   */
  const currentSession = computed(() => {
    if (!currentSessionId.value) return null
    return sessions.value.find(s => s.id === currentSessionId.value)
  })

  /**
   * 是否有消息（用于判断是否显示欢迎页）
   */
  const hasMessages = computed(() => {
    return currentMessages.value.length > 0
  })

  /**
   * 会话列表（按更新时间倒序）
   */
  const sortedSessions = computed(() => {
    return [...sessions.value].sort((a, b) => {
      const timeA = new Date(a.updatedAt || a.createdAt || 0)
      const timeB = new Date(b.updatedAt || b.createdAt || 0)
      return timeB - timeA
    })
  })

  // ==================== 会话管理方法 ====================

  /**
   * 创建新会话
   * @param {Object} sessionData - 会话数据（可选）
   * @returns {string} 新会话的ID
   */
  const createSession = async (sessionData = {}) => {
    try {
      // 如果提供了ID，直接使用
      if (sessionData.id) {
        const newSession = {
          id: sessionData.id,
          title: sessionData.title || '新对话',
          createdAt: sessionData.createdAt || new Date().toISOString(),
          updatedAt: sessionData.updatedAt || new Date().toISOString(),
          ...sessionData
        }
        sessions.value.push(newSession)
        messagesMap.value.set(newSession.id, [])
        return newSession.id
      }

      // 否则调用API创建
      const response = await fetch('/api/sessions', { method: 'POST' })
      if (response.ok) {
        const session = await response.json()
        sessions.value.push(session)
        messagesMap.value.set(session.id, [])
        return session.id
      }
      throw new Error('Failed to create session')
    } catch (error) {
      console.error('Error creating session:', error)
      // 如果API失败，创建本地临时会话
      const tempId = `temp_${Date.now()}`
      const tempSession = {
        id: tempId,
        title: '新对话',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        ...sessionData
      }
      sessions.value.push(tempSession)
      messagesMap.value.set(tempId, [])
      return tempId
    }
  }

  /**
   * 切换会话
   * @param {string} sessionId - 会话ID
   */
  const switchSession = async (sessionId) => {
    if (sessionId === currentSessionId.value) return

    currentSessionId.value = sessionId

    // 如果该会话的消息还未加载，则加载消息
    if (!messagesMap.value.has(sessionId)) {
      await loadMessages(sessionId)
    }
  }

  /**
   * 加载会话的消息
   * @param {string} sessionId - 会话ID
   */
  const loadMessages = async (sessionId) => {
    try {
      const response = await fetch(`/api/sessions/${sessionId}/messages`)
      if (response.ok) {
        const messages = await response.json()
        messagesMap.value.set(sessionId, messages)
      } else {
        // 如果加载失败，初始化为空数组
        messagesMap.value.set(sessionId, [])
      }
    } catch (error) {
      console.error('Error loading messages:', error)
      messagesMap.value.set(sessionId, [])
    }
  }

  /**
   * 删除会话
   * @param {string} sessionId - 会话ID
   */
  const deleteSession = async (sessionId) => {
    try {
      const response = await fetch(`/api/sessions/${sessionId}`, { method: 'DELETE' })
      if (!response.ok) {
        console.warn('Failed to delete session on server')
      }
    } catch (error) {
      console.error('Error deleting session:', error)
    } finally {
      // 无论API是否成功，都从本地删除
      sessions.value = sessions.value.filter(s => s.id !== sessionId)
      messagesMap.value.delete(sessionId)
      sessionTitles.value.delete(sessionId)

      // 如果删除的是当前会话，切换到最新会话或清空
      if (currentSessionId.value === sessionId) {
        if (sessions.value.length > 0) {
          currentSessionId.value = sortedSessions.value[0].id
        } else {
          currentSessionId.value = null
        }
      }
    }
  }

  /**
   * 更新会话标题
   * @param {string} sessionId - 会话ID
   * @param {string} title - 新标题
   */
  const updateSessionTitle = async (sessionId, title) => {
    const session = sessions.value.find(s => s.id === sessionId)
    if (session) {
      session.title = title
      session.updatedAt = new Date().toISOString()
      sessionTitles.value.set(sessionId, title)

      // 可选：同步到服务器
      try {
        await fetch(`/api/sessions/${sessionId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ title })
        })
      } catch (error) {
        console.error('Error updating session title:', error)
      }
    }
  }

  /**
   * 刷新会话列表
   */
  const refreshSessions = async () => {
    try {
      const response = await fetch('/api/sessions')
      if (response.ok) {
        const sessionsList = await response.json()
        sessions.value = sessionsList

        // 为每个会话加载消息（如果需要）
        // 这里可以选择延迟加载，只在切换会话时加载
      }
    } catch (error) {
      console.error('Error refreshing sessions:', error)
    }
  }

  // ==================== 消息管理方法 ====================

  /**
   * 添加消息到当前会话
   * @param {Object} message - 消息对象 { role, content, timestamp, id }
   */
  const addMessage = (message) => {
    if (!currentSessionId.value) return

    const messages = messagesMap.value.get(currentSessionId.value) || []
    messages.push({
      id: message.id || Date.now(),
      role: message.role, // 'user' | 'assistant'
      content: message.content || '',
      timestamp: message.timestamp || new Date().toLocaleString()
    })
    messagesMap.value.set(currentSessionId.value, messages)

    // 更新会话的更新时间
    const session = sessions.value.find(s => s.id === currentSessionId.value)
    if (session) {
      session.updatedAt = new Date().toISOString()
    }
  }

  /**
   * 更新消息内容（用于流式更新）
   * @param {number} messageId - 消息ID
   * @param {string} content - 新的消息内容
   */
  const updateMessage = (messageId, content) => {
    if (!currentSessionId.value) return

    const messages = messagesMap.value.get(currentSessionId.value) || []
    const message = messages.find(m => m.id === messageId)
    if (message) {
      message.content = content
      // 触发响应式更新
      messagesMap.value.set(currentSessionId.value, [...messages])
    }
  }

  /**
   * 删除消息
   * @param {number} messageId - 消息ID
   */
  const deleteMessage = (messageId) => {
    if (!currentSessionId.value) return

    const messages = messagesMap.value.get(currentSessionId.value) || []
    const filtered = messages.filter(m => m.id !== messageId)
    messagesMap.value.set(currentSessionId.value, filtered)
  }

  /**
   * 清空当前会话的消息
   */
  const clearCurrentMessages = () => {
    if (currentSessionId.value) {
      messagesMap.value.set(currentSessionId.value, [])
    }
  }

  /**
   * 获取对话上下文（用于发送给AI）
   * @param {number} maxMessages - 最大消息数量（默认不限制）
   * @returns {Array} 格式化的消息数组
   */
  const getContext = (maxMessages = null) => {
    const messages = currentMessages.value
      .filter(msg => msg.role === 'user' || msg.role === 'assistant')
      .map(msg => ({ role: msg.role, content: msg.content }))

    if (maxMessages) {
      return messages.slice(-maxMessages)
    }
    return messages
  }

  // ==================== 状态管理方法 ====================

  /**
   * 开始新对话
   */
  const startNewChat = () => {
    if (isGenerating.value) return
    currentSessionId.value = null
    inputMessage.value = ''
  }

  /**
   * 设置生成状态
   * @param {boolean} value - 是否正在生成
   */
  const setGenerating = (value) => {
    isGenerating.value = value
  }

  /**
   * 设置录音状态
   * @param {boolean} value - 是否正在录音
   */
  const setRecording = (value) => {
    isRecording.value = value
  }

  /**
   * 设置输入消息
   * @param {string} value - 输入的消息内容
   */
  const setInputMessage = (value) => {
    inputMessage.value = value
  }

  // ==================== 初始化方法 ====================
  // 注意：持久化已由 pinia-plugin-persistedstate 自动处理
  // 无需手动实现 restoreFromStorage 和 saveToStorage

  // ==================== 返回Store接口 ====================
  return {
    // 状态
    sessions,
    currentSessionId,
    messagesMap,
    isGenerating,
    isRecording,
    inputMessage,
    sessionTitles,

    // 计算属性
    currentMessages,
    currentSession,
    hasMessages,
    sortedSessions,

    // 会话管理
    createSession,
    switchSession,
    loadMessages,
    deleteSession,
    updateSessionTitle,
    refreshSessions,

    // 消息管理
    addMessage,
    updateMessage,
    deleteMessage,
    clearCurrentMessages,
    getContext,

    // 状态管理
    startNewChat,
    setGenerating,
    setRecording,
    setInputMessage
  }
}, {
  // ==================== 持久化配置 ====================
  persist: {
    // 存储键名
    key: 'chat-store',
    // 存储方式：localStorage（默认）或 sessionStorage
    storage: localStorage,
    // 指定需要持久化的状态
    paths: [
      'sessions',
      'currentSessionId',
      'messagesMap',
      'sessionTitles'
    ],
    // 序列化配置：处理 Map 数据结构
    serializer: {
      // 序列化：将状态转换为 JSON 字符串
      serialize: (value) => {
        const data = { ...value }
        // 将 Map 转换为普通对象（JSON 不支持 Map）
        if (data.messagesMap instanceof Map) {
          data.messagesMap = Object.fromEntries(data.messagesMap)
        }
        if (data.sessionTitles instanceof Map) {
          data.sessionTitles = Object.fromEntries(data.sessionTitles)
        }
        return JSON.stringify(data)
      },
      // 反序列化：将 JSON 字符串转换为状态
      deserialize: (value) => {
        try {
          const data = JSON.parse(value)
          // 将普通对象转换回 Map
          if (data.messagesMap && typeof data.messagesMap === 'object' && !(data.messagesMap instanceof Map)) {
            data.messagesMap = new Map(Object.entries(data.messagesMap))
          }
          if (data.sessionTitles && typeof data.sessionTitles === 'object' && !(data.sessionTitles instanceof Map)) {
            data.sessionTitles = new Map(Object.entries(data.sessionTitles))
          }
          return data
        } catch (error) {
          console.error('Error deserializing chat store:', error)
          return {}
        }
      }
    }
  }
})

