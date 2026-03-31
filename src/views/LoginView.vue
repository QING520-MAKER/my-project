<template>
  <div class="login-page">
    <!-- 全局液态流体背景 -->
    <div class="liquid-bg">
      <div class="blob color-1"></div>
      <div class="blob color-2"></div>
      <div class="blob color-3"></div>
    </div>

    <!-- 极简毛玻璃悬浮卡片主体 -->
    <div class="glass-card">
      <div class="form-container">
        <!-- 项目名称与标题区域 -->
        <div class="form-header">
          <div class="logo">Qing Chat</div>
          <h2>{{ isLogin ? '欢迎回来' : '创建账号' }}</h2>
          <p>{{ isLogin ? '请登录以继续使用智能助手' : '注册新账户开启智慧体验' }}</p>
        </div>

        <!-- 登录/注册表单 -->
        <form @submit.prevent="handleAuth" class="login-form">
          <div class="form-group">
            <label for="username">用户名 / 学号</label>
            <input type="text" id="username" v-model="form.username" placeholder="请输入您的用户名" required>
          </div>

          <div class="form-group">
            <label for="password">密码</label>
            <input type="password" id="password" v-model="form.password" placeholder="请输入密码" required>
          </div>

          <div class="form-group glass-slide" v-if="!isLogin">
            <label for="confirmPassword">确认密码</label>
            <input type="password" id="confirmPassword" v-model="form.confirmPassword" placeholder="请再次输入密码" required>
          </div>

          <div class="form-options" v-if="isLogin">
            <label class="checkbox-container">
              <input type="checkbox" v-model="form.remember">
              <span class="checkmark"></span>
              记住我
            </label>
            <a href="#" class="forgot-password">忘记密码？</a>
          </div>

          <button type="submit" class="btn btn-primary btn-block" :disabled="loading">
            <span>{{ loading ? (isLogin ? '登录中...' : '注册中...') : (isLogin ? '立即登录' : '立即注册') }}</span>
            <div class="btn-glow"></div>
          </button>

          <div v-if="errorMessage" class="error-message">
             {{ errorMessage }}
          </div>
        </form>

        <div class="form-footer">
          <p v-if="isLogin">还没有账号？ <a href="#" @click.prevent="toggleMode">立即注册</a></p>
          <p v-else>已有账号？ <a href="#" @click.prevent="toggleMode">立刻登录</a></p>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { useUserStore } from '../stores/user'

const router = useRouter()
const userStore = useUserStore()
const loading = ref(false)
const isLogin = ref(true) // true 表示登录，false 表示注册
const errorMessage = ref('')

onMounted(() => {
  // 访问登录页时清除用户会话
  userStore.logout()
})

const form = reactive({
  username: '',
  password: '',
  confirmPassword: '',
  remember: false
})

const toggleMode = () => {
  isLogin.value = !isLogin.value
  errorMessage.value = ''
  form.username = ''
  form.password = ''
  form.confirmPassword = ''
}

const handleAuth = async () => {
  errorMessage.value = ''

  if (!form.username || !form.password) {
    errorMessage.value = '用户名和密码不能为空'
    return
  }

  if (!isLogin.value && form.password !== form.confirmPassword) {
    errorMessage.value = '两次输入的密码不一致'
    return
  }

  loading.value = true
  try {
    const endpoint = isLogin.value ? '/api/login' : '/api/register'
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        username: form.username,
        password: form.password
      })
    })

    const data = await response.json()

    if (data.success) {
      ElMessage.success(isLogin.value ? '登录成功' : '注册成功')
      // 使用 Pinia 保存用户信息
      userStore.login(data.user)
      router.push('/home')
    } else {
      errorMessage.value = data.message || (isLogin.value ? '登录失败' : '注册失败')
    }
  } catch (error) {
    errorMessage.value = '网络错误，请稍后重试'
    console.error(error)
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
:root {
  --primary: #0EA5E9;
  --text-main: #1e293b;
  --text-light: #475569;
}

/* 页面大背景与布局 */
.login-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  font-family: 'Nunito Sans', 'Rubik', sans-serif;
  background-color: #f0f4f8; 
  overflow: hidden;
  position: relative;
}

