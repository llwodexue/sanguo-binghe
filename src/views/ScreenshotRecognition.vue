<script setup lang="ts">
import { onMounted } from 'vue'
import { storeToRefs } from 'pinia'
import { useRecognitionStore } from '@/stores/recognition'
import { useOcr } from '@/composables/useOcr'
import ImageUploader from '@/components/ImageUploader.vue'
import OcrProgress from '@/components/OcrProgress.vue'
import RecognitionResult from '@/components/RecognitionResult.vue'
import StructuredDataTable from '@/components/StructuredDataTable.vue'

const store = useRecognitionStore()
const {
  status,
  imageUrl,
  modelLoadProgress,
  recognitionProgress,
  error,
  rawResults,
  structuredData,
  columns,
  isProcessing
} = storeToRefs(store)

// 页面加载即预热 OCR 引擎，用户上传完截图时模型已就绪
onMounted(() => {
  useOcr().init().catch(() => { /* 预热失败不阻塞，点识别时重试 */ })
})

function handleImageUpload(_url: string, file: File) {
  store.uploadImage(file)
}

function handleStartRecognition() {
  store.startRecognition()
}
</script>

<template>
  <div class="recognition-page">
    <header class="page-header">
      <h1 class="page-title">截图识别</h1>
      <p class="page-desc">上传或粘贴游戏截图，自动识别文字并生成数据表格</p>
    </header>

    <OcrProgress
      :status="status"
      :model-load-progress="modelLoadProgress"
      :recognition-progress="recognitionProgress"
      :error="error"
      @start="handleStartRecognition"
    />

    <div class="main-grid">
      <section class="upload-section">
        <h2 class="section-title">截图</h2>
        <ImageUploader
          :model-value="imageUrl"
          :disabled="isProcessing"
          @update:model-value="(v) => v === null && store.clearAll()"
          @upload="handleImageUpload"
        />
      </section>

      <section v-if="status === 'done'" class="results-section">
        <el-tabs model-value="structured">
          <el-tab-pane label="数据表格" name="structured">
            <StructuredDataTable
              :data="structuredData"
              :columns="columns"
              :loading="false"
              exportable
            />
          </el-tab-pane>
          <el-tab-pane label="原始结果" name="raw">
            <RecognitionResult
              :texts="rawResults"
              :loading="false"
            />
          </el-tab-pane>
        </el-tabs>
      </section>

      <section v-else-if="status === 'idle'" class="empty-section">
        <el-empty description="请先上传一张游戏截图" />
      </section>
    </div>
  </div>
</template>

<style scoped lang="scss">
.recognition-page {
  max-width: 1100px;
  margin: 0 auto;
  padding: 24px 16px 48px;
}

.page-header {
  text-align: center;
  margin-bottom: 24px;
}

.page-title {
  font-size: 28px;
  font-weight: 600;
  margin: 0 0 8px;
  color: #303133;
}

.page-desc {
  font-size: 14px;
  color: #909399;
  margin: 0;
}

.main-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 16px;
}

.upload-section {
  background: #fff;
  border-radius: 8px;
  padding: 24px;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.06);
}

.section-title {
  font-size: 16px;
  font-weight: 500;
  margin: 0 0 16px;
  color: #303133;
}

.results-section {
  background: #fff;
  border-radius: 8px;
  padding: 16px 24px;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.06);
}

.empty-section {
  background: #fff;
  border-radius: 8px;
  padding: 48px 24px;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.06);
}

@media (max-width: 768px) {
  .recognition-page {
    padding: 16px 8px 32px;
  }

  .page-title {
    font-size: 20px;
  }

  .page-desc {
    font-size: 13px;
  }

  .upload-section,
  .results-section,
  .empty-section {
    padding: 12px;
    border-radius: 4px;
  }

  .section-title {
    font-size: 15px;
  }
}
</style>
