<script setup>
import { computed, ref, watch, nextTick } from 'vue'
import { X, Maximize, Minimize, ChevronLeft, ChevronRight, ArrowLeft, PenLine, RotateCw } from 'lucide-vue-next'
import {
  s, data, focus, locked, stats, widgets, periods, num, pct, gain, diff, unlock,
  detail, edit, leaveEditor, command, canCommand, editorDirty, saveEditor, resolving,
} from './store'
import { matchingTargets, targetGroups, endpoint } from './targetRows'
import TargetActions from './TargetActions.vue'
import TargetEditor from './TargetEditor.vue'
import TargetPorts from './TargetPorts.vue'
import Trend from './Trend.vue'

const tabs = ['实时状态', '收益趋势', '端口库存', '事件记录']
const t = focus
const width = ref(944)
const viewport = ref(window.innerWidth)
const outer = ref(null)
const phone = computed(() => viewport.value < 700)
const viewWidth = computed(() => s.full || phone.value ? viewport.value : Math.min(width.value, viewport.value))
const contentWidth = ref(null)
const mobile = computed(() => (contentWidth.value ?? viewWidth.value) < 660)
const side = computed(() => (contentWidth.value ?? viewWidth.value) >= 875)
const fromPort = computed(() => !s.editor && s.tab === 2 && s.selectedPort != null && !side.value)
const heading = computed(() => {
  if (s.editor) return s.id === -1 ? '新增目标' : '编辑目标'
  if (fromPort.value) return '端口 ' + s.selectedPort
  return t.value?.name || '目标详情'
})
const draft = computed(() => s.draft.find((v) => v.id === s.id))
const history = computed(() => data('target'))
const navigation = computed(() => {
  const manage = s.page === 2
  const groups = targetGroups(matchingTargets(manage), manage)
  const applied = new Set(s.saved.map((entry) => entry.id))
  return groups.flatMap((group) => group.rows.filter((r) => applied.has(r.id)))
})

watch(() => s.drawer, (show, _, cleanup) => {
  if (!show) {
    s.selectedPort = null
    return
  }
  const update = () => { viewport.value = window.innerWidth }
  window.addEventListener('resize', update)
  update()
  cleanup(() => window.removeEventListener('resize', update))
}, { immediate: true })
watch(outer, (el, _, cleanup) => {
  contentWidth.value = null
  if (!el) return
  const observer = new ResizeObserver(([entry]) => { contentWidth.value = entry.contentRect.width })
  observer.observe(el)
  cleanup(() => observer.disconnect())
})

const scroller = () => outer.value?.closest('.n-drawer-body-content-wrapper')
function scrollTo(y) {
  nextTick(() => {
    const box = scroller()
    if (box) box.scrollTop = y
  })
}
let previousTop = 0, listTop = 0
watch(() => s.editor, (editor, lastEditor) => {
  if (editor) {
    previousTop = scroller()?.scrollTop || 0
    scrollTo(0)
  } else if (lastEditor && s.drawer) scrollTo(previousTop)
})
watch(fromPort, (inside) => {
  if (inside) {
    listTop = scroller()?.scrollTop || 0
    scrollTo(0)
  } else if (s.drawer && s.tab === 2 && !s.editor) scrollTo(listTop)
})
watch([() => s.id, () => s.tab], () => {
  s.selectedPort = null
  unlock()
  scrollTo(0)
})
function step(direction) {
  const list = navigation.value
  if (!list.length || s.editor) return
  const index = list.findIndex((item) => item.id === s.id)
  const next = index < 0 ? (direction > 0 ? 0 : list.length - 1) : (index + direction + list.length) % list.length
  detail(list[next].id, s.tab)
}
function close(back = true) {
  if (s.modal || s.busy) return
  if (s.editor) {
    if (editorDirty.value) s.modal = '放弃编辑'
    else leaveEditor()
  } else if (fromPort.value && back) s.selectedPort = null
  else {
    s.drawer = false
    unlock()
  }
}

