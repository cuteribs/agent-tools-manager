<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useApi } from '../composables/useApi'

type HookEvent = 'PreToolUse' | 'PostToolUse' | 'Stop' | 'SubagentStop' | 'PreCompact'

const HOOK_EVENTS: HookEvent[] = ['PreToolUse', 'PostToolUse', 'Stop', 'SubagentStop', 'PreCompact']

interface Hook {
  id: string
  event: HookEvent
  matcher: string
  command: string
  type: 'command'
  enabled: boolean
}

const { get, post, del, loading } = useApi()

const hooks = ref<Hook[]>([])
const searchQuery = ref('')
const showAddForm = ref(false)
const hookToDelete = ref<string | null>(null)
const showConfirm = ref(false)

const newEvent = ref<HookEvent>('PreToolUse')
const newMatcher = ref('')
const newCommand = ref('')
const addError = ref('')

const filteredHooks = computed(() => {
  if (!searchQuery.value) return hooks.value
  const q = searchQuery.value.toLowerCase()
  return hooks.value.filter(h =>
    h.event.toLowerCase().includes(q) ||
    h.matcher.toLowerCase().includes(q) ||
    h.command.toLowerCase().includes(q)
  )
})

const eventBadgeClass: Record<HookEvent, string> = {
  PreToolUse: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200',
  PostToolUse: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
  Stop: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200',
  SubagentStop: 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200',
  PreCompact: 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200',
}

async function loadHooks() {
  try {
    hooks.value = await get<Hook[]>('/hooks')
  } catch (e) {
    console.error('Failed to load hooks:', e)
  }
}

async function toggleHook(hook: Hook) {
  try {
    const action = hook.enabled ? 'disable' : 'enable'
    await post(`/hooks/${encodeURIComponent(hook.id)}/${action}`)
    await loadHooks()
  } catch (e) {
    console.error('Failed to toggle hook:', e)
  }
}

async function submitAddHook() {
  addError.value = ''
  if (!newCommand.value.trim()) {
    addError.value = 'Command is required.'
    return
  }
  try {
    await post('/hooks/add', {
      event: newEvent.value,
      matcher: newMatcher.value.trim(),
      command: newCommand.value.trim(),
    })
    newEvent.value = 'PreToolUse'
    newMatcher.value = ''
    newCommand.value = ''
    showAddForm.value = false
    await loadHooks()
  } catch (e) {
    addError.value = 'Failed to add hook.'
    console.error(e)
  }
}

function confirmRemove(id: string) {
  hookToDelete.value = id
  showConfirm.value = true
}

async function removeHook() {
  if (!hookToDelete.value) return
  try {
    await del(`/hooks/${encodeURIComponent(hookToDelete.value)}`)
    showConfirm.value = false
    hookToDelete.value = null
    await loadHooks()
  } catch (e) {
    console.error('Failed to remove hook:', e)
  }
}

onMounted(loadHooks)
</script>

