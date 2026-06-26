<script setup lang="ts">
import { computed } from 'vue'
import type { StructuredRecord } from '@/types/ocr'
import { ElMessage } from 'element-plus'

const props = defineProps<{
  data: StructuredRecord[]
  columns: string[]
  loading?: boolean
  emptyText?: string
  exportable?: boolean
}>()

const filename = computed(() => {
  const now = new Date()
  const ts = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}_${String(now.getHours()).padStart(2, '0')}${String(now.getMinutes()).padStart(2, '0')}`
  return `ocr_result_${ts}`
})

function toCsv(): string {
  if (props.data.length === 0) return ''
  const header = props.columns.map(c => escapeCsv(c)).join(',')
  const rows = props.data.map(row =>
    props.columns.map(c => escapeCsv(String(row[c] ?? ''))).join(',')
  )
  return '﻿' + [header, ...rows].join('\n')
}

function escapeCsv(value: string): string {
  if (value.includes(',') || value.includes('"') || value.includes('\n')) {
    return '"' + value.replace(/"/g, '""') + '"'
  }
  return value
}

function toTsv(): string {
  if (props.data.length === 0) return ''
  const header = props.columns.join('\t')
  const rows = props.data.map(row =>
    props.columns.map(c => String(row[c] ?? '')).join('\t')
  )
  return [header, ...rows].join('\n')
}

async function handleCopy() {
  try {
    await navigator.clipboard.writeText(toTsv())
    ElMessage.success('已复制到剪贴板')
  } catch {
    ElMessage.error('复制失败，请检查浏览器权限')
  }
}

function handleDownloadCsv() {
  const csv = toCsv()
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `${filename.value}.csv`
  a.click()
  URL.revokeObjectURL(url)
  ElMessage.success('CSV 文件已下载')
}
</script>

<template>
  <div class="structured-table">
    <el-empty
      v-if="data.length === 0"
      :description="emptyText ?? '暂无结构化数据'"
    />

    <template v-else>
      <div v-if="exportable !== false" class="toolbar">
        <el-button size="small" @click="handleCopy">
          复制为表格
        </el-button>
        <el-button size="small" @click="handleDownloadCsv">
          下载 CSV
        </el-button>
      </div>

      <el-table
        :data="data"
        stripe
        border
        v-loading="loading"
        max-height="480"
      >
        <el-table-column
          v-for="col in columns"
          :key="col"
          :prop="col"
          :label="col"
          min-width="120"
          show-overflow-tooltip
        />
      </el-table>
    </template>
  </div>
</template>

<style scoped lang="scss">
.structured-table {
  margin-top: 16px;
}

.toolbar {
  display: flex;
  gap: 8px;
  margin-bottom: 12px;
}

@media (max-width: 768px) {
  .structured-table :deep(.el-table) {
    font-size: 13px;
  }

  .toolbar {
    flex-wrap: wrap;
    gap: 6px;
  }
}
</style>