const comparison = computed(() => {
  const live = t.value.live
  const samples = ['control', 'recheck', 'optimized'].map((key) => live.stats?.[key])
  const metric = (key) => samples.map((v) => v?.Valid > 0 ? num(v[key], 2) : '—')
  return [
    ['均值', ...metric('Mean')],
    ['中位数', ...metric('Median')],
    ['P95', ...metric('P95')],
    ['抖动', ...metric('Jitter')],
    ['成功率', ...samples.map((v) => pct(stats.ratio(v?.Connected, v?.Attempted)))],
    ['有效样本', ...samples.map((v) => num(v?.Valid))],
  ]
})
const latency = computed(() => {
  const row = t.value
  const values = [
    ['随机对照', row.rtt, 'var(--orange)'],
    ['独立复测', row.probeR, 'var(--teal)'],
    ['业务优选', row.opt, 'var(--blue)'],
  ]
  const max = Math.max(...values.map(([, v]) => v || 0))
  return values.map(([label, value, color]) => ({
    label, value, color, width: max && value > 0 ? (value / max) * 100 + '%' : '0',
  }))
})
const activity = computed(() => {
  const { live } = t.value
  return [
    ['正式发放', num(t.value.station.issuedLive)],
    ['缺货回退', num(live.fallback_empty)],
    ['未激活回退', num(live.fallback_inactive)],
    ['端口冲突', num(live.conflicts)],
    ['最近验证', widgets.stamp(live.verified_at)],
    ['当前出口', live.address || '—'],
  ]
})
const settings = computed(() => {
  const row = t.value
  return [
    ['筛选策略', row.method],
    ['地址策略', row.dns],
    ['普通排除', row.omit || '—'],
    ['标签', row.raw.tags?.join('、') || '—'],
    ['备注', row.note || '—'],
  ]
})
</script>

