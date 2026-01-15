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
    
    const poseSnapshot = poseEditorRef.value.getSnapshot();
    const cameraState = poseEditorRef.value.getCameraState();
    
    // Call Gemini Service
    const response = await generateEditedImage(
      apiKey.value,
      selectedModel.value,
      sourceImage.value,
      poseSnapshot,
      bgColor.value,
      cameraState
    );
    
    resultImage.value = response;
    
  } catch (err: any) {
    errorMsg.value = err.message || "Failed to generate";
  } finally {
    isLoading.value = false;
  }
};
</script>

<template>
  <div class="app-layout">
    <!-- Navbar / Header -->
    <header class="navbar glass-panel">
      <div class="brand">
        <img src="/favicon.svg" class="logo-img" alt="NB Logo" />
        <span class="logo-text">NanoBanana <span class="highlight">Pose Studio</span></span>
      </div>
      
      <div class="top-controls">
         <div class="model-selector">
           <!-- <label for="model-select" class="sr-only">Model</label> -->
           <select id="model-select" v-model="selectedModel" class="model-dropdown">
              <option value="gemini-2.5-flash-image">Nano Banana</option>
              <option value="gemini-3-pro-image-preview">Nano Banana Pro</option>
           </select>
         </div>
      </div>
    </header>

    <div class="main-content">
      <!-- Left Sidebar: Tools -->
      <aside class="sidebar glass-panel">
        <div class="sidebar-section">
          <h3>API KEY</h3>
          <ApiKeyInput v-model:apiKey="apiKey" />
        </div>
        
        <div class="sidebar-section">
          <h3>SOURCE IMAGE</h3>
          <ImageUpload @image-selected="handleImageSelected" />
        </div>

        <div class="sidebar-section">
          <h3>BACKGROUND</h3>
          <ColorPicker v-model:color="bgColor" />
        </div>

        <div class="sidebar-footer">
           <div v-if="errorMsg" class="error-banner">
              <span class="icon-text">!</span> {{ errorMsg }}
           </div>
           
           <button 
             class="btn-primary generate-btn" 
             :disabled="!isValid || isLoading"
             @click="onGenerate"
           >
             <span v-if="isLoading" class="spinner"></span>
             {{ isLoading ? 'PROCESSING...' : 'GENERATE TRANSFORMATION' }}
           </button>
        </div>
      </aside>

      <!-- Center: Workspace -->
      <main class="workspace glass-panel">
        <div class="viewport-header">
           <div class="tab active">3D VIEWPORT</div>
           <div class="status-indicator"></div>
        </div>
        
        <div class="viewport-content">
          <PoseEditor ref="poseEditorRef" />
        </div>

        <!-- Result Overlay -->
        <transition name="fade">
          <div v-if="resultImage" class="result-modal">
             <div class="modal-content glass-panel">
                <div class="modal-header">
                   <h3>GENERATED RESULT</h3>
                   <button class="close-btn" @click="resultImage = null">
                      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <line x1="18" y1="6" x2="6" y2="18"></line>
                        <line x1="6" y1="6" x2="18" y2="18"></line>
                      </svg>
                   </button>
                </div>
                <div class="modal-body">
                  <img v-if="resultImage.startsWith('data:') || resultImage.startsWith('http')" :src="resultImage" class="result-img" />
                  <div v-else class="result-text">{{ resultImage }}</div>
                </div>
                <div class="modal-footer">
                  <button class="btn-secondary" @click="resultImage = null">CLOSE</button>
                  <button class="btn-primary">DOWNLOAD</button>
                </div>
             </div>
          </div>
        </transition>
      </main>
    </div>
  </div>
</template>

<style scoped>
.app-layout {
  display: flex;
  flex-direction: column;
  height: 100vh;
  padding: 12px;
  gap: 12px;
  box-sizing: border-box;
}

/* Navbar */
.navbar {
  height: 60px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 24px;
  flex-shrink: 0;
}

.brand {
  display: flex;
  align-items: center;
  gap: 12px;
  font-size: 1.1rem;
  font-weight: 700;
  letter-spacing: 0.05em;
  text-transform: uppercase;
}

