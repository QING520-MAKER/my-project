const http = require('http');
const WebSocket = require('ws');
const CryptoJS = require('crypto-js');
const dotenv = require('dotenv');
const db = require('./db');
const fs = require('fs');
const path = require('path');
const { ReActEngine } = require('./agent.js');
const { enabledTools } = require('./tools/index.js');

// 1. 初始化 Agent 引擎 (补充这行代码)
const agentEngine = new ReActEngine(enabledTools);

// 加载环境变量
dotenv.config();


const APPID = process.env.SPARK_APPID;
const API_SECRET = process.env.SPARK_API_SECRET;
const API_KEY = process.env.SPARK_API_KEY;
const PORT = process.env.PORT || 3000;

// 星火API配置 (与前端原有配置保持一致)
// 如果你的Key是针对其他版本的（如v2.1, v3.1），请相应修改URL和Domain
const SPARK_URL = 'wss://sparkcube-api.xf-yun.com/v1/customize'; 
const SPARK_DOMAIN = 'general';

// 生成鉴权URL
function getAuthUrl() {
  const urlObj = new URL(SPARK_URL);
  const host = urlObj.host;
  const path = urlObj.pathname;
  const date = new Date().toUTCString();
  
  const builder = `host: ${host}\ndate: ${date}\nGET ${path} HTTP/1.1`;
  
  const signatureOrigin = builder;
  const signatureSha = CryptoJS.HmacSHA256(signatureOrigin, API_SECRET);
  const signature = CryptoJS.enc.Base64.stringify(signatureSha);
  
  const authorizationOrigin = `api_key="${API_KEY}", algorithm="hmac-sha256", headers="host date request-line", signature="${signature}"`;
  const authorization = CryptoJS.enc.Base64.stringify(CryptoJS.enc.Utf8.parse(authorizationOrigin));
  
  return `${SPARK_URL}?authorization=${authorization}&date=${encodeURI(date)}&host=${host}`;
}

const server = http.createServer((req, res) => {
  // 定义通用跨域头
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'OPTIONS, POST, GET',
    'Access-Control-Allow-Headers': 'Content-Type'
  };

  // 设置CORS头 (这里可简化为直接使用上面的 headers)
  Object.entries(headers).forEach(([key, value]) => res.setHeader(key, value));
  
  // 跨域处理等预检逻辑
  if (req.method === 'OPTIONS') {
      res.writeHead(204, headers);
      res.end();
      return;
  }

  // 暴露启用的工具列表给前端可观测面板
  if (req.url === '/api/tools' && req.method === 'GET') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ tools: enabledTools }));
      return;
  }
  
  // 合并后的最终 /api/chat 路由
  if (req.url === '/api/chat' && req.method === 'POST') {
      let body = '';
      req.on('data', chunk => { body += chunk.toString(); });
      req.on('end', async () => {
          try {
              if (!body) throw new Error('Empty request body');
              const { messages, sessionId } = JSON.parse(body);
              
              if (sessionId && messages.length > 0) {
                  const lastMsg = messages[messages.length - 1];
                  if (lastMsg.role === 'user') db.addMessage(sessionId, 'user', lastMsg.content);
              }

              res.writeHead(200, {
                  'Content-Type': 'text/event-stream',
                  'Cache-Control': 'no-cache',
                  'Connection': 'keep-alive'
              });

              // 封装真实的火星大模型调用为 Promise (非流式返回供 Agent 思考)
              const llmGenerate = (history) => new Promise((resolve, reject) => {
                  let fullText = '';
                  const ws = new WebSocket(getAuthUrl());
                  
                  ws.on('open', () => {
                      ws.send(JSON.stringify({
                          header: { app_id: APPID, uid: "user_default" },
                          parameter: { chat: { domain: SPARK_DOMAIN, temperature: 0.5, max_tokens: 2048 } },
                          payload: { message: { text: history } }
                      }));
                  });

                  ws.on('message', (data) => {
                      const response = JSON.parse(data);
                      if (response.header.code !== 0) return reject(response.header.message);
                      if (response.payload?.choices?.text) {
                          fullText += response.payload.choices.text[0].content;
                      }
                      if (response.header.status === 2) {
                          ws.close();
                          resolve(fullText);
                      }
                  });
                  ws.on('error', reject);
              });

              // 封装最终答案的流式输出给前端
              const onFinalStream = (text) => {
                  if (sessionId) db.addMessage(sessionId, 'assistant', text);
                  // 简单模拟流式打字机效果输出
                  const chars = text.split('');
                  let i = 0;
                  const interval = setInterval(() => {
                      if (i < chars.length) {
                          res.write(`data: ${JSON.stringify({ content: chars[i] })}\n\n`);
                          i++;
                      } else {
                          res.write(`data: [DONE]\n\n`);
                          res.end();
                          clearInterval(interval);
                      }
                  }, 15);
              };

              // 启动 Agent 思考闭环
              await agentEngine.execute(messages, llmGenerate, onFinalStream);

          } catch (e) {
              console.error('Chat error:', e);
              // 2. 修复异常时连接挂起导致前端超时的问题
              if (!res.headersSent) {
                  res.writeHead(500);
                  res.end(JSON.stringify({ error: e.message }));
              } else {
                  // 如果 HTTP 标头已发送(SSE 进行中)，发送特定错误事件并结束闭环
                  res.write(`data: ${JSON.stringify({ content: '\n[Error: ' + e.message + ']' })}\n\n`);
                  res.write(`data: [DONE]\n\n`);
                  res.end();
              }
          }
      });
      return;
  }

  // 获取所有会话
  if (req.method === 'GET' && req.url === '/api/sessions') {
    const sessions = db.getSessions();
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify(sessions));
  }
  // 创建新会话
  else if (req.method === 'POST' && req.url === '/api/sessions') {
    const session = db.createSession();
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify(session));
  }
  // 获取会话消息
  else if (req.method === 'GET' && req.url.startsWith('/api/sessions/') && req.url.endsWith('/messages')) {
    const sessionId = req.url.split('/')[3];
    const messages = db.getMessages(sessionId);
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify(messages));
  }
  // 登录接口
  else if (req.method === 'POST' && req.url === '/api/login') {
    parseBody(req).then(body => {
      const { username, password } = body;
      const user = db.validateUser(username, password);
      if (user) {
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ 
          success: true, 
          user: { id: user.id, username: user.username, nickname: user.nickname, avatar: user.avatar } 
        }));
      } else {
        res.statusCode = 401;
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ success: false, message: '用户名或密码错误' }));
      }
    }).catch(e => {
      res.statusCode = 400;
      res.end(JSON.stringify({ error: 'Invalid Request' }));
    });
  }
  // 注册接口
  else if (req.method === 'POST' && req.url === '/api/register') {
    parseBody(req).then(body => {
      const { username, password } = body;
      if (!username || !password) {
        res.statusCode = 400;
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ success: false, message: '用户名和密码不能为空' }));
        return;
      }
      const newUser = db.createUser(username, password);
      if (newUser) {
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ 
          success: true, 
          user: { id: newUser.id, username: newUser.username, nickname: newUser.nickname, avatar: newUser.avatar } 
        }));
      } else {
        res.statusCode = 409; // 冲突
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ success: false, message: '用户名已存在' }));
      }
    }).catch(e => {
      res.statusCode = 400;
      res.end(JSON.stringify({ error: 'Invalid Request' }));
    });
  }
  else {
    res.statusCode = 404;
    res.end('Not Found');
  }
});

