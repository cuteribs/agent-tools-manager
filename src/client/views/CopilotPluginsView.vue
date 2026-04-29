<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useApi } from '../composables/useApi'

interface CopilotPlugin {
  id: string
  name: string
  description?: string
  version?: string
  author?: string
  license?: string
  keywords?: string[]
  source: 'marketplace' | 'direct'
  marketplace?: string
  path: string
  agentCount: number
  skillCount: number
}

const { get, post, del, loading } = useApi()

const plugins = ref<CopilotPlugin[]>([])
const searchQuery = ref('')
const showInstallForm = ref(false)
const installSpec = ref('')
const installError = ref('')
const installLoading = ref(false)
const toast = ref('')
const toastType = ref<'success' | 'error'>('success')
const cliMissing = ref(false)
const showConfirm = ref(false)
const pluginToDelete = ref<CopilotPlugin | null>(null)

const filteredPlugins = computed(() => {
  if (!searchQuery.value) return plugins.value
  const q = searchQuery.value.toLowerCase()
  return plugins.value.filter(p =>
    p.name.toLowerCase().includes(q) ||
    (p.description || '').toLowerCase().includes(q)
  )
})

async function loadPlugins() {
  try {
    plugins.value = await get<CopilotPlugin[]>('/copilot/plugins')
  } catch (e) {
    console.error('Failed to load plugins:', e)
  }
}

function showToast(message: string, type: 'success' | 'error' = 'success') {
  toast.value = message
  toastType.value = type
  setTimeout(() => { toast.value = '' }, 3500)
}

async function submitInstall() {
  installError.value = ''
  if (!installSpec.value.trim()) {
    installError.value = 'Please enter a plugin spec.'
    return
  }
  installLoading.value = true
  try {
    await post('/copilot/plugins/install', { spec: installSpec.value.trim() })
    installSpec.value = ''
    showInstallForm.value = false
    await loadPlugins()
    showToast('Plugin installed successfully.')
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Failed to install plugin'
    if (msg.includes('not found on PATH')) {
      cliMissing.value = true
    }
    installError.value = msg
  } finally {
    installLoading.value = false
  }
}

async function updatePlugin(plugin: CopilotPlugin) {
  try {
    await post(`/copilot/plugins/${plugin.source === 'direct' ? '_direct' : plugin.marketplace}/${plugin.name}/update`)
    await loadPlugins()
    showToast(`${plugin.name} updated.`)
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Failed to update plugin'
    if (msg.includes('not found on PATH')) cliMissing.value = true
    showToast(msg, 'error')
  }
}

function confirmUninstall(plugin: CopilotPlugin) {
  pluginToDelete.value = plugin
  showConfirm.value = true
}

async function uninstallPlugin() {
  if (!pluginToDelete.value) return
  const plugin = pluginToDelete.value
  try {
    await del(`/copilot/plugins/${plugin.source === 'direct' ? '_direct' : plugin.marketplace}/${plugin.name}`)
    showConfirm.value = false
    pluginToDelete.value = null
    await loadPlugins()
    showToast(`${plugin.name} uninstalled.`)
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Failed to uninstall plugin'
    if (msg.includes('not found on PATH')) cliMissing.value = true
    showToast(msg, 'error')
    showConfirm.value = false
  }
}

onMounted(loadPlugins)
</script>

