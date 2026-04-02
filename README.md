# Qing-chat-vue

轻量级的教学示例：基于 Vue 3 + Node.js 的 AI 聊天应用（含流式渲染、ReAct Agent 与本地 RAG 演示）。

---

## 一句话介绍

Qing-chat-vue 是一个面向教学与原型验证的聊天系统，演示如何把前端流式渲染、虚拟滚动与后端工具化（Tools）和本地检索增强（RAG）结合起来，以降低大模型幻觉并提升交互体验。

---

## 核心特性

- rAF 流式渲染：使用 requestAnimationFrame 实现逐字流式输出，减少掉帧与主线程阻塞。
- 虚拟滚动优化：集成 Virtual Scroller，支持大量消息时保持低内存与高帧率。
- ReAct Agent：支持 Thought → Action → Observation 的工具调用闭环（示例工具：calculator、knowledge_search）。
- 本地 RAG：轻量化检索增强（文本切片、mock embedding、余弦相似度、阈值过滤）。
- SSE/流式后端：后端采用流式响应实现前端实时渲染（示例接入讯飞 MaaS）。
- UI：基于 Element Plus 的现代化液态玻璃（Glassmorphism）界面。

---

## 项目结构（简要）

```
├── backend/          # 后端服务（API、Agent、RAG、工具）
│   ├── index.js
│   ├── rag.js
│   └── agent.js
├── src/              # 前端代码（Vue 3 + Vite）
│   ├── views/
│   │   ├── AIVIew.vue
│   │   ├── LoginView.vue
│   │   └── AboutView.vue
│   ├── stores/       # Pinia store
│   └── utils/
├── README.md
└── package.json
```

---

## 环境要求

- Node.js >= 16
- npm / pnpm
- （可选）讯飞 MaaS 平台 Key 用于接入真实模型

---

## 快速开始（本地开发）

1. 克隆项目并安装依赖

```bash
git clone <repository-url>
cd Qing-chat-vue
npm install
cd backend
npm install
cd ..
```

2. 配置后端环境（可选接入真实 AI）
   在 `backend/.env` 中添加（示例）：

```env
XUNFEI_API_KEY=your-api-key
PORT=3000
```

3. 启动后端

```bash
cd backend
node index.js
# 或开发时用 nodemon / pm2
```

4. 启动前端

```bash
cd ..
npm run dev
# 默认地址 http://localhost:5173
```

---

## 常用开发与调试说明

- Agent 流程调试：观察后端终端日志，检查是否出现
  - `[Agent] Calling Tool: <tool_name>`（工具被调用）
  - `[Agent] Observation:`（工具返回结果）
  - 若模型直接输出 Final Answer 而未调用工具，需调整系统提示词并检查正则解析兼容性（中文字段）。
- RAG 检索调试：在 `backend/rag.js` 中可调节相似度阈值与切片大小，防止“误塞不相关文档”。
- 流式渲染问题：前端 `AIVIew.vue` 中实现了 rAF 缓冲与智能滚动（只有在用户接近底部时才自动滚动），可调整“吸附阈值”避免拉扯体验。

---

## 测试用例（建议）

- 验证工具调用：
  - 发送“请使用 knowledge_search 工具告诉我 Qing-Chat 是什么？”
  - 发送计算请求测试 calculator 工具，例如“计算 37582 \* 49127”。
- 验证流式输出与滚动：
  - 要求模型生成超长文本（示例：1000 字科幻小说），在生成过程中向上滚动，确认不会被强制拉回底部。

---

## 配置与扩展建议

- 将 mock embedding 替换为真实 Embedding API（如 OpenAI、讯飞 embedding）以提升检索质量。
- 将轻量 JSON 存储替换为文件型或轻量 NoSQL 引擎（LevelDB / SQLite / Lowdb）以支持并发与持久化。
- 把工具（Tools）接口抽象成插件式加载，方便接入更多后端能力（搜索、爬虫、本地计算等）。

---

## 常见问题

- 页面卡死且发送按钮不可用：检查 Pinia 持久化状态（isGenerating）是否在 onMounted 里被重置。
- 新建会话未自动跳转：确认 `createSession()` 返回或刷新会话列表后将 `chatStore.currentSessionId` 设置为最新会话。
- Agent JSON 解析错误：增强正则匹配并截断模型伪造的 Observation/Final Answer，推入历史时使用已清理文本。

---

## 贡献与许可证

欢迎提交 Issue 和 PR。项目采用 MIT 许可，详见 LICENSE。

---

享受构建与调试 Agent 的过程。如需我按项目具体代码直接修改 README 文件或添加开发脚本，可告知。
