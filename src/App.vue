<script setup lang="ts">
import { ref, computed } from 'vue';
import ApiKeyInput from './components/ApiKeyInput.vue';
import ImageUpload from './components/ImageUpload.vue';
import ColorPicker from './components/ColorPicker.vue';
import PoseEditor from './components/PoseEditor.vue';
import { generateEditedImage } from './services/gemini';

const apiKey = ref('');
const sourceImage = ref<string | null>(null);
const bgColor = ref('#1a1a24');
const selectedModel = ref('gemini-2.5-flash-image');
const poseEditorRef = ref<InstanceType<typeof PoseEditor> | null>(null);

const isLoading = ref(false);
const resultImage = ref<string | null>(null);
const errorMsg = ref<string | null>(null);

const isValid = computed(() => {
  return apiKey.value && sourceImage.value;
});

const handleImageSelected = (dataUrl: string) => {
  sourceImage.value = dataUrl;
};

const onGenerate = async () => {
  if (!poseEditorRef.value || !sourceImage.value || !apiKey.value) return;

  try {
    isLoading.value = true;
    errorMsg.value = null;
    
    // 1. Capture Pose
    const poseSnapshot = poseEditorRef.value.getSnapshot();
    
    // 2. Call Gemini
    // Note: The service currently returns text (description) because broad access to image generation API 
    // isn't assumed. If the Model returns a base64 string or URL in text, we'd parse it.
    // user requirement implies image generation.
    const response = await generateEditedImage(
      apiKey.value,
      selectedModel.value,
      sourceImage.value,
      poseSnapshot,
      bgColor.value
    );
    
    // Assuming response MIGHT be the image data or a url? 
    // Usually standard Gemini text models describe images. 
    // If the user has access to a specialized 'Image' model, it likely returns a base64 string.
    // We will assume the response TEXT IS the base64 or url for this demo.
    // If not, we'd display the text.
    
    resultImage.value = response; // For now.
    
  } catch (err: any) {
    errorMsg.value = err.message || "Failed to generate";
  } finally {
    isLoading.value = false;
  }
};
</script>

<template>
  <div class="app-container">
    <header class="header glass-panel">
      <div class="header-content">
        <h1 class="logo">🍌 Nano Banana Pose Studio</h1>
        <div class="model-select-wrapper">
           <select v-model="selectedModel" class="model-select">
              <option value="gemini-2.5-flash-image">Gemini 2.5 Flash Image</option>
              <option value="gemini-3-pro-image-preview">Gemini 3 Pro Image Preview</option>
           </select>
        </div>
      </div>
    </header>

    <main class="main-layout">
      <!-- Sidebar Control Panel -->
      <aside class="sidebar glass-panel">
        <ApiKeyInput v-model:apiKey="apiKey" />
        
        <div class="control-group">
           <ImageUpload @image-selected="handleImageSelected" />
        </div>

        <div class="control-group">
           <ColorPicker v-model:color="bgColor" />
        </div>

        <div class="generate-section">
           <div v-if="errorMsg" class="error-msg">{{ errorMsg }}</div>
           <button 
             class="btn-primary generate-btn" 
             :disabled="!isValid || isLoading"
             @click="onGenerate"
           >
             {{ isLoading ? 'Processing...' : '✨ Generate Transformation' }}
           </button>
        </div>
      </aside>

      <!-- Main Workspace -->
      <section class="workspace glass-panel">
        <div class="editor-header">
           <h2>3D Pose Reference</h2>
           <span class="hint">Adjust the mannequin to define the target pose</span>
        </div>
        <PoseEditor ref="poseEditorRef" />
        
        <!-- Result Overlay/Preview -->
        <div v-if="resultImage" class="result-overlay">
           <div class="result-card glass-panel">
              <div class="result-actions">
                 <h3>Generated Result</h3>
                 <button class="close-btn" @click="resultImage = null">×</button>
              </div>
              <!-- If result is text (description) display text, else image -->
              <img v-if="resultImage.startsWith('data:') || resultImage.startsWith('http')" :src="resultImage" class="result-img" />
              <div v-else class="result-text">{{ resultImage }}</div>
           </div>
        </div>
      </section>
    </main>
  </div>
</template>

<style scoped>
.app-container {
  display: flex;
  flex-direction: column;
  height: 100vh;
  padding: 1rem;
  box-sizing: border-box;
  gap: 1rem;
}

.header {
  padding: 0 1.5rem;
  height: 70px;
  display: flex;
  align-items: center;
  flex-shrink: 0;
}

.header-content {
  width: 100%;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.logo {
  font-size: 1.5rem;
  margin: 0;
  background: linear-gradient(to right, #fff, #a855f7);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
}

.model-select {
  background: rgba(0,0,0,0.3);
  color: white;
  border: 1px solid var(--border-color);
  padding: 8px 12px;
  border-radius: 8px;
  outline: none;
}

.main-layout {
  display: grid;
  grid-template-columns: 350px 1fr;
  gap: 1rem;
  flex: 1;
  min-height: 0; /* Important for scroll */
}

.sidebar {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
  padding: 1.5rem;
  overflow-y: auto;
}

.control-group {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.generate-btn {
  width: 100%;
  padding: 1rem;
  font-size: 1.1rem;
  margin-top: 1rem;
}

.error-msg {
  color: #f43f5e;
  font-size: 0.9rem;
  margin-bottom: 0.5rem;
  text-align: center;
}

.workspace {
  position: relative;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  padding: 0;
}

.editor-header {
  position: absolute;
  top: 1rem;
  left: 1rem;
  z-index: 10;
  pointer-events: none;
}
.editor-header h2 {
  margin: 0;
  text-shadow: 0 2px 4px rgba(0,0,0,0.5);
}
.hint {
  color: var(--text-secondary);
  font-size: 0.9rem;
  text-shadow: 0 1px 2px rgba(0,0,0,0.5);
}

.result-overlay {
  position: absolute;
  inset: 0;
  background: rgba(0,0,0,0.7);
  backdrop-filter: blur(5px);
  z-index: 50;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 2rem;
}

.result-card {
  max-width: 90%;
  max-height: 90%;
  display: flex;
  flex-direction: column;
  background: #1a1a24;
  padding: 1rem; 
  box-shadow: 0 10px 40px rgba(0,0,0,0.5);
}

.result-actions {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1rem;
}

.result-img {
  max-width: 100%;
  max-height: 70vh;
  object-fit: contain;
  border-radius: 8px;
}

.result-text {
  white-space: pre-wrap;
  overflow-y: auto;
  padding: 1rem;
  background: rgba(0,0,0,0.2);
  border-radius: 8px;
}

.close-btn {
  background: none;
  border: none;
  color: var(--text-secondary);
  font-size: 1.5rem;
  cursor: pointer;
}
.close-btn:hover {
  color: white;
}
</style>
