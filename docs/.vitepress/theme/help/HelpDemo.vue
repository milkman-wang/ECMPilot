<script setup>
import { computed, onBeforeUnmount, ref, useId } from 'vue'
import { CircleQuestionMark, TriangleAlert, Network } from '@lucide/vue'
import { showHelp } from '../../../../packages/luci-app-ecmp-optimizer/files/www/luci-static/resources/ecmp/help.js'

const props = defineProps({ zh: Boolean })
const t = (en, zh) => props.zh ? zh : en
const field = useId()
const name = ref(null)
const live = ref(true)
const empty = ref(false)
const stats = computed(() => [
  ['ports', t('Available ports', '可用库存'), (!live.value || empty.value ? '0' : '31') + ' / 32'],
  ['hit', t('Hit rate', '命中率'), live.value ? '97.66%' : '—'],
  ['business', t('Traffic gain', '业务收益'), live.value ? '+8.70%' : '—'],
  ['probe', t('Probe gain', '探测收益'), '+9.89%']
])

let dialog
function help(event, id) {
  const dark = document.documentElement.classList.contains('dark')
  dialog = showHelp(event.currentTarget, id, props.zh, dark, true)
}
onBeforeUnmount(() => dialog?.close())
</script>

<template>
  <section class="help-demo" :aria-label="t('LuCI simulation', 'LuCI 模拟')">
    <header>
      <strong><Network :size="18" aria-hidden="true"/>{{ t('LuCI simulation', 'LuCI 模拟') }}</strong>
      <button type="button" aria-haspopup="dialog" @click="help($event,'first')">{{ t('First target', '首次配置') }}</button>
      <button type="button" aria-haspopup="dialog" @click="help($event,'overview')">{{ t('Help', '帮助') }}</button>
    </header>
    <div class="sample">
      <div class="fields">
        <div>
          <div class="label">
            <label :for="field">{{ t('Target name', '目标名称') }}</label>
            <button type="button" aria-haspopup="dialog" :aria-label="t('Target name help', '目标名称帮助')" @click="help($event,'metadata')">
              <CircleQuestionMark :size="16" aria-hidden="true"/>
            </button>
          </div>
          <input :id="field" autocomplete="off" spellcheck="false" maxlength="40"
            :value="name ?? t('Gateway', '服务网关')" @input="name = $event.target.value">
        </div>
        <div>
          <div class="label">
            {{ t('Mode', '运行方式') }}
            <button type="button" aria-haspopup="dialog" :aria-label="t('Mode help', '运行方式帮助')" @click="help($event,'mode')">
              <CircleQuestionMark :size="16" aria-hidden="true"/>
            </button>
          </div>
          <div class="mode-picker" role="group" :aria-label="t('Mode', '运行方式')">
            <button type="button" :aria-pressed="!live" @click="live = false; empty = false">{{ t('Observe', '观察') }}</button>
            <button type="button" :aria-pressed="live" @click="live = true">{{ t('Live', '优选') }}</button>
          </div>
        </div>
      </div>
      <div class="row">
        <span>{{ t('Current pool · Last 24 h of traffic', '当前库存 · 近 24 小时统计') }}</span>
        <button v-if="live" type="button" :aria-pressed="empty" @click="empty = !empty">
          {{ empty ? t('Restore pool', '恢复库存') : t('Empty pool', '模拟空库') }}
        </button>
      </div>
      <div class="numbers" aria-live="polite">
        <button v-for="[id,label,value] in stats" :key="id" type="button" aria-haspopup="dialog" @click="help($event,id)">
          <span>{{ label }} <CircleQuestionMark :size="14" aria-hidden="true"/></span>
          <b :class="{ good:value.startsWith('+') }">{{ value }}</b>
        </button>
      </div>
      <div v-if="empty" class="alert" role="status">
        <TriangleAlert :size="17" aria-hidden="true"/>
        {{ t('No preferred ports available', '暂无可用优选端口') }}
        <button type="button" aria-haspopup="dialog" @click="help($event,'inventory')">{{ t('Diagnose', '排查') }}</button>
      </div>
    </div>
  </section>
</template>

<style scoped>
.help-demo {
  container-type:inline-size; color:var(--vp-c-text-1); font-size:14px;
  background:var(--vp-c-bg); border:1px solid var(--vp-c-divider); border-radius:14px;
  font-variant-numeric:tabular-nums; box-shadow:0 4px 16px #112b5608
}
header, strong, .label, .row, .alert, .numbers span, button { display:flex; align-items:center; gap:8px }
header { border-bottom:1px solid var(--vp-c-divider); padding:7px clamp(12px,3cqw,22px); gap:10px }
strong { margin-right:auto; font-size:16px }
strong svg, button { color:var(--vp-c-brand-1) }
button { justify-content:center; min-height:44px; min-width:44px; font-weight:550; border-radius:6px }
button:hover { background:var(--vp-c-brand-soft) }
.sample { padding:12px clamp(12px,3cqw,22px) 20px }
.fields, .mode-picker, .numbers { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:14px }
.label { gap:0; font-weight:550 }
.label button { color:var(--vp-c-text-2); margin-left:-5px }
.label button:hover { color:var(--vp-c-brand-1) }
input { border:1px solid var(--vp-c-divider); border-radius:8px; background:var(--vp-c-bg); padding:0 12px; width:100%; height:44px; font-size:16px }
.mode-picker { gap:0; padding:2px; background:var(--vp-c-bg-soft); border:1px solid var(--vp-c-divider); border-radius:8px }
.mode-picker button { min-height:38px; color:var(--vp-c-text-2) }
.mode-picker button[aria-pressed=true] { color:var(--vp-c-brand-1); background:var(--vp-c-bg); box-shadow:0 1px 4px #153c6b21 }
.row { flex-wrap:wrap; justify-content:space-between; color:var(--vp-c-text-2); font-size:13px; margin:12px 0 4px; min-height:44px }
.numbers { grid-template-columns:repeat(4,minmax(0,1fr)); gap:8px }
.numbers button { flex-direction:column; align-items:flex-start; padding:12px; gap:3px; border:1px solid var(--vp-c-divider); text-align:left; background:var(--vp-c-bg-soft) }
.numbers button:hover { border-color:var(--vp-c-brand-1) }
.numbers span { color:var(--vp-c-text-2); font-size:13px; line-height:1.3; gap:5px; font-weight:500 }
.numbers b { font-size:clamp(18px,3.2cqw,23px); color:var(--vp-c-text-1); font-weight:650 }
.numbers .good { color:var(--vp-c-green-1) }
.alert { background:var(--warning-bg); color:var(--vp-c-yellow-1); margin-top:12px; border-radius:8px; padding:2px 12px }
.alert button { margin-left:auto; color:inherit; text-decoration:underline; text-underline-offset:3px }
.dark .mode-picker button[aria-pressed=true] { box-shadow:0 0 0 1px var(--vp-c-divider) }
@container (max-width:620px) { .numbers { grid-template-columns:repeat(2,minmax(0,1fr)) } }
@container (max-width:430px) {
  .fields { grid-template-columns:minmax(0,1fr); gap:0 }
  header, .row { gap:4px; flex-wrap:wrap }
  strong { font-size:14px }
  .numbers button { padding:10px }
}
</style>
