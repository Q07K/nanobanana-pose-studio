<script setup lang="ts">
import { ref, watch } from 'vue';

const color = ref('#1a1a24'); // Default dark
const emit = defineEmits(['update:color']);

const presets = [
  '#000000', '#ffffff', '#ff0000', '#00ff00', '#0000ff',
  '#1a1a24', '#f43f5e', '#8b5cf6', '#0ea5e9'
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
  <div class="color-picker glass-panel">
    <h3>Background Color</h3>
    <div class="controls">
      <input type="color" v-model="color" class="color-input" />
      <input type="text" v-model="color" class="hex-input" />
    </div>
    <div class="presets">
      <div 
        v-for="preset in presets" 
        :key="preset" 
        class="preset-swatch"
        :style="{ backgroundColor: preset }"
        @click="updateColor(preset)"
      ></div>
    </div>
  </div>
</template>

<style scoped>
.color-picker {
  padding: 1rem;
}

.controls {
  display: flex;
  gap: 0.5rem;
  margin-bottom: 1rem;
}

.color-input {
  width: 40px;
  height: 40px;
  border: none;
  background: none;
  cursor: pointer;
}

.hex-input {
  flex: 1;
}

.presets {
  display: flex;
  gap: 0.5rem;
  flex-wrap: wrap;
}

.preset-swatch {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  cursor: pointer;
  border: 2px solid rgba(255,255,255,0.2);
  transition: transform 0.2s;
}

.preset-swatch:hover {
  transform: scale(1.1);
  border-color: white;
}
</style>
