import type { OcrTextBox, ParsedTableData } from '@/types/ocr'

export interface ParserOptions {
  rowThreshold?: number
  detectHeader?: boolean
  minConfidence?: number
}

export function parseOcrResults(
  texts: OcrTextBox[],
  options: ParserOptions = {}
): ParsedTableData {
  const {
    rowThreshold,
    detectHeader = true,
    minConfidence = 0.3
  } = options

  const filtered = texts.filter(t => t.confidence >= minConfidence)
  if (filtered.length === 0) return { columns: [], rows: [] }

  // 按 Y 坐标聚类成行
  const sorted = [...filtered].sort((a, b) => a.box.y - b.box.y)

  const rows: OcrTextBox[][] = []
  let currentRow: OcrTextBox[] = [sorted[0]]
  const heights = filtered.map(t => t.box.height)
  const medianHeight = median(heights)
  const threshold = rowThreshold ?? medianHeight * 0.6

  for (let i = 1; i < sorted.length; i++) {
    if (Math.abs(sorted[i].box.y - sorted[i - 1].box.y) < threshold) {
      currentRow.push(sorted[i])
    } else {
      rows.push(currentRow)
      currentRow = [sorted[i]]
    }
  }
  rows.push(currentRow)

  // 每行内按 X 排序
  for (const row of rows) {
    row.sort((a, b) => a.box.x - b.box.x)
  }

  // 判断是否有表头行
  const maxCols = Math.max(...rows.map(r => r.length))
  const hasHeaderRow = detectHeader && rows.length > 1 && rows[0].length >= maxCols - 1

  // 生成列名
  const columns: string[] = []
  if (hasHeaderRow) {
    for (const cell of rows[0]) {
      columns.push(cell.text.trim())
    }
  } else {
    for (let i = 0; i < maxCols; i++) {
      columns.push(`列${i + 1}`)
    }
  }

  // 生成数据行
  const startRow = hasHeaderRow ? 1 : 0
  const dataRows = rows.slice(startRow).map(row => {
    const record: Record<string, string | number> = {}
    for (let i = 0; i < columns.length; i++) {
      record[columns[i]] = i < row.length ? row[i].text.trim() : ''
    }
    return record
  })

  return { columns, rows: dataRows }
}

export function isTabularData(texts: OcrTextBox[]): boolean {
  if (texts.length < 4) return false
  const rows = clusterByY(texts)
  if (rows.length < 2) return false
  const counts = rows.map(r => r.length)
  const avgCount = counts.reduce((a, b) => a + b, 0) / counts.length
  const consistent = counts.filter(c => Math.abs(c - avgCount) <= 1).length
  return consistent >= counts.length * 0.7
}

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  return sorted.length % 2 !== 0 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2
}

function clusterByY(texts: OcrTextBox[]): OcrTextBox[][] {
  const sorted = [...texts].sort((a, b) => a.box.y - b.box.y)
  if (sorted.length === 0) return []
  const heights = texts.map(t => t.box.height)
  const threshold = median(heights) * 0.6

  const rows: OcrTextBox[][] = []
  let current: OcrTextBox[] = [sorted[0]]
  for (let i = 1; i < sorted.length; i++) {
    if (Math.abs(sorted[i].box.y - sorted[i - 1].box.y) < threshold) {
      current.push(sorted[i])
    } else {
      rows.push(current)
      current = [sorted[i]]
    }
  }
  rows.push(current)
  return rows
}
