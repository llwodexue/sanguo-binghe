<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'

const props = defineProps<{
  modelValue: string | null
  disabled?: boolean
  accept?: string
}>()

const emit = defineEmits<{
  (e: 'update:modelValue', value: string | null): void
  (e: 'upload', imageUrl: string, file: File): void
}>()

const dropZone = ref<HTMLDivElement>()
const fileInput = ref<HTMLInputElement>()
const isDragging = ref(false)

function triggerFileInput() {
  fileInput.value?.click()
}

function handleFileSelect(file: File) {
  if (!file.type.startsWith('image/')) {
    return
  }
  const url = URL.createObjectURL(file)
  emit('update:modelValue', url)
  emit('upload', url, file)
}

function onFileInputChange(e: Event) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  if (file) handleFileSelect(file)
  input.value = ''
}

function onDragEnter(e: DragEvent) {
  e.preventDefault()
  isDragging.value = true
}

function onDragOver(e: DragEvent) {
  e.preventDefault()
  isDragging.value = true
}

function onDragLeave() {
  isDragging.value = false
}

function onDrop(e: DragEvent) {
  e.preventDefault()
  isDragging.value = false
  const file = e.dataTransfer?.files?.[0]
  if (file) handleFileSelect(file)
}

function onPaste(e: ClipboardEvent) {
  const items = e.clipboardData?.items
  if (!items) return
  for (const item of items) {
    if (item.type.startsWith('image/')) {
      const blob = item.getAsFile()
      if (blob) handleFileSelect(blob)
      break
    }
  }
}

function clearImage() {
  if (props.modelValue) {
    URL.revokeObjectURL(props.modelValue)
  }
  emit('update:modelValue', null)
}

onMounted(() => {
  document.addEventListener('paste', onPaste)
})

onUnmounted(() => {
  document.removeEventListener('paste', onPaste)
})
</script>

<template>
  <div class="image-uploader">
    <div
      v-if="!modelValue"
      ref="dropZone"
      class="drop-zone"
      :class="{ 'is-dragging': isDragging, 'is-disabled': disabled }"
      @dragenter="onDragEnter"
      @dragover="onDragOver"
      @dragleave="onDragLeave"
      @drop="onDrop"
    >
      <div class="drop-content">
        <el-icon :size="32" color="#909399">
          <svg viewBox="0 0 1024 1024" fill="currentColor" width="1em" height="1em">
            <path d="M853.333333 170.666667c17.066667 0 32 14.933333 32 32v618.666666c0 17.066667-14.933333 32-32 32H170.666667c-17.066667 0-32-14.933333-32-32V202.666667c0-17.066667 14.933333-32 32-32h682.666666zM128 256v512c0 17.066667 14.933333 32 32 32h704c6.4 0 10.666667-4.266667 10.666667-10.666667V266.666667c0-6.4-4.266667-10.666667-10.666667-10.666667H160c-17.066667 0-32 14.933333-32 32z m138.666667 106.666667c0-17.066667 12.8-32 32-32s32 14.933333 32 32-12.8 32-32 32-32-14.933333-32-32z m64 170.666666l117.333333 149.333334 85.333333-106.666667 149.333334 192H330.666667l-74.666667-96h74.666667z"/>
          </svg>
        </el-icon>
        <p class="drop-text">拖拽截图到此处，或点击选择文件</p>
        <p class="drop-hint">支持 Ctrl+V 粘贴图片</p>
        <el-button type="primary" :disabled="disabled" @click="triggerFileInput">
          选择文件
        </el-button>
        <input
          ref="fileInput"
          type="file"
          :accept="accept ?? 'image/*'"
          class="hidden-input"
          @change="onFileInputChange"
        />
      </div>
    </div>

    <div v-else class="preview-area">
      <el-image
        :src="modelValue"
        fit="contain"
        class="preview-image"
        :preview-src-list="[modelValue]"
      />
      <div class="preview-actions">
        <el-button
          type="danger"
          size="small"
          :disabled="disabled"
          @click="clearImage"
        >
          清除图片
        </el-button>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.image-uploader {
  width: 100%;
}

.drop-zone {
  border: 2px dashed #dcdfe6;
  border-radius: 8px;
  padding: 32px 20px;
  text-align: center;
  cursor: pointer;
  transition: border-color 0.3s, background-color 0.3s;

  &:hover,
  &.is-dragging {
    border-color: #409eff;
    background-color: #ecf5ff;
  }

  &.is-disabled {
    cursor: not-allowed;
    opacity: 0.6;
  }
}

.drop-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
}

.drop-text {
  font-size: 14px;
  color: #606266;
  margin: 0;
}

.drop-hint {
  font-size: 12px;
  color: #c0c4cc;
  margin: 0;
}

.hidden-input {
  display: none;
}

.preview-area {
  position: relative;
  border-radius: 8px;
  overflow: hidden;
  background: #000;
}

.preview-image {
  width: 100%;
  max-height: 480px;
  display: block;
}

.preview-actions {
  position: absolute;
  bottom: 12px;
  right: 12px;
  display: flex;
  gap: 8px;
}

@media (max-width: 768px) {
  .drop-zone {
    padding: 24px 12px;
  }

  .drop-text {
    font-size: 13px;
  }

  .preview-image {
    max-height: 280px;
  }
}
</style>
