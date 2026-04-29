<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useApi } from '../composables/useApi'

interface CopilotAgent {
  id: string
  name: string
  description?: string
  tools?: string[]
  path: string
  content?: string
}

const { get, loading } = useApi()

const agents = ref<CopilotAgent[]>([])
const searchQuery = ref('')
const expandedId = ref<string | null>(null)
const expandedContent = ref('')
const contentLoading = ref(false)

const filteredAgents = computed(() => {
  if (!searchQuery.value) return agents.value
  const q = searchQuery.value.toLowerCase()
  return agents.value.filter(a =>
    a.name.toLowerCase().includes(q) ||
    (a.description || '').toLowerCase().includes(q)
  )
})

async function loadAgents() {
  try {
    agents.value = await get<CopilotAgent[]>('/copilot/agents')
  } catch (e) {
    console.error('Failed to load agents:', e)
  }
}

async function toggleExpand(agent: CopilotAgent) {
  if (expandedId.value === agent.id) {
    expandedId.value = null
    expandedContent.value = ''
    return
  }
  expandedId.value = agent.id
  expandedContent.value = ''
  contentLoading.value = true
  try {
    const detail = await get<CopilotAgent>(`/copilot/agents/${encodeURIComponent(agent.id)}`)
    expandedContent.value = detail.content || ''
  } catch (e) {
    expandedContent.value = '(Failed to load content)'
  } finally {
    contentLoading.value = false
  }
}

onMounted(loadAgents)
</script>

<template>
  <div>
    <!-- Header -->
    <div class="flex items-center justify-between mb-6">
      <h2 class="text-2xl font-bold text-gray-900 dark:text-white">Copilot Agents</h2>
      <div class="relative">
        <input
          v-model="searchQuery"
          type="text"
          placeholder="Search agents..."
          class="pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
        />
        <svg class="w-5 h-5 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
        </svg>
      </div>
    </div>

    <!-- Loading -->
    <div v-if="loading" class="text-center py-12">
      <div class="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-primary-500"></div>
      <p class="mt-2 text-gray-600 dark:text-gray-400">Loading agents...</p>
    </div>

    <!-- Empty state -->
    <div v-else-if="filteredAgents.length === 0" class="text-center py-12">
      <p class="text-gray-600 dark:text-gray-400">
        {{ searchQuery
          ? 'No agents match your search.'
          : 'No Copilot CLI agents found in ~/.copilot/agents/' }}
      </p>
    </div>

    <!-- Agent cards -->
    <div v-else class="grid gap-4">
      <div
        v-for="agent in filteredAgents"
        :key="agent.id"
        class="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-sm overflow-hidden"
      >
        <!-- Card header (clickable) -->
        <button
          class="w-full text-left p-4 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors"
          @click="toggleExpand(agent)"
        >
          <div class="flex items-start justify-between gap-4">
            <div class="flex-1 min-w-0">
              <div class="flex items-center gap-2 flex-wrap mb-1">
                <h3 class="font-semibold text-gray-900 dark:text-white">{{ agent.name }}</h3>
              </div>
              <p v-if="agent.description" class="text-sm text-gray-600 dark:text-gray-400 mb-2">{{ agent.description }}</p>
              <div v-if="agent.tools?.length" class="flex flex-wrap gap-1">
                <span
                  v-for="tool in agent.tools"
                  :key="tool"
                  class="px-2 py-0.5 text-xs bg-indigo-100 text-indigo-700 dark:bg-indigo-900 dark:text-indigo-300 rounded-full"
                >{{ tool }}</span>
              </div>
            </div>
            <svg
              class="w-5 h-5 text-gray-400 shrink-0 transition-transform"
              :class="expandedId === agent.id ? 'rotate-180' : ''"
              fill="none" stroke="currentColor" viewBox="0 0 24 24"
            >
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7" />
            </svg>
          </div>
        </button>

        <!-- Expanded content -->
        <div v-if="expandedId === agent.id" class="border-t border-gray-200 dark:border-gray-700 p-4 bg-gray-50 dark:bg-gray-900">
          <div v-if="contentLoading" class="text-center py-4">
            <div class="inline-block animate-spin rounded-full h-5 w-5 border-b-2 border-primary-500"></div>
          </div>
          <pre v-else class="text-xs text-gray-800 dark:text-gray-200 whitespace-pre-wrap font-mono overflow-x-auto">{{ expandedContent }}</pre>
        </div>
      </div>
    </div>
  </div>
</template>
