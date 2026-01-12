<script setup lang="ts">
import { ref, watch } from 'vue';

const apiKey = ref('');
const emit = defineEmits(['update:apiKey']);

watch(apiKey, (newVal) => {
  emit('update:apiKey', newVal);
});
</script>

<template>
  <div class="api-key-container glass-panel">
    <label>Gemini API Key</label>
    <input 
      type="password" 
      v-model="apiKey" 
      placeholder="Enter your API Key..."
      class="api-input"
    />
  </div>
</template>

<style scoped>
.api-key-container {
  padding: 1rem;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}
.api-input {
  font-family: monospace;
}
</style>
