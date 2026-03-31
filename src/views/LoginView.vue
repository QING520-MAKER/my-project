<template>
  <div class="login-page">
    <div class="split-container">
      <!-- Left: Marketing/SaaS Style -->
      <div class="marketing-side">
        <div class="marketing-content">
          <div class="logo">Qing Chat</div>
          <h1 class="headline">开启您的<br>智慧校园之旅</h1>
          <p class="subheadline">
            集成 AI 助手、教务管理与生活服务。
            一站式平台，让校园生活更简单、更智能。
          </p>

          <div class="features-preview">
            <div class="feature-item">
              <span class="icon">🤖</span>
              <div class="text">
                <h3>AI 智能助手</h3>
                <p>24小时在线，解答学术疑问与生活咨询。</p>
              </div>
            </div>
            <div class="feature-item">
              <span class="icon">📅</span>
              <div class="text">
                <h3>事务一站通</h3>
                <p>请假审批、图书借阅，线上流程极速办理。</p>
              </div>
            </div>
            <div class="feature-item">
              <span class="icon">📊</span>
              <div class="text">
                <h3>数据可视化</h3>
                <p>个人成长轨迹，学业进度一目了然。</p>
              </div>
            </div>
          </div>

          <div class="social-proof">
            <p>已被 5,000+ 在校师生使用</p>
            <div class="avatars">
              <div class="avatar-group">
                <img src="https://cube.elemecdn.com/3/7c/3ea6beec64369c2642b92c6726f1epng.png" class="avatar-img" />
                <img src="https://cube.elemecdn.com/0/88/03b0d39583f48206768a7534e55bcpng.png" class="avatar-img" />
                <img src="https://cube.elemecdn.com/9/c2/f0ee8a3c7c9638a54940382568c9dpng.png" class="avatar-img" />
                <span class="avatar-more">+5k</span>
              </div>
            </div>
          </div>
        </div>
        <!-- Background Decoration -->
        <div class="bg-decoration"></div>
        <div class="blob blob-1"></div>
        <div class="blob blob-2"></div>
      </div>

      <!-- Right: Form Area -->
      <div class="form-side">
        <div class="form-container">
          <div class="form-header">
            <h2>{{ isLogin ? '欢迎回来' : '创建账号' }}</h2>
            <p>{{ isLogin ? '请登录您的账户以继续' : '注册一个新的账户开始体验' }}</p>
          </div>

          <form @submit.prevent="handleAuth" class="login-form">
            <div class="form-group">
              <label for="username">用户名 / 学号</label>
              <input type="text" id="username" v-model="form.username" placeholder="请输入您的用户名" required>
            </div>

            <div class="form-group">
              <label for="password">密码</label>
              <input type="password" id="password" v-model="form.password" placeholder="请输入密码" required>
            </div>

            <div class="form-group" v-if="!isLogin">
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
              {{ loading ? (isLogin ? '登录中...' : '注册中...') : (isLogin ? '立即登录' : '立即注册') }}
            </button>

            <div v-if="errorMessage" class="error-message">
              {{ errorMessage }}
            </div>
          </form>

          <div class="form-footer">
            <p v-if="isLogin">还没有账号？ <a href="#" @click.prevent="toggleMode">立即注册</a></p>
            <p v-else>已有账号？ <a href="#" @click.prevent="toggleMode">立即登录</a></p>
          </div>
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
  --primary-hover: #0284C7;
  --text-main: #0C4A6E;
  --text-light: #64748B;
  --bg-light: #F0F9FF;
  --white: #ffffff;
  --orange: #F97316;
}

.login-page {
  min-height: 100vh;
  font-family: 'Nunito Sans', 'Rubik', sans-serif;
  background-color: white;
  overflow: hidden;
  position: relative;
  z-index: 10;
  /* 确保位于任何全局背景之上 */
}

.split-container {
  display: flex;
  min-height: 100vh;
  position: relative;
  z-index: 11;
}

