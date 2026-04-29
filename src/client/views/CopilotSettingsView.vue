<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useApi } from '../composables/useApi'

interface CopilotSettings {
  model?: string
  effortLevel?: string
  [key: string]: unknown
}

const { get, post, loading } = useApi()

const model = ref('')
const effortLevel = ref('')
const toast = ref('')
const toastType = ref<'success' | 'error'>('success')
const saveLoading = ref(false)

function showToast(message: string, type: 'success' | 'error' = 'success') {
  toast.value = message
  toastType.value = type
  setTimeout(() => { toast.value = '' }, 3500)
}

async function loadSettings() {
  try {
    const settings = await get<CopilotSettings>('/copilot/settings')
    model.value = settings.model || ''
    effortLevel.value = settings.effortLevel || ''
  } catch (e) {
    console.error('Failed to load settings:', e)
  }
}

async function saveSettings() {
  saveLoading.value = true
  try {
    const settings: CopilotSettings = {}
    if (model.value.trim()) settings.model = model.value.trim()
    if (effortLevel.value) settings.effortLevel = effortLevel.value
    await post<{ success: boolean }>('/copilot/settings', settings)
    showToast('Settings saved.')
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Failed to save settings'
    showToast(msg, 'error')
  } finally {
    saveLoading.value = false
  }
}

onMounted(loadSettings)
</script>

<template>
  <div class="max-w-xl">
    <!-- Toast -->
    <transition name="fade">
      <div
        v-if="toast"
        class="fixed top-4 right-4 z-50 px-4 py-3 rounded-lg shadow-lg text-sm font-medium"
        :class="toastType === 'success' ? 'bg-green-500 text-white' : 'bg-red-500 text-white'"
      >
        {{ toast }}
      </div>
    </transition>

    <h2 class="text-2xl font-bold text-gray-900 dark:text-white mb-6">Copilot Settings</h2>

    <!-- Info panel -->
    <div class="mb-6 p-4 bg-blue-50 dark:bg-blue-900/30 border border-blue-200 dark:border-blue-700 rounded-lg text-sm text-blue-800 dark:text-blue-200">
      <p class="font-medium mb-1">About these settings</p>
      <ul class="list-disc list-inside space-y-1 text-blue-700 dark:text-blue-300">
        <li><strong>Model</strong> – The AI model used by Copilot CLI (e.g. <code>gpt-5.3-codex</code>, <code>claude-sonnet-4.6</code>).</li>
        <li><strong>Effort Level</strong> – Controls how much compute Copilot uses per request (<code>low</code>, <code>medium</code>, or <code>high</code>).</li>
      </ul>
      <p class="mt-2 text-xs text-blue-600 dark:text-blue-400">Stored in <code>~/.copilot/settings.json</code></p>
    </div>

    <div v-if="loading" class="text-center py-12">
      <div class="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-primary-500"></div>
      <p class="mt-2 text-gray-600 dark:text-gray-400">Loading settings...</p>
    </div>

    <form v-else @submit.prevent="saveSettings" class="space-y-5">
      <!-- Model -->
      <div>
        <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Model</label>
        <input
          v-model="model"
          type="text"
          placeholder="e.g. gpt-5.3-codex, claude-sonnet-4.6"
          class="w-full border border-gray-300 dark:border-gray-600 rounded-md px-3 py-2 bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-400 focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
        />
      </div>

      <!-- Effort Level -->
      <div>
        <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Effort Level</label>
        <select
          v-model="effortLevel"
          class="w-full border border-gray-300 dark:border-gray-600 rounded-md px-3 py-2 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
        >
          <option value="">Not set</option>
          <option value="low">low</option>
          <option value="medium">medium</option>
          <option value="high">high</option>
        </select>
      </div>

      <button
        type="submit"
        :disabled="saveLoading"
        class="px-6 py-2 bg-primary-500 hover:bg-primary-600 disabled:opacity-50 text-white rounded-md transition-colors font-medium"
      >
        {{ saveLoading ? 'Saving…' : 'Save Settings' }}
      </button>
    </form>
  </div>
</template>

<style scoped>
.fade-enter-active, .fade-leave-active { transition: opacity 0.3s; }
.fade-enter-from, .fade-leave-to { opacity: 0; }
</style>
