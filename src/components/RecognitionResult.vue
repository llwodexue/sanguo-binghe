<script setup lang="ts">
import { computed } from 'vue'
import type { OcrTextBox } from '@/types/ocr'

const props = defineProps<{
  texts: OcrTextBox[]
  loading?: boolean
  emptyText?: string
}>()

const sortedTexts = computed(() =>
  [...props.texts].sort((a, b) => b.confidence - a.confidence)
)

function formatBox(box: OcrTextBox['box']): string {
  return `${Math.round(box.x)},${Math.round(box.y)} ${Math.round(box.width)}x${Math.round(box.height)}`
}

function confidenceColor(mean: number): string {
  if (mean >= 0.8) return '#67c23a'
  if (mean >= 0.5) return '#e6a23c'
  return '#f56c6c'
}
</script>

<template>
  <div class="recognition-result">
    <el-empty
      v-if="texts.length === 0"
      :description="emptyText ?? '暂无识别结果'"
    />
    <el-table
      v-else
      :data="sortedTexts"
      stripe
      border
      v-loading="loading"
      max-height="480"
    >
      <el-table-column type="index" label="#" width="50" />
      <el-table-column prop="text" label="识别文本" min-width="180" />
      <el-table-column prop="confidence" label="置信度" width="130" sortable>
        <template #default="{ row }">
          <div class="confidence-cell">
            <span :style="{ color: confidenceColor(row.confidence) }">
              {{ (row.confidence * 100).toFixed(1) }}%
            </span>
            <el-progress
              :percentage="row.confidence * 100"
              :color="confidenceColor(row.confidence)"
              :show-text="false"
              :stroke-width="4"
            />
          </div>
        </template>
      </el-table-column>
      <el-table-column label="坐标区域" width="180">
        <template #default="{ row }">
          <span class="box-text">{{ formatBox(row.box) }}</span>
        </template>
      </el-table-column>
    </el-table>
  </div>
</template>

<style scoped lang="scss">
.recognition-result {
  margin-top: 16px;
}

.confidence-cell {
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: 13px;
}

.box-text {
  font-size: 12px;
  color: #909399;
  font-family: monospace;
}
</style>
