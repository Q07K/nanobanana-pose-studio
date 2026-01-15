<script setup lang="ts">
import { ref, watch } from 'vue';

const color = ref('#1a1a24'); // Default dark
const emit = defineEmits(['update:color']);

const presets = [
  '#000000', '#ffffff', '#ff0000', '#00ff00', '#0000ff',
  '#1a1a24', '#f43f5e', '#8b5cf6', '#0ea5e9', '#10b981', '#f59e0b'
];

const updateColor = (newColor: string) => {
  color.value = newColor;
  emit('update:color', newColor);
};

watch(color, (newVal) => {
  emit('update:color', newVal);
});
</script>

<template>
  <div class="color-picker">
    <div class="input-row">
       <div class="color-preview" :style="{ background: color }">
          <input type="color" v-model="color" class="color-input-hidden" />
       </div>
       <input type="text" v-model="color" class="hex-input" />
    </div>

    <div class="presets-grid">
      <div 
        v-for="preset in presets" 
        :key="preset" 
        class="preset-swatch"
        :style="{ backgroundColor: preset }"
        @click="updateColor(preset)"
        :title="preset"
      ></div>
    </div>
  </div>
</template>

<style scoped>
.color-picker {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.input-row {
  display: flex;
  gap: 10px;
}

.color-preview {
  width: 40px;
  height: 40px;
  border-radius: var(--radius-md);
  border: 1px solid var(--border-subtle);
  position: relative;
  overflow: hidden;
  cursor: pointer;
  flex-shrink: 0;
}

.color-input-hidden {
  position: absolute;
  top: -10px;
  left: -10px;
  width: 200%;
  height: 200%;
  opacity: 0;
  cursor: pointer;
}

.hex-input {
  flex: 1;
  font-family: monospace;
  font-size: 0.9rem;
}

.presets-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(24px, 1fr));
  gap: 8px;
}

.preset-swatch {
  width: 100%;
  aspect-ratio: 1;
  border-radius: 50%;
  cursor: pointer;
  border: 2px solid transparent;
  transition: all 0.2s;
  box-shadow: 0 2px 4px rgba(0,0,0,0.2);
}

.preset-swatch:hover {
  transform: scale(1.15);
  border-color: white;
  z-index: 1;
}
</style>