/* 左侧：营销/SaaS 风格 */
.marketing-side {
  flex: 1;
  background: linear-gradient(135deg, #0EA5E9 0%, #0284C7 100%);
  color: white;
  padding: 4rem;
  display: flex;
  flex-direction: column;
  justify-content: center;
  position: relative;
  overflow: hidden;
}

.marketing-content {
  position: relative;
  z-index: 2;
  max-width: 600px;
  margin: 0 auto;
}

.logo {
  font-size: 1.5rem;
  font-weight: 800;
  margin-bottom: 3rem;
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.logo::before {
  content: '';
  display: block;
  width: 24px;
  height: 24px;
  background: white;
  border-radius: 6px;
}

.headline {
  font-size: 3.5rem;
  font-weight: 800;
  line-height: 1.2;
  margin-bottom: 1.5rem;
}

.subheadline {
  font-size: 1.25rem;
  opacity: 0.9;
  line-height: 1.6;
  margin-bottom: 3rem;
  max-width: 480px;
}

.features-preview {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
  margin-bottom: 3rem;
}

.feature-item {
  display: flex;
  align-items: flex-start;
  gap: 1rem;
  background: rgba(255, 255, 255, 0.1);
  padding: 1rem;
  border-radius: 12px;
  backdrop-filter: blur(10px);
}

.feature-item .icon {
  font-size: 1.5rem;
}

.feature-item h3 {
  font-size: 1.1rem;
  font-weight: 700;
  margin-bottom: 0.25rem;
}

.feature-item p {
  font-size: 0.9rem;
  opacity: 0.8;
  margin: 0;
}

.social-proof p {
  font-size: 0.875rem;
  opacity: 0.8;
  margin-bottom: 0.75rem;
}

.avatar-group {
  display: flex;
}

.avatar-img {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  border: 2px solid #0EA5E9;
  margin-left: -10px;
  object-fit: cover;
  background-color: white;
}

.avatar-img:first-child {
  margin-left: 0;
}

.avatar-more {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background-color: #F97316;
  border: 2px solid #0EA5E9;
  margin-left: -10px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  font-size: 0.8rem;
  font-weight: 700;
}

.bg-decoration {
  position: absolute;
  top: -20%;
  right: -20%;
  width: 800px;
  height: 800px;
  background: radial-gradient(circle, rgba(255, 255, 255, 0.1) 0%, rgba(255, 255, 255, 0) 70%);
  border-radius: 50%;
  pointer-events: none;
}

/* 右侧：表单区域 */
.form-side {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 2rem;
  background-color: white;
  /* 确保背景不透明 */
  position: relative;
  z-index: 20;
  /* 确保表单位于最上层 */
}

.form-container {
  width: 100%;
  max-width: 420px;
  background: white;
  /* 双重保险 */
  padding: 2rem;
  /* 容器内边距 */
  border-radius: 16px;
  /* 可选：增加样式 */
  box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06);
  /* 阴影用于与背景区分 */
}

.form-header {
  margin-bottom: 2.5rem;
  text-align: center;
}

.form-header h2 {
  font-size: 2rem;
  color: #0C4A6E;
  font-weight: 800;
  margin-bottom: 0.5rem;
}

.form-header p {
  color: #64748B;
  font-size: 1rem;
}

.form-group {
  margin-bottom: 1.5rem;
}

.form-group label {
  display: block;
  font-size: 0.9rem;
  font-weight: 600;
  color: #0C4A6E;
  margin-bottom: 0.5rem;
}

.form-group input {
  width: 100%;
  padding: 0.75rem 1rem;
  border: 2px solid #E2E8F0;
  border-radius: 8px;
  font-size: 1rem;
  transition: all 0.2s;
  color: #0C4A6E;
  background-color: #fff;
  /* 显式白色背景 */
}

.form-group input:focus {
  outline: none;
  border-color: #0EA5E9;
  box-shadow: 0 0 0 3px rgba(14, 165, 233, 0.1);
}

.form-options {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 2rem;
}

.checkbox-container {
  display: flex;
  align-items: center;
  cursor: pointer;
  font-size: 0.9rem;
  color: #64748B;
}

.checkbox-container input {
  margin-right: 0.5rem;
}

.forgot-password {
  font-size: 0.9rem;
  color: #0EA5E9;
  text-decoration: none;
  font-weight: 600;
}

.forgot-password:hover {
  text-decoration: underline;
}

.btn-block {
  width: 100%;
}

.btn-primary {
  background-color: #0EA5E9;
  color: white;
  border: none;
  padding: 0.875rem;
  border-radius: 8px;
  font-size: 1rem;
  font-weight: 700;
  cursor: pointer;
  transition: transform 0.1s, background-color 0.2s;
}

.btn-primary:hover {
  background-color: #0284C7;
  transform: translateY(-1px);
}

.btn-primary:disabled {
  opacity: 0.7;
  cursor: not-allowed;
  transform: none;
}

.form-footer {
  margin-top: 2rem;
  text-align: center;
  font-size: 0.9rem;
  color: #64748B;
}

.form-footer a {
  color: #0EA5E9;
  text-decoration: none;
  font-weight: 700;
}

.error-message {
  margin-top: 1rem;
  color: #ef4444;
  font-size: 0.875rem;
  text-align: center;
  background: #fef2f2;
  padding: 0.5rem;
  border-radius: 6px;
}

/* 液态玻璃主题动画 */
.blob {
  position: absolute;
  border-radius: 50%;
  filter: blur(60px);
  opacity: 0.4;
  animation: float 20s infinite alternate;
  pointer-events: none;
}

.blob-1 {
  top: -10%;
  left: -10%;
  width: 400px;
  height: 400px;
  background: rgba(255, 255, 255, 0.3);
}

.blob-2 {
  bottom: -10%;
  right: -10%;
  width: 300px;
  height: 300px;
  background: rgba(255, 255, 255, 0.2);
}

@media (max-width: 1024px) {
  .headline {
    font-size: 2.5rem;
  }

  .marketing-side {
    padding: 3rem;
  }
}

@media (max-width: 768px) {
  .split-container {
    flex-direction: column;
  }

  .marketing-side {
    display: none;
  }

  .form-side {
    padding: 4rem 2rem;
  }
}
</style>