<template>
  <div>
    <!-- Toast -->
    <transition name="fade">
      <div
        v-if="toast"
        class="fixed top-4 right-4 z-50 px-4 py-3 rounded-lg shadow-lg text-sm font-medium"
        :class="toastType === 'success'
          ? 'bg-green-500 text-white'
          : 'bg-red-500 text-white'"
      >
        {{ toast }}
      </div>
    </transition>

    <!-- CLI warning -->
    <div v-if="cliMissing" class="mb-4 p-3 bg-yellow-50 dark:bg-yellow-900/30 border border-yellow-300 dark:border-yellow-700 rounded-lg text-sm text-yellow-800 dark:text-yellow-200">
      ⚠️ <strong>copilot CLI not found on PATH</strong> – install/uninstall/update features unavailable.
    </div>

    <!-- Header -->
    <div class="flex items-center justify-between mb-6">
      <div class="flex items-center gap-4">
        <h2 class="text-2xl font-bold text-gray-900 dark:text-white">Copilot Plugins</h2>
        <button
          @click="showInstallForm = !showInstallForm"
          class="flex items-center gap-2 px-4 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-md transition-colors"
        >
          <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
          </svg>
          Install Plugin
        </button>
      </div>
      <div class="relative">
        <input
          v-model="searchQuery"
          type="text"
          placeholder="Search plugins..."
          class="pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
        />
        <svg class="w-5 h-5 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
        </svg>
      </div>
    </div>

    <!-- Install form -->
    <div v-if="showInstallForm" class="mb-6 p-4 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-sm">
      <h3 class="text-lg font-semibold text-gray-900 dark:text-white mb-3">Install Plugin</h3>
      <div class="flex gap-3">
        <input
          v-model="installSpec"
          type="text"
          placeholder="e.g. owner/repo, marketplace@name, ./my-plugin"
          class="flex-1 border border-gray-300 dark:border-gray-600 rounded-md px-3 py-2 bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-400 focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
          @keyup.enter="submitInstall"
        />
        <button
          @click="submitInstall"
          :disabled="installLoading"
          class="px-4 py-2 bg-primary-500 hover:bg-primary-600 disabled:opacity-50 text-white rounded-md transition-colors"
        >
          {{ installLoading ? 'Installing…' : 'Install' }}
        </button>
        <button
          @click="showInstallForm = false; installError = ''"
          class="px-4 py-2 bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 rounded-md transition-colors"
        >
          Cancel
        </button>
      </div>
      <p v-if="installError" class="mt-2 text-sm text-red-600 dark:text-red-400">{{ installError }}</p>
    </div>

    <!-- Loading -->
    <div v-if="loading" class="text-center py-12">
      <div class="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-primary-500"></div>
      <p class="mt-2 text-gray-600 dark:text-gray-400">Loading plugins...</p>
    </div>

    <!-- Empty state -->
    <div v-else-if="filteredPlugins.length === 0" class="text-center py-12">
      <p class="text-gray-600 dark:text-gray-400">
        {{ searchQuery
          ? 'No plugins match your search.'
          : 'No Copilot CLI plugins installed. Install one using `copilot plugin install <spec>`.' }}
      </p>
    </div>

    <!-- Plugin cards -->
    <div v-else class="grid gap-4">
      <div
        v-for="plugin in filteredPlugins"
        :key="plugin.id"
        class="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-4 shadow-sm"
      >
        <div class="flex items-start justify-between gap-4">
          <div class="flex-1 min-w-0">
            <div class="flex items-center gap-2 flex-wrap mb-1">
              <h3 class="font-semibold text-gray-900 dark:text-white">{{ plugin.name }}</h3>
              <span v-if="plugin.version" class="text-xs text-gray-500 dark:text-gray-400">v{{ plugin.version }}</span>
              <!-- Source badge -->
              <span
                v-if="plugin.source === 'marketplace'"
                class="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200"
              >
                {{ plugin.marketplace }}
              </span>
              <span
                v-else
                class="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300"
              >
                direct
              </span>
              <!-- Agent/skill count badges -->
              <span v-if="plugin.agentCount > 0" class="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200">
                {{ plugin.agentCount }} agent{{ plugin.agentCount !== 1 ? 's' : '' }}
              </span>
              <span v-if="plugin.skillCount > 0" class="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">
                {{ plugin.skillCount }} skill{{ plugin.skillCount !== 1 ? 's' : '' }}
              </span>
            </div>
            <p v-if="plugin.description" class="text-sm text-gray-600 dark:text-gray-400 mb-1">{{ plugin.description }}</p>
            <p v-if="plugin.author" class="text-xs text-gray-500 dark:text-gray-500">by {{ plugin.author }}</p>
            <div v-if="plugin.keywords?.length" class="flex flex-wrap gap-1 mt-2">
              <span
                v-for="kw in plugin.keywords"
                :key="kw"
                class="px-1.5 py-0.5 text-xs bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400 rounded"
              >{{ kw }}</span>
            </div>
          </div>
          <div class="flex items-center gap-2 shrink-0">
            <button
              @click="updatePlugin(plugin)"
              class="px-3 py-1.5 text-sm bg-blue-100 hover:bg-blue-200 text-blue-700 dark:bg-blue-900 dark:hover:bg-blue-800 dark:text-blue-200 rounded-md transition-colors"
            >
              Update
            </button>
            <button
              @click="confirmUninstall(plugin)"
              class="px-3 py-1.5 text-sm bg-red-100 hover:bg-red-200 text-red-700 dark:bg-red-900 dark:hover:bg-red-800 dark:text-red-200 rounded-md transition-colors"
            >
              Uninstall
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Confirm uninstall dialog -->
    <div v-if="showConfirm" class="fixed inset-0 z-50 flex items-center justify-center">
      <div class="absolute inset-0 bg-black/40" @click="showConfirm = false"></div>
      <div class="relative bg-white dark:bg-gray-800 rounded-lg shadow-xl p-6 max-w-sm w-full mx-4">
        <h3 class="text-lg font-semibold text-gray-900 dark:text-white mb-2">Uninstall Plugin</h3>
        <p class="text-gray-600 dark:text-gray-400 mb-4">
          Are you sure you want to uninstall <strong>{{ pluginToDelete?.name }}</strong>? This action cannot be undone.
        </p>
        <div class="flex gap-3 justify-end">
          <button
            @click="showConfirm = false"
            class="px-4 py-2 bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 rounded-md transition-colors"
          >
            Cancel
          </button>
          <button
            @click="uninstallPlugin"
            class="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-md transition-colors"
          >
            Uninstall
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.fade-enter-active, .fade-leave-active { transition: opacity 0.3s; }
.fade-enter-from, .fade-leave-to { opacity: 0; }
</style>