<template>
  <div>
    <!-- Header -->
    <div class="flex items-center justify-between mb-6">
      <div class="flex items-center gap-4">
        <h2 class="text-2xl font-bold text-gray-900 dark:text-white">Hooks</h2>
        <button
          @click="showAddForm = !showAddForm"
          class="flex items-center gap-2 px-4 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-md transition-colors"
        >
          <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
          </svg>
          Add Hook
        </button>
      </div>
      <div class="relative">
        <input
          v-model="searchQuery"
          type="text"
          placeholder="Search hooks..."
          class="pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
        />
        <svg class="w-5 h-5 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
        </svg>
      </div>
    </div>

    <!-- Inline Add Form -->
    <div v-if="showAddForm" class="mb-6 p-4 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-sm">
      <h3 class="text-lg font-semibold text-gray-900 dark:text-white mb-4">New Hook</h3>
      <div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div>
          <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Event</label>
          <select
            v-model="newEvent"
            class="w-full border border-gray-300 dark:border-gray-600 rounded-md px-3 py-2 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
          >
            <option v-for="ev in HOOK_EVENTS" :key="ev" :value="ev">{{ ev }}</option>
          </select>
        </div>
        <div>
          <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Matcher <span class="text-gray-400">(optional)</span></label>
          <input
            v-model="newMatcher"
            type="text"
            placeholder="e.g. Bash"
            class="w-full border border-gray-300 dark:border-gray-600 rounded-md px-3 py-2 bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-400 focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
          />
        </div>
        <div>
          <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Command</label>
          <input
            v-model="newCommand"
            type="text"
            placeholder="e.g. echo hello"
            class="w-full border border-gray-300 dark:border-gray-600 rounded-md px-3 py-2 bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-400 focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
          />
        </div>
      </div>
      <p v-if="addError" class="mt-2 text-sm text-red-600 dark:text-red-400">{{ addError }}</p>
      <div class="flex gap-2 mt-4">
        <button
          @click="submitAddHook"
          class="px-4 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-md transition-colors"
        >
          Add
        </button>
        <button
          @click="showAddForm = false; addError = ''"
          class="px-4 py-2 bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 rounded-md transition-colors"
        >
          Cancel
        </button>
      </div>
    </div>

    <!-- Loading -->
    <div v-if="loading" class="text-center py-12">
      <div class="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-primary-500"></div>
      <p class="mt-2 text-gray-600 dark:text-gray-400">Loading hooks...</p>
    </div>

    <!-- Empty state -->
    <div v-else-if="filteredHooks.length === 0" class="text-center py-12">
      <p class="text-gray-600 dark:text-gray-400">
        {{ searchQuery ? 'No hooks match your search.' : 'No hooks configured.' }}
      </p>
    </div>

    <!-- Hook cards -->
    <div v-else class="grid gap-4">
      <div
        v-for="hook in filteredHooks"
        :key="hook.id"
        class="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-4 shadow-sm flex items-start justify-between gap-4"
        :class="{ 'opacity-60': !hook.enabled }"
      >
        <div class="flex-1 min-w-0">
          <div class="flex items-center gap-2 flex-wrap mb-2">
            <span
              class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium"
              :class="eventBadgeClass[hook.event]"
            >
              {{ hook.event }}
            </span>
            <span class="text-sm text-gray-500 dark:text-gray-400">
              {{ hook.matcher || 'any tool' }}
            </span>
            <span
              v-if="!hook.enabled"
              class="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-500 dark:bg-gray-700 dark:text-gray-400"
            >
              disabled
            </span>
          </div>
          <code class="block text-sm font-mono text-gray-800 dark:text-gray-200 bg-gray-50 dark:bg-gray-900 rounded px-2 py-1 truncate">
            {{ hook.command }}
          </code>
        </div>
        <div class="flex items-center gap-2 shrink-0">
          <button
            @click="toggleHook(hook)"
            class="px-3 py-1.5 text-sm rounded-md transition-colors"
            :class="hook.enabled
              ? 'bg-yellow-100 hover:bg-yellow-200 text-yellow-800 dark:bg-yellow-900 dark:hover:bg-yellow-800 dark:text-yellow-200'
              : 'bg-green-100 hover:bg-green-200 text-green-800 dark:bg-green-900 dark:hover:bg-green-800 dark:text-green-200'"
          >
            {{ hook.enabled ? 'Disable' : 'Enable' }}
          </button>
          <button
            @click="confirmRemove(hook.id)"
            class="px-3 py-1.5 text-sm bg-red-100 hover:bg-red-200 text-red-700 dark:bg-red-900 dark:hover:bg-red-800 dark:text-red-200 rounded-md transition-colors"
          >
            Remove
          </button>
        </div>
      </div>
    </div>

    <!-- Confirm dialog -->
    <div v-if="showConfirm" class="fixed inset-0 z-50 flex items-center justify-center">
      <div class="absolute inset-0 bg-black/40" @click="showConfirm = false"></div>
      <div class="relative bg-white dark:bg-gray-800 rounded-lg shadow-xl p-6 max-w-sm w-full mx-4">
        <h3 class="text-lg font-semibold text-gray-900 dark:text-white mb-2">Remove Hook</h3>
        <p class="text-gray-600 dark:text-gray-400 mb-4">Are you sure you want to remove this hook? This action cannot be undone.</p>
        <div class="flex gap-3 justify-end">
          <button
            @click="showConfirm = false"
            class="px-4 py-2 bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 rounded-md transition-colors"
          >
            Cancel
          </button>
          <button
            @click="removeHook"
            class="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-md transition-colors"
          >
            Remove
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
