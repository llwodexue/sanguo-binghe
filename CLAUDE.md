# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 项目概述

三国游戏辅助工具的截图识别模块。浏览器端本地运行 PaddleOCR（PP-OCRv4），识别游戏截图中的表格数据，生成结构化表格并支持导出 CSV。

## 常用命令

```bash
pnpm dev                  # 启动开发服务器
pnpm build                # 类型检查 + 生产构建
node scripts/test-ocr.mjs <图片路径>   # CLI 测试 OCR 识别
powershell -ExecutionPolicy Bypass -File scripts/download-models.ps1  # 下载模型
```

## 技术栈

Vue 3 (Composition API + `<script setup>`) + TypeScript + Vite + Element Plus + Pinia + TailwindCSS + SCSS

## 架构

```
ScreenshotRecognition.vue (页面编排)
  ├── ImageUploader.vue        # 拖拽/点击/粘贴上传
  ├── OcrProgress.vue          # 步骤条 + 进度 + 开始按钮
  ├── RecognitionResult.vue    # 原始 OCR 文本表
  └── StructuredDataTable.vue  # 结构化数据表 + CSV/TSV 导出
        ↑
  useRecognitionStore (Pinia)   # 状态机: idle→loading-model→ready→processing→done/error
        ↑
  useOcr.ts (单例 composable)   # 封装 PaddleOcrService + onnxruntime-web
        ↑
  parser.ts (纯函数)            # OCR 空间坐标 → 按 Y 聚类行、按 X 排序列 → 结构化表格
```

**数据流**：用户上传图片 → `URL.createObjectURL` → Canvas 提取 RGBA → PaddleOCR 检测+识别 → `OcrTextBox[]` → parser 解析 → `StructuredRecord[]` → Element Plus Table

## OCR 关键细节

- 字典文件 `ppocr_keys_v1.txt` 每行一个字符，共 6623 个。传递给 `PaddleOcrService` 时必须**首位置空**（`['', ...chars]`），因为 CTC decoder 中 class 0 = blank，class 1 才对应字典第一个字符
- 模型文件（~15MB）放 `public/models/`，页面 `onMounted` 时后台加载预热
- ORT WASM 文件（`public/ort/`）需同时包含 `.wasm` 和 `.mjs` 文件
- Vite 需 `optimizeDeps.exclude: ['onnxruntime-web']`，否则模块改写导致 WASM 加载失败
- WASM 路径用绝对 URL（`new URL('/ort/', location.origin).href`），绕过 Vite 模块拦截

## CLI 测试

`scripts/test-ocr.mjs` 用 `onnxruntime-node` + `sharp` 替代浏览器 API，可在终端验证识别效果，无需打开浏览器。调试时优先用这个。
