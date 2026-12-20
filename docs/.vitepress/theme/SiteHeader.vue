<script setup>
import { computed, defineAsyncComponent, onMounted, onUnmounted, ref, watch, nextTick } from 'vue'
import { useData } from 'vitepress'
import { Search, Menu, X, Sun, Moon, Languages, ChevronDown, Monitor, Check } from '@lucide/vue'
import { contentInfo, repository, sections } from './paths'
import githubIcon from '../generated/github.json'

const SearchBox = defineAsyncComponent(() => import('./SearchBox.vue'))
const { zh, locale, text, slug, category, root, label } = contentInfo()
const { isDark } = useData()
const open = ref('')
const search = ref(false)
const appearance = ref('auto')
const wrapper = ref()
const searchButton = ref()
const navigation = [
  ['guide', 'Guide', '指南', 'start/preflight'],
  ['practice', 'Use cases', '最佳实践', 'practice/single-wan'],
  ['evaluation', 'Results', '评估', 'results'],
  ['reference', 'Reference', '配置', 'configuration'],
  ['development', 'Develop', '开发', 'development/architecture'],
  ['download', 'Download', '下载', 'download']
]
const themes = [
  ['auto', 'System', '系统', Monitor], ['light', 'Light', '浅色', Sun], ['dark', 'Dark', '深色', Moon]
]
const alt = computed(() => '/' + (zh.value ? 'en' : 'zh') + '/' + (slug.value === 'index' ? '' : slug.value))
const setOpen = key => { open.value = open.value === key ? '' : key }
function selectTheme(mode) {
  appearance.value = mode
  isDark.value = mode === 'auto' ? matchMedia('(prefers-color-scheme: dark)').matches : mode === 'dark'
  try { localStorage.setItem('vitepress-theme-appearance', mode) } catch {}
  open.value = ''
}
function changeLanguage(event) {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
  event.preventDefault()
  const next = zh.value ? 'en' : 'zh'
  const heads = [...document.querySelectorAll('article h2, .home section[id]')]
  const index = heads.findLastIndex(node => node.getBoundingClientRect().top <= 110)
  const current = heads[index]
  const after = heads[index+1]
  const top = (n) => n ? n.getBoundingClientRect().top : document.documentElement.scrollHeight - scrollY
  const progress = current ? (110 - top(current)) / Math.max(1, top(after) - top(current)) : 0
  try {
    localStorage.setItem('ecmpilot-lang', next)
    sessionStorage.setItem('ecmpilot-scroll', JSON.stringify({ slug: slug.value, next, index, progress }))
  } catch {}
  location.assign(alt.value)
}
function keys(event) {
  if (event.isComposing || event.defaultPrevented) return
  if (event.key === 'Escape') open.value = ''
  if (event.target.matches('input,textarea,select,[contenteditable]')) return
  if (((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') || event.key === '/') {
    event.preventDefault()
    open.value = ''
    search.value = true
  }
}
function collapse(event) {
  if (!wrapper.value?.contains(event.target) || event.target.closest('a')) open.value = ''
}
function onClose() {
  search.value = false
  nextTick(() => searchButton.value?.focus({ preventScroll: true }))
}
watch(slug, () => { open.value = ''; search.value = false })
onMounted(() => {
  document.addEventListener('keydown', keys)
  document.addEventListener('click', collapse)
  try {
    appearance.value = localStorage.getItem('vitepress-theme-appearance') || 'auto'
    const saved = JSON.parse(sessionStorage.getItem('ecmpilot-scroll') || 'null')
    sessionStorage.removeItem('ecmpilot-scroll')
    if (saved?.next === locale.value && saved.slug === slug.value && saved.index >= 0) {
      requestAnimationFrame(() => {
        const outline = document.querySelectorAll('article h2, .home section[id]')
        const node = outline[saved.index]
        if (!node) return
        const start = node.getBoundingClientRect().top + scrollY
        const end = outline[saved.index+1]?.getBoundingClientRect().top + scrollY || document.documentElement.scrollHeight
        scrollTo(0, start - 110 + saved.progress * (end - start))
      })
    }
  } catch {}
})
onUnmounted(() => {
  document.removeEventListener('keydown', keys)
  document.removeEventListener('click', collapse)
})
</script>

<template>
  <a href="#main" class="skip">{{ text('Skip to content','跳至正文') }}</a>
  <header ref="wrapper" class="mast">
    <div class="topbar">
      <a class="brand" :href="root"><img class="day" src="/logo-light.svg" width="37" height="37" alt=""><img class="night" src="/logo-dark.svg" width="37" height="37" alt="">ECMPilot</a>
      <nav class="links" :aria-label="text('Main','主导航')">
        <a v-for="item in navigation" :key="item[0]" :href="root+item[3]" :aria-current="category===item[0] ? 'page' : undefined">{{ label(item) }}</a>
      </nav>
      <div class="utilities">
        <button ref="searchButton" class="finder" :aria-label="text('Search documentation','搜索文档')" aria-keyshortcuts="Control+k Meta+k /" @click="search=true;open=''">
          <Search :size="17"/><span aria-hidden="true">{{ text('Search','搜索') }}</span><kbd aria-hidden="true">⌘ K</kbd>
        </button>
        <a class="icon locale" :href="alt" :lang="zh?'en':'zh-CN'" :aria-label="text('中文 · 切换简体中文','EN · Switch to English')" @click="changeLanguage"><Languages :size="19"/><span>{{ zh ? 'EN' : '中' }}</span></a>
        <div class="switch">
          <button class="icon" :aria-label="text('Appearance','主题')" :aria-expanded="open==='theme'" @click="setOpen('theme')">
            <Sun class="day" :size="18"/><Moon class="night" :size="18"/>
          </button>
          <div v-if="open==='theme'" class="options">
            <button v-for="item in themes" :key="item[0]" :aria-pressed="appearance===item[0]" @click="selectTheme(item[0])">
              <component :is="item[3]" :size="16"/>{{ label(item) }}<Check v-if="appearance===item[0]" :size="16"/>
            </button>
          </div>
        </div>
        <a class="icon gh" :href="repository" aria-label="GitHub" target="_blank" rel="noopener noreferrer">
          <svg width="20" height="20" aria-hidden="true" viewBox="0 0 24 24" v-html="githubIcon"/>
        </a>
        <button class="icon openmenu" :aria-label="text('Menu','导航')" :aria-expanded="open==='menu'" @click="setOpen('menu')">
          <X v-if="open==='menu'" :size="21"/><Menu v-else :size="21"/>
        </button>
      </div>
    </div>
    <nav v-if="open==='menu'" class="navsheet" :aria-label="text('All sections','全部栏目')">
      <template v-for="item in navigation" :key="item[0]">
        <details v-if="sections.some(g => g.key === item[0])" :open="category === item[0]">
          <summary>{{ label(item) }}<ChevronDown :size="16"/></summary>
          <div v-for="g in sections.filter(g => g.key === item[0])" :key="g.en">
            <p>{{ zh ? g.zh : g.en }}</p>
            <a v-for="link in g.rows" :key="link[0]" :href="root + link[0]">{{ label(link) }}</a>
          </div>
        </details>
        <a v-else :href="root + item[3]">{{ label(item) }}</a>
      </template>
      <a :href="repository">GitHub</a>
    </nav>
  </header>
  <SearchBox v-if="search" :lang="locale" @close="onClose"/>
</template>
