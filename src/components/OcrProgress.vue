<script setup lang="ts">
import type { RecognitionStatus } from '@/types/ocr'

defineProps<{
  status: RecognitionStatus
  modelLoadProgress: number
  recognitionProgress: number
  error: string | null
}>()

const emit = defineEmits<{
  (e: 'start'): void
}>()

const stepIndex: Record<RecognitionStatus, number> = {
  'idle': 0,
  'loading-model': 1,
  'ready': 0,
  'processing': 1,
  'done': 2,
  'error': 0
}
</script>

<template>
  <div class="ocr-progress">
    <el-steps :active="stepIndex[status]" align-center>
      <el-step title="上传截图" />
      <el-step title="识别文字" />
      <el-step title="查看结果" />
    </el-steps>

    <div class="progress-body">
      <!-- 模型加载进度 -->
      <div v-if="status === 'loading-model'" class="progress-item">
        <el-alert
          title="正在加载 OCR 模型..."
          type="info"
          :closable="false"
          show-icon
        />
        <el-progress
          :percentage="modelLoadProgress"
          :indeterminate="modelLoadProgress === 0"
          :duration="0.3"
        />
      </div>

      <!-- 识别中 -->
      <div v-if="status === 'processing'" class="progress-item">
        <el-alert
          title="正在识别图片文字..."
          type="info"
          :closable="false"
          show-icon
        />
        <el-progress
          :percentage="recognitionProgress"
          :indeterminate="recognitionProgress === 0"
          :duration="0.3"
        />
      </div>

      <!-- 完成 -->
      <div v-if="status === 'done'" class="progress-item">
        <el-alert
          title="识别完成"
          type="success"
          :closable="false"
          show-icon
        />
      </div>

      <!-- 错误 -->
      <div v-if="status === 'error'" class="progress-item">
        <el-alert
          :title="error ?? '识别失败'"
          type="error"
          :closable="false"
          show-icon
        />
      </div>

      <!-- 就绪状态 - 开始按钮 -->
      <div v-if="status === 'ready'" class="progress-item">
        <el-button type="primary" size="large" @click="emit('start')">
          开始识别
        </el-button>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.ocr-progress {
  background: #fff;
  border-radius: 8px;
  padding: 24px;
  margin-bottom: 16px;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.06);
}

.progress-body {
  margin-top: 20px;
  display: flex;
  justify-content: center;
}

.progress-item {
  width: 100%;
  max-width: 480px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  align-items: center;
}

@media (max-width: 768px) {
  .ocr-progress {
    padding: 12px;
    margin-bottom: 12px;
  }

  .progress-body {
    margin-top: 12px;
  }
}
</style>
