import * as ort from 'onnxruntime-node'
import { PaddleOcrService } from 'paddleocr'
import { readFileSync } from 'fs'
import sharp from 'sharp'

const MODEL_DIR = new URL('../public/models/', import.meta.url).pathname.slice(1)

async function main() {
  const imagePath = process.argv[2] || '三冰战力.png'
  console.log(`图片: ${imagePath}`)
  console.log('加载模型中...')

  const [detBuffer, recBuffer, dictText] = await Promise.all([
    readFileSync(MODEL_DIR + 'ch_PP-OCRv4_det_infer.onnx').buffer,
    readFileSync(MODEL_DIR + 'ch_PP-OCRv4_rec_infer.onnx').buffer,
    readFileSync(MODEL_DIR + 'ppocr_keys_v1.txt', 'utf-8')
  ])

  const dictChars = ['', ...dictText.split(/\r?\n/).filter(Boolean)]
  console.log(`字典字符数: ${dictChars.length}`)

  const service = await PaddleOcrService.createInstance({
    ort,
    detection: { modelBuffer: detBuffer },
    recognition: { modelBuffer: recBuffer, charactersDictionary: dictChars }
  })
  console.log('模型加载完成')

  // sharp 加载图片，提取 RGBA 原始数据
  const { data, info } = await sharp(imagePath)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })

  const input = {
    data: new Uint8Array(data),
    width: info.width,
    height: info.height
  }
  console.log(`图片尺寸: ${info.width}x${info.height}, channels: ${info.channels}`)

  // 识别
  console.log('识别中...')
  const results = await service.recognize(input)

  console.log(`\n识别到 ${results.length} 个文本块:\n`)
  for (const r of results) {
    const conf = (r.confidence * 100).toFixed(1)
    console.log(`  [${conf}%] x=${r.box.x} y=${r.box.y} w=${r.box.width} h=${r.box.height} | ${r.text}`)
  }
}

main().catch(e => {
  console.error('失败:', e.message)
  console.error(e.stack)
  process.exit(1)
})
