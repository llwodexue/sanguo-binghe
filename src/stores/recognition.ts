import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { RecognitionStatus, OcrTextBox, StructuredRecord } from '@/types/ocr'
import { useOcr } from '@/composables/useOcr'
import { parseOcrResults } from '@/utils/parser'
import type { PaddleOcrProgressEvent } from 'paddleocr'

/** 需要保留的属性关键词（模糊匹配标签列） */
const INTERESTED_KEYS = [
  '步兵攻击',
  '步兵防御',
  '步兵生命',
  '骑兵攻击',
  '骑兵破坏',
  '弓兵攻击',
  '弓兵破坏'
]

/** 按 X 坐标取左半区域文本框（基于列间隙聚簇） */
function filterLeftHalf(texts: OcrTextBox[]): OcrTextBox[] {
  if (texts.length < 2) return texts
  const withCenter = texts
    .map(t => ({ t, c: t.box.x + t.box.width / 2 }))
    .sort((a, b) => a.c - b.c)

  // 按 X 间隙 > 100px 分簇，只取最左侧的第一个簇
  const firstCluster = new Set<OcrTextBox>()
  firstCluster.add(withCenter[0].t)
  for (let i = 1; i < withCenter.length; i++) {
    if (withCenter[i].c - withCenter[i - 1].c > 100) break
    firstCluster.add(withCenter[i].t)
  }
  return texts.filter(t => firstCluster.has(t))
}

/** 清理属性文本尾部的数字和百分号（处理 OCR 跨列合并的噪点） */
function cleanLabel(text: string): string {
  return text.replace(/[\d.]+%?$/g, '').trim()
}

/** 尝试从合并文本中分离属性名和数值（如 "步兵生命值1078.23%" → ["步兵生命值", "1078.23%"]） */
function splitMerged(text: string): [string, string] {
  const m = text.match(/^(.+?)(\d+(?:\.\d+)?%?)$/)
  if (m) return [m[1].trim(), m[2]]
  return [text.trim(), '']
}

/** 按关键词筛选行（匹配第一列内容） */
function filterByKeys(rows: StructuredRecord[], columns: string[]): StructuredRecord[] {
  if (columns.length === 0) return rows
  const labelCol = columns[0]
  return rows.filter(row => {
    const label = String(row[labelCol] ?? '')
    return INTERESTED_KEYS.some(k => label.includes(k))
  })
}

export const useRecognitionStore = defineStore('recognition', () => {
  const status = ref<RecognitionStatus>('idle')
  const imageUrl = ref<string | null>(null)
  const imageFileName = ref<string | null>(null)
  const modelLoadProgress = ref(0)
  const recognitionProgress = ref(0)
  const rawResults = ref<OcrTextBox[]>([])
  const structuredData = ref<StructuredRecord[]>([])
  const columns = ref<string[]>([])
  const error = ref<string | null>(null)
  const recognitionDurationMs = ref<number | null>(null)

  const hasImage = computed(() => imageUrl.value !== null)
  const hasResults = computed(() => rawResults.value.length > 0)
  const canStartRecognition = computed(() =>
    hasImage.value && status.value !== 'processing' && status.value !== 'loading-model'
  )
  const isProcessing = computed(() =>
    status.value === 'processing' || status.value === 'loading-model'
  )

  function uploadImage(file: File) {
    clearResults()
    imageUrl.value = URL.createObjectURL(file)
    imageFileName.value = file.name
    status.value = 'ready'
  }

  function uploadFromClipboard(blob: Blob) {
    clearResults()
    imageUrl.value = URL.createObjectURL(blob)
    imageFileName.value = 'clipboard.png'
    status.value = 'ready'
  }

  async function startRecognition() {
    if (!imageUrl.value) return

    const {
      detect,
      loadProgress,
      recProgress,
      isProcessing: ocrProcessing,
      error: ocrError
    } = useOcr()
    const startTime = performance.now()

    try {
      status.value = 'loading-model'

      const interval = setInterval(() => {
        modelLoadProgress.value = loadProgress.value
        if (ocrProcessing.value) {
          status.value = 'processing'
          recognitionProgress.value = recProgress.value
        }
      }, 200)

      const texts = await detect(imageUrl.value, 960, (e: PaddleOcrProgressEvent) => {
        if (e.type === 'rec') {
          const p = e.progress
          recognitionProgress.value = p.total > 0 ? Math.round((p.current / p.total) * 100) : 0
        }
      })
      clearInterval(interval)

      rawResults.value = texts
      // 只取左半边 + 筛选目标属性
      const leftTexts = filterLeftHalf(texts)
      const parsed = parseOcrResults(leftTexts)
      const filtered = filterByKeys(parsed.rows, parsed.columns)
      const needRemap = parsed.columns.length === 2
      if (needRemap) {
        const oldKeys = parsed.columns
        structuredData.value = filtered.map(row => {
          const rawLabel = String(row[oldKeys[0]] ?? '')
          const rawValue = String(row[oldKeys[1]] ?? '')
          if (!rawValue) {
            const [label, value] = splitMerged(rawLabel)
            return { '属性': label, '数值': value || '' }
          }
          return {
            '属性': cleanLabel(rawLabel),
            '数值': rawValue
          }
        })
        columns.value = ['属性', '数值']
      } else {
        structuredData.value = filtered
        columns.value = parsed.columns
      }
      recognitionDurationMs.value = Math.round(performance.now() - startTime)
      status.value = 'done'
    } catch (e) {
      const msg = e instanceof Error ? e.message : '识别失败'
      error.value = ocrError.value || msg
      status.value = 'error'
    }
  }

  function clearResults() {
    rawResults.value = []
    structuredData.value = []
    columns.value = []
    error.value = null
    recognitionDurationMs.value = null
  }

  function clearAll() {
    if (imageUrl.value) {
      URL.revokeObjectURL(imageUrl.value)
    }
    imageUrl.value = null
    imageFileName.value = null
    clearResults()
    status.value = 'idle'
    modelLoadProgress.value = 0
    recognitionProgress.value = 0
  }

  return {
    status,
    imageUrl,
    imageFileName,
    modelLoadProgress,
    recognitionProgress,
    rawResults,
    structuredData,
    columns,
    error,
    recognitionDurationMs,
    hasImage,
    hasResults,
    canStartRecognition,
    isProcessing,
    uploadImage,
    uploadFromClipboard,
    startRecognition,
    clearResults,
    clearAll
  }
})
