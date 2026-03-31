const fs = require('fs');
const path = require('path');

const DB_FILE = path.join(__dirname, 'chat_history.json');

// 如果数据库文件不存在，则初始化
if (!fs.existsSync(DB_FILE)) {
  fs.writeFileSync(DB_FILE, JSON.stringify({ sessions: [], users: [] }, null, 2));
}

function readDB() {
  try {
    const data = fs.readFileSync(DB_FILE, 'utf8');
    const parsed = JSON.parse(data);
    if (!parsed.users) parsed.users = []; // 确保用户数组存在
    return parsed;
  } catch (e) {
    return { sessions: [], users: [] };
  }
}

function writeDB(data) {
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
}

const db = {
  // --- 用户管理 ---
  
  // 根据用户名查找用户
  findUserByUsername: (username) => {
    const data = readDB();
    return data.users.find(u => u.username === username);
  },

  // 验证用户凭据
  validateUser: (username, password) => {
    const data = readDB();
    // 在真实应用中，密码应该哈希存储！
    return data.users.find(u => u.username === username && u.password === password);
  },

  // 创建新用户
  createUser: (username, password, nickname = '新用户') => {
    const data = readDB();
    if (data.users.find(u => u.username === username)) {
      return null; // 用户已存在
    }
    const newUser = {
      id: Date.now().toString(),
      username,
      password, // 仅用于演示的明文密码
      nickname,
      avatar: 'https://cube.elemecdn.com/0/88/03b0d39583f48206768a7534e55bcpng.png',
      createdAt: new Date().toISOString()
    };
    data.users.push(newUser);
    writeDB(data);
    return newUser;
  },

  // --- 会话管理 ---

  // 获取所有会话（简化版：id, title, createdAt）
  getSessions: () => {
    const data = readDB();
    // 返回按创建时间降序排列的会话
    return data.sessions
      .map(s => ({ id: s.id, title: s.title, createdAt: s.createdAt }))
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  },

  // 创建新会话
  createSession: (title = '新对话') => {
    const data = readDB();
    const newSession = {
      id: Date.now().toString(),
      title,
      createdAt: new Date().toISOString(),
      messages: []
    };
    data.sessions.unshift(newSession);
    writeDB(data);
    return newSession;
  },

  // 获取会话的消息
  getMessages: (sessionId) => {
    const data = readDB();
    const session = data.sessions.find(s => s.id === sessionId);
    return session ? session.messages : [];
  },

  // 向会话添加消息
  addMessage: (sessionId, role, content) => {
    const data = readDB();
    const session = data.sessions.find(s => s.id === sessionId);
    if (session) {
      const newMessage = {
        id: Date.now(),
        role,
        content,
        timestamp: new Date().toLocaleString()
      };
      session.messages.push(newMessage);
      
      // 根据第一条用户消息自动更新标题
      if (session.messages.filter(m => m.role === 'user').length === 1 && role === 'user') {
        session.title = content.substring(0, 20) + (content.length > 20 ? '...' : '');
      }
      
      writeDB(data);
      return newMessage;
    }
    return null;
  },

  // 清空所有会话（可选）
  clearSessions: () => {
    writeDB({ sessions: [] });
  }
};

module.exports = db;
