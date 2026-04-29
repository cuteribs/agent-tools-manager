<script setup lang="ts">
import { useRoute } from 'vue-router'

const route = useRoute()

const claudeTabs = [
  { name: 'Plugins', path: '/plugins' },
  { name: 'Skills', path: '/skills' },
  { name: 'Agents', path: '/agents' },
  { name: 'Prompts', path: '/prompts' },
  { name: 'MCPs', path: '/mcps' },
  { name: 'Hooks', path: '/hooks' },
]

const copilotTabs = [
  { name: 'Plugins', path: '/copilot/plugins' },
  { name: 'Agents', path: '/copilot/agents' },
  { name: 'Skills', path: '/copilot/skills' },
  { name: 'Settings', path: '/copilot/settings' },
]
</script>

<template>
  <nav class="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
    <div class="container mx-auto px-4">
      <div class="flex items-center gap-1 overflow-x-auto">
        <!-- Claude Code group -->
        <span class="text-xs text-gray-400 dark:text-gray-500 px-2 shrink-0 whitespace-nowrap">Claude Code</span>
        <router-link
          v-for="tab in claudeTabs"
          :key="tab.path"
          :to="tab.path"
          class="px-4 py-3 text-sm font-medium transition-colors border-b-2 -mb-px shrink-0 whitespace-nowrap"
          :class="route.path === tab.path
            ? 'border-primary-500 text-primary-600 dark:text-primary-400'
            : 'border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300 hover:border-gray-300'"
        >
          {{ tab.name }}
        </router-link>

        <!-- Divider -->
        <div class="w-px h-4 bg-gray-300 dark:bg-gray-600 mx-1 shrink-0"></div>

        <!-- Copilot CLI group -->
        <span class="text-xs text-gray-400 dark:text-gray-500 px-2 shrink-0 whitespace-nowrap">Copilot CLI</span>
        <router-link
          v-for="tab in copilotTabs"
          :key="tab.path"
          :to="tab.path"
          class="px-4 py-3 text-sm font-medium transition-colors border-b-2 -mb-px shrink-0 whitespace-nowrap"
          :class="route.path === tab.path
            ? 'border-primary-500 text-primary-600 dark:text-primary-400'
            : 'border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300 hover:border-gray-300'"
        >
          {{ tab.name }}
        </router-link>
      </div>
    </div>
  </nav>
</template>