<template>
  <n-drawer
    to="#ecmp-next"
    :show="s.drawer"
    :width="viewWidth"
    :resizable="!s.full && !phone"
    :min-width="Math.min(440, viewport)"
    :max-width="viewport"
    :close-on-esc="!s.modal && !s.busy && !s.locked"
    :mask-closable="!s.modal && !s.busy"
    @update:width="(v) => (width = v)"
    @update:show="(show) => !show && close()"
  >
    <n-drawer-content :body-content-style="{ padding: mobile ? '12px' : '18px' }">
      <template #header>
        <div class="row between drawer-head">
          <div class="row tight">
            <IconBtn
              v-if="fromPort || (s.editor && s.fromDetail)"
              :icon="ArrowLeft" label="返回" :disabled="s.busy" @click="close()"
            />
            <IconBtn v-else-if="!s.editor" :icon="ChevronLeft" label="上个目标"
              :disabled="navigation.length < 2" @click="step(-1)" />
            <b :title="heading">{{ heading }}</b>
            <IconBtn v-if="!s.editor && !fromPort" :icon="ChevronRight" label="下个目标"
              :disabled="navigation.length < 2" @click="step(1)" />
          </div>
          <div class="row tight">
            <IconBtn
              v-if="!phone" :icon="s.full ? Minimize : Maximize" :label="s.full ? '收起' : '全屏'"
              @click="s.full = !s.full"
            />
            <IconBtn :icon="X" label="关闭" :disabled="s.busy" @click="close(false)" />
          </div>
        </div>
      </template>
      <div ref="outer" class="stack target-detail" :class="{ 'small-drawer': mobile }">
        <section class="panel stack" v-if="t && !fromPort">
          <n-alert v-if="history.error" type="error">历史读取失败 · {{ history.error }}</n-alert>
          <small v-else-if="!history.loaded && history.loading" role="status">读取历史中</small>
          <div class="row between wraprow">
            <div class="target-summary">
              <div class="row wraprow">
                <h2>{{ t.domain || endpoint(t) }}</h2>
                <Flag :label="t.status" />
                <small v-if="s.editor">已生效</small>
                <small v-if="t.live.pause">{{ widgets.reason(t.live.pause) }}</small>
              </div>
              <small>{{ [t.domain && endpoint(t), t.region].filter(Boolean).join(' · ') }}</small>
            </div>
            <div v-if="!s.editor" class="row">
              <n-button size="small" :disabled="!canCommand(t.id)" @click="command('复测', t.id)">
                <template #icon><RotateCw :size="14" /></template>复测
              </n-button>
              <n-button type="primary" size="small" :disabled="locked || !draft" @click="edit(draft)">
                <template #icon><PenLine :size="14" /></template>编辑
              </n-button>
              <TargetActions :target="t" in-detail />
            </div>
          </div>
          <div class="four inline-stats">
            <Tile label="出口线路" :value="t.wan" :hint="t.algo" />
            <Tile label="业务收益" :value="gain(t.b)" :color="t.b < 0 ? 'var(--red)' : 'var(--blue)'" :hint="diff(t.delta)" />
            <Tile label="探测收益" :value="gain(t.p)" :color="t.p < 0 ? 'var(--red)' : 'var(--teal)'" :hint="diff(t.pdelta)" />
            <Tile label="可用库存" :value="num(t.stockN) + ' / ' + num(t.cap)" :hint="num(t.conn) + ' 个连接'" />
          </div>
        </section>
        <TargetEditor v-if="s.editor" :mobile="mobile" />
        <template v-else-if="t">
          <n-alert v-if="s.stale || s.failure" type="warning">{{ s.failure || '快照已过期' }}</n-alert>
          <n-tabs v-if="!fromPort" v-model:value="s.tab" type="line">
            <n-tab-pane v-for="(label, i) in tabs" :name="i" :tab="label" :key="i" />
          </n-tabs>
          <div v-if="s.tab === 0" class="stack">
            <section class="panel stack">
              <div class="row between">
                <h3>延迟对照</h3>
                <small>{{ periods[s.period] }} · {{ s.measure }}</small>
              </div>
              <div class="compare-bar" v-for="item in latency" :key="item.label">
                <span>{{ item.label }}</span>
                <div class="bar-track">
                  <i :style="{ background: item.color, width: item.width }" />
                </div>
                <b>{{ item.value == null ? '—' : num(item.value, 2) + ' ms' }}</b>
              </div>
              <div class="four inline-stats">
                <Tile label="命中率" :value="pct(t.hit, 1)" />
                <Tile label="普通回退" :value="num(t.fallback)" />
                <Tile label="业务样本" :value="num(t.optimizedN)" />
                <Tile label="复测样本" :value="num(t.recheckN)" />
              </div>
            </section>
            <section class="panel stack">
              <div class="row between"><h3>握手对比</h3><small>最近样本 · ms</small></div>
              <Matrix :headers="['指标', '随机对照', '独立复测', '真实优选']" :rows="comparison" />
            </section>
            <div class="two" :class="{ one: mobile }">
              <section class="panel">
                <h3>运行统计</h3>
                <Pairs :items="activity" />
              </section>
              <section class="panel">
                <h3>目标配置</h3>
                <Pairs :items="settings" />
              </section>
            </div>
          </div>
          <template v-else-if="s.tab === 1">
            <Seg v-model="s.period" :options="periods.slice(0, s.page === 1 ? 5 : 4)" :index="true" label="趋势时段" />
            <Trend v-for="idx in [0, 3, 1]" :key="idx" group="detail" :rows="[t]" :idx="idx" />
          </template>
          <section class="panel" v-else-if="s.tab === 3"><Events :target="t" :key="t.id" /></section>
        </template>
        <n-alert v-else type="warning">目标已变更</n-alert>
        <TargetPorts v-if="s.drawer && t && s.tab === 2 && (!s.editor || s.fromDetail)"
          v-show="!s.editor" :key="t.id" :target="t" :side="side" />
      </div>
      <template #footer v-if="s.editor">
        <div class="row">
          <n-button :disabled="s.busy" @click="close()">取消</n-button>
          <n-button :disabled="locked || resolving" type="primary" @click="saveEditor()">保存</n-button>
        </div>
      </template>
    </n-drawer-content>
  </n-drawer>
</template>
