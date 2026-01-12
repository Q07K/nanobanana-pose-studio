<script setup lang="ts">
import { ref } from 'vue';

const emit = defineEmits(['image-selected']);
const previewUrl = ref<string | null>(null);
const fileInput = ref<HTMLInputElement | null>(null);

const onFileChange = (event: Event) => {
  const input = event.target as HTMLInputElement;
  if (!input.files?.length) return;

  const file = input.files[0]!;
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
</script>

<template>
  <div class="image-upload glass-panel">
    <h3>Original Image</h3>
    <div 
      class="upload-area" 
      :style="{ backgroundImage: previewUrl ? `url(${previewUrl})` : 'none' }"
      @click="triggerUpload"
    >
      <span v-if="!previewUrl" class="placeholder-text">Click to Upload Image</span>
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
  padding: 1rem;
  display: flex;
  flex-direction: column;
  gap: 1rem;
  height: 100%;
}

.upload-area {
  flex: 1;
  background-color: rgba(255, 255, 255, 0.05);
  border: 2px dashed rgba(255, 255, 255, 0.2);
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  background-size: cover;
  background-position: center;
  transition: all 0.2s;
  min-height: 200px;
}

.upload-area:hover {
  border-color: var(--accent-primary);
  background-color: rgba(255, 255, 255, 0.08);
}

.placeholder-text {
  color: var(--text-secondary);
  font-weight: 500;
}
</style>
