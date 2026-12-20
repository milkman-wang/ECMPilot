<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import Calculator from './Calculator.vue'

defineProps<{ zh: boolean }>()
const tabs = [
  { key: 'budget', zh: '探测预算', en: 'Probe budget' },
  { key: 'inventory', zh: '库存需求', en: 'Stock needs' },
  { key: 'benefit', zh: '优化收益', en: 'RTT savings' },
] as const
const current = ref<typeof tabs[number]['key']>('budget')

function syncAnchor() {
  const hash = location.hash.slice(1)
  const tab = tabs.find(item => item.key === hash)
  if (tab || !hash) current.value = tab?.key ?? 'budget'
}
onMounted(() => {
  syncAnchor()
  window.addEventListener('hashchange', syncAnchor)
  window.addEventListener('popstate', syncAnchor)
})
onUnmounted(() => {
  window.removeEventListener('hashchange', syncAnchor)
  window.removeEventListener('popstate', syncAnchor)
})
function navigate(event: KeyboardEvent, index: number) {
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
  const n = tabs.length
  const destination = {
    ArrowLeft: (index + n - 1) % n, ArrowRight: (index + 1) % n,
    Home: 0, End: n - 1,
  }[event.key]
  if (destination === undefined) return
  event.preventDefault()
  const link = document.getElementById(tabs[destination].key)
  link?.focus({ preventScroll: true })
  link?.click()
}
</script>

<template>
  <div class="ec-calculators">
    <nav :aria-label="zh ? '计算器' : 'Calculators'">
      <a v-for="(tab, index) in tabs" :id="tab.key" :key="tab.key" :href="'#' + tab.key"
        :aria-current="current === tab.key ? 'location' : undefined"
        @keydown="navigate($event, index)">{{ zh ? tab.zh : tab.en }}</a>
    </nav>
    <Calculator :zh="zh" :kind="current"/>
  </div>
</template>

<style scoped>
.ec-calculators { container-type: inline-size }
.ec-calculators nav {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  padding: 4px;
  gap: 4px;
  margin-bottom: 14px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 12px;
  background: var(--vp-c-bg-soft);
}
.ec-calculators nav a {
  display: grid;
  place-items: center;
  min-height: 44px;
  padding: 6px;
  text-decoration: none;
  border-radius: 8px;
  color: var(--vp-c-text-2);
  text-align: center;
  font-weight: 550;
  font-size: 14px;
  line-height: 1.4;
}
.ec-calculators nav a:hover { color: var(--vp-c-brand-1) }
.ec-calculators nav a:focus-visible { outline: 3px solid var(--vp-c-brand-1); outline-offset: 1px }
.ec-calculators nav a[aria-current] {
  box-shadow: 0 1px 3px rgb(18 53 90 / .12);
  color: var(--vp-c-brand-1);
  background: var(--vp-c-bg);
  font-weight: 650;
}
@container (max-width: 385px) {
  .ec-calculators nav a { font-size: 13px; padding-inline: 3px; text-wrap: balance }
}
@media print {
  .ec-calculators nav a:not([aria-current]) { display: none }
}
</style>
