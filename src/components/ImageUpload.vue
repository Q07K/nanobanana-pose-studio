<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue';

const emit = defineEmits(['image-selected']);
const previewUrl = ref<string | null>(null);
const fileInput = ref<HTMLInputElement | null>(null);

const onFileChange = (event: Event) => {
  const input = event.target as HTMLInputElement;
  if (!input.files?.length) return;

  const file = input.files[0]!;
  readAndEmitFile(file);
};

const handlePaste = (event: ClipboardEvent) => {
  const items = event.clipboardData?.items;
  if (!items) return;

  for (const item of items) {
    if (item.type.indexOf('image') !== -1) {
      const file = item.getAsFile();
      if (file) {
        readAndEmitFile(file);
        break; // Process only the first image found
      }
    }
  }
};

const readAndEmitFile = (file: File) => {
  const reader = new FileReader();
  reader.onload = (e) => {
    const result = e.target?.result as string;
    previewUrl.value = result;
    emit('image-selected', result);
  };
  reader.readAsDataURL(file);
};

const triggerUpload = () => {
    fileInput.value?.click();
};

onMounted(() => {
  window.addEventListener('paste', handlePaste);
});

onUnmounted(() => {
  window.removeEventListener('paste', handlePaste);
});
</script>

<template>
  <div class="image-upload">
    <div 
      class="upload-area" 
      :class="{ 'has-image': !!previewUrl }"
      :style="{ backgroundImage: previewUrl ? `url(${previewUrl})` : 'none' }"
      @click="triggerUpload"
    >
      <div v-if="!previewUrl" class="upload-placeholder">
         <div class="icon-box">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="17 8 12 3 7 8"></polyline><line x1="12" y1="3" x2="12" y2="15"></line></svg>
         </div>
         <span class="text">CLICK OR PASTE</span>
      </div>
      <input 
        ref="fileInput"
        type="file" 
        accept="image/*" 
        @change="onFileChange"
        hidden
      />
    </div>
  </div>
</template>

<style scoped>
.image-upload {
  width: 100%;
}

.upload-area {
  width: 100%;
  aspect-ratio: 16/9;
  background-color: rgba(255, 255, 255, 0.03);
  border: 1px dashed var(--border-subtle);
  border-radius: var(--radius-md);
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  background-size: contain;
  background-repeat: no-repeat;
  background-position: center;
  transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
  position: relative;
  overflow: hidden;
}

.upload-area:hover {
  border-color: var(--primary);
  background-color: rgba(255, 255, 255, 0.05);
  transform: translateY(-1px);
}

.upload-placeholder {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  color: var(--text-secondary);
  pointer-events: none; /* Let clicks pass to parent */
}

.icon-box {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: rgba(255,255,255,0.05);
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--primary);
}

.text {
  font-size: 0.75rem;
  font-weight: 600;
  letter-spacing: 0.05em;
}

.has-image {
  border-style: solid;
  border-color: var(--border-focus);
}
</style>