// 解析JSON请求体的辅助函数
const parseBody = (req) => new Promise((resolve, reject) => {
  let body = '';
  req.on('data', chunk => body += chunk);
  req.on('end', () => {
    try {
      resolve(body ? JSON.parse(body) : {});
    } catch (e) {
      reject(e);
    }
  });
});

// Add these routes inside the server callback, before the 404
/*
  // Login
  else if (req.method === 'POST' && req.url === '/api/login') {
    // ...
  }
  // Register
  else if (req.method === 'POST' && req.url === '/api/register') {
    // ...
  }
*/
// Wait, I cannot easily inject into the middle of the if-else chain with search-replace unless I target specific lines.
// Let me target the `else if (req.method === 'POST' && req.url === '/api/chat')` block and add the new routes BEFORE it.


function handleChatRequest(messages, res, sessionId) {
  // 设置SSE响应头
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');

  let fullAiResponse = '';

  console.log('Connecting to Spark API...');
  const url = getAuthUrl();
  const ws = new WebSocket(url);

  ws.on('open', () => {
    console.log('Connected to Spark API');
    const payload = {
      header: {
        app_id: APPID,
        uid: "user_default"
      },
      parameter: {
        chat: {
          domain: SPARK_DOMAIN,
          temperature: 0.5,
          max_tokens: 2048
        }
      },
      payload: {
        message: {
          text: messages
        }
      }
    };
    ws.send(JSON.stringify(payload));
  });

  ws.on('message', (data) => {
    const response = JSON.parse(data);
    if (response.header.code !== 0) {
      console.error('Spark API Error:', response.header.message);
      res.write(`data: ${JSON.stringify({ error: response.header.message })}\n\n`);
      return;
    }

    if (response.payload && response.payload.choices && response.payload.choices.text) {
      const text = response.payload.choices.text[0].content;
      fullAiResponse += text;
      res.write(`data: ${JSON.stringify({ content: text })}\n\n`);
    }

    if (response.header.status === 2) {
      // 保存AI回复到数据库
      if (sessionId) {
        db.addMessage(sessionId, 'assistant', fullAiResponse);
      }
      res.write('data: [DONE]\n\n');
      res.end();
      ws.close();
    }
  });

  ws.on('error', (error) => {
    console.error('WebSocket Error:', error);
    res.write(`data: ${JSON.stringify({ error: 'Spark API Connection Error' })}\n\n`);
    res.end();
  });

  ws.on('close', (code, reason) => {
    console.log(`WebSocket closed: ${code} ${reason}`);
    res.end();
  });
}

server.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
