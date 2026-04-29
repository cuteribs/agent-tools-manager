<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useApi } from '../composables/useApi'

interface CopilotSkill {
  id: string
  name: string
  description?: string
  path: string
  content?: string
}

const { get, loading } = useApi()

const skills = ref<CopilotSkill[]>([])
const searchQuery = ref('')
const expandedId = ref<string | null>(null)
const expandedContent = ref('')
const contentLoading = ref(false)

const filteredSkills = computed(() => {
  if (!searchQuery.value) return skills.value
  const q = searchQuery.value.toLowerCase()
  return skills.value.filter(s =>
    s.name.toLowerCase().includes(q) ||
    (s.description || '').toLowerCase().includes(q)
  )
})

async function loadSkills() {
  try {
    skills.value = await get<CopilotSkill[]>('/copilot/skills')
  } catch (e) {
    console.error('Failed to load skills:', e)
  }
}

async function toggleExpand(skill: CopilotSkill) {
  if (expandedId.value === skill.id) {
    expandedId.value = null
    expandedContent.value = ''
    return
  }
  expandedId.value = skill.id
  expandedContent.value = ''
  contentLoading.value = true
  try {
    const detail = await get<CopilotSkill>(`/copilot/skills/${encodeURIComponent(skill.id)}`)
    expandedContent.value = detail.content || ''
  } catch (e) {
    expandedContent.value = '(Failed to load content)'
  } finally {
    contentLoading.value = false
  }
}

onMounted(loadSkills)
</script>

<template>
  <div>
    <!-- Header -->
    <div class="flex items-center justify-between mb-6">
      <h2 class="text-2xl font-bold text-gray-900 dark:text-white">Copilot Skills</h2>
      <div class="relative">
        <input
          v-model="searchQuery"
          type="text"
          placeholder="Search skills..."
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
      <p class="mt-2 text-gray-600 dark:text-gray-400">Loading skills...</p>
    </div>

    <!-- Empty state -->
    <div v-else-if="filteredSkills.length === 0" class="text-center py-12">
      <p class="text-gray-600 dark:text-gray-400">
        {{ searchQuery
          ? 'No skills match your search.'
          : 'No Copilot CLI skills found in ~/.copilot/skills/' }}
      </p>
    </div>

    <!-- Skill cards -->
    <div v-else class="grid gap-4">
      <div
        v-for="skill in filteredSkills"
        :key="skill.id"
        class="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-sm overflow-hidden"
      >
        <!-- Card header (clickable) -->
        <button
          class="w-full text-left p-4 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors"
          @click="toggleExpand(skill)"
        >
          <div class="flex items-start justify-between gap-4">
            <div class="flex-1 min-w-0">
              <h3 class="font-semibold text-gray-900 dark:text-white mb-1">{{ skill.name }}</h3>
              <p v-if="skill.description" class="text-sm text-gray-600 dark:text-gray-400">{{ skill.description }}</p>
            </div>
            <svg
              class="w-5 h-5 text-gray-400 shrink-0 transition-transform"
              :class="expandedId === skill.id ? 'rotate-180' : ''"
              fill="none" stroke="currentColor" viewBox="0 0 24 24"
            >
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7" />
            </svg>
          </div>
        </button>

        <!-- Expanded content -->
        <div v-if="expandedId === skill.id" class="border-t border-gray-200 dark:border-gray-700 p-4 bg-gray-50 dark:bg-gray-900">
          <div v-if="contentLoading" class="text-center py-4">
            <div class="inline-block animate-spin rounded-full h-5 w-5 border-b-2 border-primary-500"></div>
          </div>
          <pre v-else class="text-xs text-gray-800 dark:text-gray-200 whitespace-pre-wrap font-mono overflow-x-auto">{{ expandedContent }}</pre>
        </div>
      </div>
    </div>
  </div>
</template>
