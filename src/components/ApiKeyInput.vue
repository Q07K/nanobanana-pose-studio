<script setup lang="ts">
import { ref, watch } from 'vue';

const apiKey = ref('');
const emit = defineEmits(['update:apiKey']);

watch(apiKey, (newVal) => {
  emit('update:apiKey', newVal);
});
</script>

<template>
  <div class="api-key-container">
    <input 
      type="password" 
      v-model="apiKey" 
      placeholder="Enter Gemini API Key..."
      class="api-input"
    />
  </div>
</template>

<style scoped>
.api-key-container {
  width: 100%;
}

.api-input {
  font-family: monospace;
  background: rgba(0,0,0,0.3);
  border: 1px solid var(--border-subtle);
  font-size: 0.8rem;
  width: 100%;
  padding: 10px;
  border-radius: var(--radius-md);
  color: var(--text-primary);
  transition: all 0.2s;
}

.api-input:focus {
  border-color: var(--primary);
  background: rgba(0,0,0,0.5);
  box-shadow: 0 0 0 2px rgba(99, 102, 241, 0.1);
}
</style>