/* 液态流体背景动效 */
.liquid-bg {
  position: absolute;
  top: 0;
  left: 0;
  width: 100vw;
  height: 100vh;
  z-index: 0;
  overflow: hidden;
  background: linear-gradient(135deg, #e0f2fe 0%, #f3e8ff 100%);
}

.blob {
  position: absolute;
  border-radius: 50%;
  filter: blur(80px);
  opacity: 0.6;
  animation: floatBlobs 20s infinite alternate cubic-bezier(0.4, 0, 0.2, 1);
}

.color-1 {
  top: -10%; left: -10%;
  width: 50vw; height: 50vw;
  background: #a5b4fc;
  animation-delay: 0s;
}

.color-2 {
  bottom: -20%; right: -10%;
  width: 60vw; height: 60vw;
  background: #bae6fd;
  animation-delay: -5s;
}

.color-3 {
  top: 30%; left: 40%;
  width: 40vw; height: 40vw;
  background: #fbcfe8;
  animation-delay: -10s;
}

@keyframes floatBlobs {
  0% { transform: translate(0, 0) scale(1); }
  33% { transform: translate(10%, 15%) scale(1.1); }
  66% { transform: translate(-5%, 5%) scale(0.9); }
  100% { transform: translate(5%, -15%) scale(1.05); }
}

/* 极简毛玻璃卡片 */
.glass-card {
  z-index: 10;
  display: flex;
  flex-direction: column;
  width: 420px;
  max-width: 90vw;
  padding: 40px;
  background: rgba(255, 255, 255, 0.35); /* 半透明呈现后面的流体 */
  backdrop-filter: blur(20px);           /* 核心毛玻璃模糊 */
  -webkit-backdrop-filter: blur(20px);
  border: 1px solid rgba(255, 255, 255, 0.6); /* 边缘高光线 */
  border-radius: 24px;
  box-shadow: 0 20px 40px rgba(0, 0, 0, 0.05), inset 0 0 0 1px rgba(255, 255, 255, 0.3);
}

.form-container {
  width: 100%;
}

/* 头部 Header & Logo */
.form-header { 
  margin-bottom: 2rem; 
  text-align: center; 
}

.logo {
  font-size: 1.8rem;
  font-weight: 900;
  color: var(--text-main);
  margin-bottom: 1.5rem;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.6rem;
  background: linear-gradient(135deg, #0ea5e9, #6366f1);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
}

.logo::before {
  content: '';
  display: block;
  width: 28px; height: 28px;
  background: linear-gradient(135deg, #38bdf8, #818cf8);
  border-radius: 8px;
  box-shadow: 0 4px 10px rgba(56, 189, 248, 0.4);
}

.form-header h2 { font-size: 1.6rem; color: var(--text-main); font-weight: 800; margin-bottom: 0.5rem; }
.form-header p { color: var(--text-light); font-size: 0.9rem; }

/* 表单组合 */
.form-group { margin-bottom: 1.5rem; }
.form-group label {
  display: block; font-size: 0.9rem; font-weight: 700; color: var(--text-main); margin-bottom: 0.5rem;
}

/* 拟态玻璃输入框 */
.form-group input {
  width: 100%;
  padding: 0.9rem 1.2rem;
  background: rgba(255, 255, 255, 0.5);
  border: 1px solid rgba(255, 255, 255, 0.6);
  border-radius: 12px;
  font-size: 1rem;
  color: var(--text-main);
  transition: all 0.3s ease;
  box-shadow: inset 0 2px 4px rgba(0,0,0,0.02);
  box-sizing: border-box;
}

.form-group input::placeholder { color: #94a3b8; }

.form-group input:focus {
  outline: none;
  background: rgba(255, 255, 255, 0.9);
  border-color: #38bdf8;
  box-shadow: 0 0 0 4px rgba(56, 189, 248, 0.2), inset 0 2px 4px rgba(0,0,0,0.02);
}

/* 选项区域 */
.form-options { display: flex; justify-content: space-between; align-items: center; margin-bottom: 2rem; }
.checkbox-container { font-size: 0.9rem; color: var(--text-light); display: flex; align-items: center; cursor: pointer; }
.forgot-password { font-size: 0.9rem; color: #0284c7; text-decoration: none; font-weight: 700; }
.forgot-password:hover { color: #0369a1; text-decoration: underline; }

/* 科幻质感主按钮 */
.btn-block { width: 100%; }
.btn-primary {
  position: relative;
  overflow: hidden;
  background: linear-gradient(135deg, #0ea5e9, #6366f1);
  color: white;
  border: none;
  padding: 1rem;
  border-radius: 12px;
  font-size: 1.05rem;
  font-weight: 800;
  cursor: pointer;
  transition: transform 0.2s, box-shadow 0.2s;
  box-shadow: 0 10px 20px -5px rgba(99, 102, 241, 0.4);
}

.btn-primary:hover {
  transform: translateY(-2px);
  box-shadow: 0 15px 25px -5px rgba(99, 102, 241, 0.5);
}

.btn-primary:active { transform: translateY(0); }
.btn-primary:disabled { opacity: 0.7; cursor: not-allowed; transform: none; }
.btn-primary span { position: relative; z-index: 2; }

/* 按钮内部发光动画 */
.btn-glow {
  position: absolute; top: -50%; left: -50%; width: 200%; height: 200%;
  background: radial-gradient(circle, rgba(255,255,255,0.3) 0%, transparent 60%);
  opacity: 0; transition: opacity 0.3s; pointer-events: none; z-index: 1;
}
.btn-primary:hover .btn-glow { opacity: 1; transform: scale(1.2); }

/* 底部切换与报错提示 */
.form-footer { margin-top: 1.5rem; text-align: center; font-size: 0.9rem; color: var(--text-light); }
.form-footer a { color: #6366f1; text-decoration: none; font-weight: 800; transition: color 0.3s; }
.form-footer a:hover { color: #4338ca; }

.error-message {
  margin-top: 1rem; color: #ef4444; font-size: 0.875rem; text-align: center; 
  background: rgba(254, 226, 226, 0.8); border: 1px solid #fca5a5; padding: 0.8rem; border-radius: 10px;
}

@media (max-width: 480px) {
  .glass-card { padding: 30px 20px; border-radius: 16px; }
  .logo { font-size: 1.5rem; }
  .form-header h2 { font-size: 1.4rem; }
  .form-header p { font-size: 0.85rem; }
  .form-group input { padding: 0.8rem 1rem; }
  .btn-primary { font-size: 1rem; padding: 0.9rem; }
}
</style>