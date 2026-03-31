<script setup>
import { ref, reactive } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { ArrowLeft, Calendar, User, Phone, MapLocation, Document } from '@element-plus/icons-vue'

const router = useRouter()
const formRef = ref(null)
const loading = ref(false)

const form = reactive({
  type: '',
  dateRange: [],
  reason: '',
  destination: '',
  contact: '',
  approver: ''
})

const rules = {
  type: [{ required: true, message: '请选择请假类型', trigger: 'change' }],
  dateRange: [{ required: true, message: '请选择请假时间', trigger: 'change' }],
  reason: [{ required: true, message: '请输入请假事由', trigger: 'blur' }],
  contact: [{ required: true, message: '请输入联系方式', trigger: 'blur' }],
  approver: [{ required: true, message: '请选择审批人', trigger: 'change' }]
}

const leaveTypes = [
  { label: '病假', value: 'sick' },
  { label: '事假', value: 'personal' },
  { label: '实习', value: 'internship' },
  { label: '其他', value: 'other' }
]

const approvers = [
  { label: '辅导员 - 王老师', value: 'wang' },
  { label: '班主任 - 李老师', value: 'li' },
  { label: '系主任 - 张教授', value: 'zhang' }
]

const goBack = () => {
  router.back()
}

const submitForm = async (formEl) => {
  if (!formEl) return
  await formEl.validate((valid, fields) => {
    if (valid) {
      loading.value = true
      // 模拟 API 调用
      setTimeout(() => {
        loading.value = false
        ElMessage.success('申请提交成功，请等待审批')
        router.push('/todo')
      }, 1500)
    } else {
      console.log('error submit!', fields)
    }
  })
}
</script>

<template>
  <div class="leave-application-page">
    <div class="header">
      <div class="back-btn" @click="goBack">
        <el-icon><ArrowLeft /></el-icon>
        <span>返回</span>
      </div>
      <h1>请假申请</h1>
    </div>

    <div class="form-container glass-panel">
      <el-form 
        ref="formRef" 
        :model="form" 
        :rules="rules" 
        label-position="top"
        class="leave-form"
      >
        <el-row :gutter="20">
          <el-col :span="12" :xs="24">
            <el-form-item label="请假类型" prop="type">
              <el-select v-model="form.type" placeholder="请选择类型" style="width: 100%">
                <template #prefix><el-icon><Document /></el-icon></template>
                <el-option 
                  v-for="item in leaveTypes" 
                  :key="item.value" 
                  :label="item.label" 
                  :value="item.value" 
                />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12" :xs="24">
             <el-form-item label="审批人" prop="approver">
              <el-select v-model="form.approver" placeholder="请选择审批人" style="width: 100%">
                <template #prefix><el-icon><User /></el-icon></template>
                <el-option 
                  v-for="item in approvers" 
                  :key="item.value" 
                  :label="item.label" 
                  :value="item.value" 
                />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>

        <el-form-item label="请假时间" prop="dateRange">
          <el-date-picker
            v-model="form.dateRange"
            type="datetimerange"
            range-separator="至"
            start-placeholder="开始时间"
            end-placeholder="结束时间"
            style="width: 100%"
            :prefix-icon="Calendar"
          />
        </el-form-item>

        <el-form-item label="去向地点" prop="destination">
          <el-input v-model="form.destination" placeholder="请输入离校后的去向地点">
            <template #prefix><el-icon><MapLocation /></el-icon></template>
          </el-input>
        </el-form-item>

        <el-form-item label="紧急联系电话" prop="contact">
          <el-input v-model="form.contact" placeholder="请输入紧急联系方式">
            <template #prefix><el-icon><Phone /></el-icon></template>
          </el-input>
        </el-form-item>

        <el-form-item label="请假事由" prop="reason">
          <el-input 
            v-model="form.reason" 
            type="textarea" 
            :rows="4" 
            placeholder="请详细说明请假原因..."
          />
        </el-form-item>

        <div class="form-actions">
          <el-button @click="goBack" class="cancel-btn">取消</el-button>
          <el-button type="primary" :loading="loading" @click="submitForm(formRef)" class="submit-btn">
            提交申请
          </el-button>
        </div>
      </el-form>
    </div>
  </div>
</template>

<style scoped>
.leave-application-page {
  padding: 2rem;
  max-width: 800px;
  margin: 0 auto;
  min-height: 100vh;
}

.header {
  display: flex;
  align-items: center;
  margin-bottom: 2rem;
  position: relative;
}

.back-btn {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  cursor: pointer;
  font-weight: 600;
  color: #64748b;
  transition: color 0.2s;
  position: absolute;
  left: 0;
}

.back-btn:hover {
  color: #0EA5E9;
}

.header h1 {
  flex: 1;
  text-align: center;
  font-size: 1.8rem;
  color: #1e293b;
  font-weight: 800;
  margin: 0;
}

.form-container {
  padding: 2.5rem;
  border-radius: 24px;
  background: rgba(255, 255, 255, 0.7);
  border: 1px solid rgba(255, 255, 255, 0.5);
}

.glass-panel {
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.05);
}

:deep(.el-form-item__label) {
  font-weight: 600;
  color: #334155;
}

:deep(.el-input__wrapper),
:deep(.el-textarea__inner) {
  border-radius: 8px;
  box-shadow: 0 0 0 1px #e2e8f0 inset;
  background-color: rgba(255, 255, 255, 0.5);
}

:deep(.el-input__wrapper.is-focus),
:deep(.el-textarea__inner:focus) {
  box-shadow: 0 0 0 1px #0EA5E9 inset;
}

.form-actions {
  display: flex;
  justify-content: flex-end;
  gap: 1rem;
  margin-top: 2rem;
  padding-top: 2rem;
  border-top: 1px solid rgba(0, 0, 0, 0.05);
}

.submit-btn {
  background: linear-gradient(135deg, #0EA5E9 0%, #0284C7 100%);
  border: none;
  padding: 12px 24px;
  border-radius: 8px;
  font-weight: 600;
  transition: transform 0.1s;
}

.submit-btn:hover {
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(14, 165, 233, 0.3);
}

.submit-btn:active {
  transform: translateY(0);
}

.cancel-btn {
  border: 1px solid #e2e8f0;
  background: transparent;
  color: #64748b;
}

.cancel-btn:hover {
  background: rgba(255, 255, 255, 0.5);
  color: #334155;
}

@media (max-width: 640px) {
  .leave-application-page {
    padding: 1rem;
  }
  
  .form-container {
    padding: 1.5rem;
  }
  
  .header h1 {
    font-size: 1.5rem;
  }
}
</style>