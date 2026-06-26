/** OCR 检测到的文本框坐标 */
export interface OcrBox {
  x: number
  y: number
  width: number
  height: number
}

/** OCR 检测到的单个识别结果 */
export interface OcrTextBox {
  text: string
  confidence: number
  box: OcrBox
}

/** 结构化表格中的一行 */
export interface StructuredRecord {
  [columnName: string]: string | number
}

/** 解析后的表格数据 */
export interface ParsedTableData {
  columns: string[]
  rows: StructuredRecord[]
}

/** 识别流程状态 */
export type RecognitionStatus =
  | 'idle'
  | 'loading-model'
  | 'ready'
  | 'processing'
  | 'done'
  | 'error'