.logo-img {
  width: 32px;
  height: 32px;
  filter: drop-shadow(0 0 8px var(--primary-glow));
}

.logo-text {
  color: var(--text-primary);
}

.highlight {
  color: var(--text-muted);
  font-weight: 400;
}

.model-dropdown {
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid var(--border-subtle);
  color: var(--text-secondary);
  font-size: 0.8rem;
  padding: 8px 16px;
  border-radius: 4px;
  min-width: 200px;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

/* Main Content Grid */
.main-content {
  display: grid;
  grid-template-columns: 320px 1fr;
  gap: 12px;
  flex: 1;
  min-height: 0;
}

/* Sidebar */
.sidebar {
  display: flex;
  flex-direction: column;
  padding: 20px;
  gap: 24px;
  overflow-y: auto;
}

.sidebar-section h3 {
  font-size: 0.75rem;
  text-transform: uppercase;
  letter-spacing: 0.1em;
  color: var(--text-secondary);
  margin-bottom: 12px;
  font-weight: 700;
}

.sidebar-footer {
  margin-top: auto;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.generate-btn {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  height: 48px;
  font-size: 0.85rem;
  letter-spacing: 0.05em;
  text-transform: uppercase;
}

.error-banner {
  background: rgba(239, 68, 68, 0.1);
  border: 1px solid rgba(239, 68, 68, 0.2);
  color: #fca5a5;
  padding: 10px;
  border-radius: var(--radius-sm);
  font-size: 0.8rem;
  display: flex;
  align-items: center;
  gap: 8px;
}

.icon-text {
  font-weight: bold;
}

/* Workspace */
.workspace {
  display: flex;
  flex-direction: column;
  position: relative;
  overflow: hidden;
  padding: 0;
}

.viewport-header {
  height: 40px;
  border-bottom: 1px solid var(--border-subtle);
  display: flex;
  align-items: center;
  padding: 0 16px;
  justify-content: space-between;
  background: rgba(0,0,0,0.2);
}

.tab {
  font-size: 0.75rem;
  font-weight: 700;
  letter-spacing: 0.05em;
  color: var(--text-primary);
  padding: 4px 0;
  text-transform: uppercase;
}

.viewport-content {
  flex: 1;
  position: relative;
  overflow: hidden;
}

/* Result Modal */
.result-modal {
  position: absolute;
  inset: 0;
  z-index: 100;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(0,0,0,0.9);
  backdrop-filter: blur(10px);
}

.modal-content {
  width: 90%;
  height: 90%;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  box-shadow: 0 20px 50px rgba(0,0,0,0.5);
  border: 1px solid var(--border-focus);
}

.modal-header {
  height: 50px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 20px;
  border-bottom: 1px solid var(--border-subtle);
  background: rgba(255,255,255,0.03);
}

.modal-header h3 {
  font-size: 0.85rem;
  color: var(--text-primary);
  letter-spacing: 0.1em;
}

.close-btn {
  background: none;
  border: none;
  color: var(--text-secondary);
  cursor: pointer;
  padding: 4px;
}
.close-btn:hover { color: white; }

.modal-body {
  flex: 1;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #000;
  padding: 20px;
}

.result-img {
  max-width: 100%;
  max-height: 100%;
  object-fit: contain;
  border-radius: 4px;
  box-shadow: 0 0 20px rgba(0,0,0,0.5);
}

.modal-footer {
  height: 60px;
  padding: 0 20px;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 12px;
  border-top: 1px solid var(--border-subtle);
  background: rgba(255,255,255,0.03);
}

.btn-secondary {
  background: transparent;
  color: var(--text-secondary);
  border: 1px solid var(--border-subtle);
  padding: 8px 16px;
  border-radius: var(--radius-sm);
  cursor: pointer;
  font-size: 0.8rem;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}
.btn-secondary:hover {
  border-color: var(--text-primary);
  color: var(--text-primary);
}

/* Spinner */
.spinner {
  width: 14px;
  height: 14px;
  border: 2px solid rgba(255,255,255,0.3);
  border-top-color: white;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

/* Transition */
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
