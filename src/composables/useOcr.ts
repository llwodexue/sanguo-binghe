import { ref, type Ref } from 'vue'
import type { OcrTextBox } from '@/types/ocr'
import type { RecognitionResult, PaddleOcrProgressEvent } from 'paddleocr'
import { PaddleOcrService } from 'paddleocr'

let ocrInstance: PaddleOcrService | null = null
let initPromise: Promise<void> | null = null

export function useOcr() {
  const isLoaded: Ref<boolean> = ref(false)
  const isProcessing: Ref<boolean> = ref(false)
  const loadProgress: Ref<number> = ref(0)
  const recProgress: Ref<number> = ref(0)
  const error: Ref<string | null> = ref(null)

  async function fetchBuffer(url: string): Promise<ArrayBuffer> {
    const resp = await fetch(url)
    if (!resp.ok) throw new Error(`加载模型失败: ${url} (${resp.status})`)
    return resp.arrayBuffer()
  }

  async function init(): Promise<void> {
    if (ocrInstance?.isInitialized()) return
    if (initPromise) return initPromise

    initPromise = (async () => {
      loadProgress.value = 5
      try {
        const ort = await import('onnxruntime-web')
        // 用 CDN 加载 ORT WASM 文件，避免服务器 .mjs MIME type 配置问题
        ort.env.wasm.wasmPaths = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.27.0/dist/'
        ort.env.wasm.numThreads = navigator.hardwareConcurrency ?? 4
        loadProgress.value = 15

        const [detBuffer, recBuffer, dictText] = await Promise.all([
          fetchBuffer('/models/ch_PP-OCRv4_det_infer.onnx'),
          fetchBuffer('/models/ch_PP-OCRv4_rec_infer.onnx'),
          fetch('/models/ppocr_keys_v1.txt').then(r => r.text())
        ])
        loadProgress.value = 70

        ocrInstance = await PaddleOcrService.createInstance({
          ort,
          detection: { modelBuffer: detBuffer },
          recognition: {
            modelBuffer: recBuffer,
            charactersDictionary: ['', ...dictText.split(/\r?\n/).filter(Boolean)]
          }
        })
        loadProgress.value = 100
        isLoaded.value = true
        error.value = null
      } catch (e) {
        const msg = e instanceof Error ? e.message : 'OCR 引擎初始化失败'
        error.value = msg
        loadProgress.value = 0
        throw e
      }
    })()

    return initPromise
  }

  /** 加载图片并按 maxSide 缩放到 Canvas 提取像素，减少大图处理开销 */
  async function imageUrlToInput(
    imageUrl: string,
    maxSide = 960
  ): Promise<{ data: Uint8Array; width: number; height: number }> {
    return new Promise((resolve, reject) => {
      const img = new Image()
      img.onload = () => {
        let w = img.width
        let h = img.height
        if (Math.max(w, h) > maxSide) {
          const ratio = maxSide / Math.max(w, h)
          w = Math.round(w * ratio)
          h = Math.round(h * ratio)
        }
        const canvas = document.createElement('canvas')
        canvas.width = w
        canvas.height = h
        const ctx = canvas.getContext('2d')
        if (!ctx) return reject(new Error('无法创建 Canvas'))
        ctx.drawImage(img, 0, 0, w, h)
        const imageData = ctx.getImageData(0, 0, w, h)
        resolve({
          data: new Uint8Array(imageData.data),
          width: w,
          height: h
        })
      }
      img.onerror = () => reject(new Error('图片加载失败'))
      img.src = imageUrl
    })
  }

  function toOcrTextBox(r: RecognitionResult): OcrTextBox {
    return {
      text: r.text,
      confidence: r.confidence,
      box: { x: r.box.x, y: r.box.y, width: r.box.width, height: r.box.height }
    }
  }

  async function detect(
    imageUrl: string,
    maxSide = 960,
    onProgress?: (e: PaddleOcrProgressEvent) => void
  ): Promise<OcrTextBox[]> {
    if (!ocrInstance) await init()
    if (!ocrInstance) throw new Error('OCR 引擎未初始化')

    isProcessing.value = true
    recProgress.value = 0
    error.value = null

    try {
      const input = await imageUrlToInput(imageUrl, maxSide)
      const results = await ocrInstance.recognize(input, { onProgress })
      return results.map(toOcrTextBox)
    } catch (e) {
      const msg = e instanceof Error ? e.message : '图片识别失败'
      error.value = msg
      throw e
    } finally {
      isProcessing.value = false
    }
  }

  async function dispose(): Promise<void> {
    if (ocrInstance) {
      try { await ocrInstance.destroy() } catch { /* ignore */ }
      ocrInstance = null
    }
    initPromise = null
    isLoaded.value = false
    loadProgress.value = 0
    recProgress.value = 0
    error.value = null
  }

  return { isLoaded, isProcessing, loadProgress, recProgress, error, init, detect, dispose }
}
