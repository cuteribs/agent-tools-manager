import { createApp } from 'vue'
import { createRouter, createWebHistory } from 'vue-router'
import App from './App.vue'
import './style.css'

import PluginsView from './views/PluginsView.vue'
import SkillsView from './views/SkillsView.vue'
import AgentsView from './views/AgentsView.vue'
import PromptsView from './views/PromptsView.vue'
import McpsView from './views/McpsView.vue'
import HooksView from './views/HooksView.vue'
import CopilotPluginsView from './views/CopilotPluginsView.vue'
import CopilotAgentsView from './views/CopilotAgentsView.vue'
import CopilotSkillsView from './views/CopilotSkillsView.vue'
import CopilotSettingsView from './views/CopilotSettingsView.vue'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', redirect: '/plugins' },
    { path: '/plugins', component: PluginsView },
    { path: '/skills', component: SkillsView },
    { path: '/agents', component: AgentsView },
    { path: '/prompts', component: PromptsView },
    { path: '/mcps', component: McpsView },
    { path: '/hooks', component: HooksView },
    { path: '/copilot/plugins', component: CopilotPluginsView },
    { path: '/copilot/agents', component: CopilotAgentsView },
    { path: '/copilot/skills', component: CopilotSkillsView },
    { path: '/copilot/settings', component: CopilotSettingsView },
  ]
})

const app = createApp(App)
app.use(router)
app.mount('#app')
