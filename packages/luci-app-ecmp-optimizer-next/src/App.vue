<script setup>
import { computed, ref, watch, onMounted, onBeforeUnmount, nextTick } from 'vue'
import { darkTheme, zhCN, dateZhCN } from 'naive-ui'
import {
  Network,
  LayoutDashboard,
  ChartNoAxesCombined,
  Crosshair,
  Activity,
  Settings2,
  Moon,
  Sun,
  RefreshCw,
  Download,
  PanelsTopLeft,
  Info,
  Layers,
  Waypoints,
  Database,
  ArrowLeftRight,
  Target,
  TrendingUp,
  ScanLine,
} from 'lucide-vue-next'
import {
  s, prefs, tick, scoped, overview, names, lines, periods, measures, statusText,
  num, pct, gain, diff, time, changes, isPhone, go, locked, switchUI, unlock,
  widgets, data, resetDraft, review, saveDraft,
} from './store'
import { history, sparkline } from './metrics'
import { HistoryNote } from './kit'
import Trend from './Trend.vue'
import Targets from './Targets.vue'
import Detail from './Detail.vue'
import Reports from './Reports.vue'
import Settings from './Settings.vue'
import Overlays from './Overlays.vue'

const navIcons = [LayoutDashboard, ChartNoAxesCombined, Crosshair, Activity, Settings2]
const buttons = [Target, TrendingUp, Activity, ScanLine, Waypoints, Database, Layers, ArrowLeftRight]
const themes = computed(() => {
  const dark = prefs.dark
  return {
    common: {
      primaryColor: dark ? '#78aeff' : '#2464e4',
      primaryColorHover: dark ? '#97bfff' : '#3676f2',
      primaryColorPressed: dark ? '#538de1' : '#174fbd',
      primaryColorSuppl: '#3774e8',
      borderRadius: '6px',
      borderRadiusSmall: '5px',
      fontSize: '14px',
      fontSizeSmall: '13px',
      heightMedium: isPhone.value ? '38px' : '34px',
      heightSmall: isPhone.value ? '34px' : '30px',
      textColor1: dark ? '#edf4ff' : '#142239',
      textColor2: dark ? '#cfd9eb' : '#34465e',
      textColor3: dark ? '#a4b3ca' : '#586b86',
      cardColor: dark ? '#182333' : '#fff',
      modalColor: dark ? '#182333' : '#fff',
      popoverColor: dark ? '#1c2a3e' : '#fff',
      bodyColor: dark ? '#101827' : '#f3f6fa',
      borderColor: dark ? '#3e5068' : '#d7dfeb',
      dividerColor: dark ? '#2d3d53' : '#e7ecf3',
      fontFamily: '-apple-system,BlinkMacSystemFont,"Inter","PingFang SC","Microsoft YaHei",sans-serif',
    },
    Card: { borderRadius: '11px', titleFontSizeSmall: '15px', paddingSmall: '16px 18px' },
    DataTable: {
      thColor: dark ? '#1d2b3f' : '#f7f9fc',
      tdColor: dark ? '#182333' : '#fff',
      thFontWeight: '500',
      tdColorHover: dark ? '#202f46' : '#f3f7ff',
      borderColor: dark ? '#2a3950' : '#e9edf4',
    },
    Drawer: { color: dark ? '#131e2f' : '#f5f7fb', headerPadding: '14px 20px', bodyPadding: '16px 20px' },
    Button: { fontWeight: '500' },
  }
})
const ticks = ['5 秒', '10 秒', '30 秒', '60 秒', '暂停']
const alerts = computed(() => {
  const snap = s.snapshot
  const messages = []
  if (s.failure) messages.push(['error', snap.now ? '刷新失败，保留上次快照' : '面板接口不可用'])
  if (!snap.now) return messages
  if (snap.config_error) messages.push(['error', snap.config_error])
  if (s.stale) messages.push(['warning', '状态已过期，暂停写入'])
  if (snap.api !== 1 || !snap.compatible || !snap.features?.manage)
    messages.push(['info', '核心 ' + (snap.core || '—') + ' · 当前版本仅支持读取'])
  else if (!s.writable) messages.push(['info', '当前账号仅可查看'])
  if (snap.pending) messages.push(['warning', '其他配置待提交，暂停写入'])
  if (s.conflict) messages.push(['warning', '配置已更新，草稿待核对'])
  const status = snap.status
  if (status?.guard) messages.push(['warning', '资源保护已暂停发放 · ' + widgets.reason(status.guard)])
  else if (status?.system?.Reduced)
    messages.push(['warning', '资源保护已降速 · 并发上限 ' + num(status.probe_limit)])
  return messages
})
const addresses = computed(() => {
  const snap = s.snapshot
  if (!snap.features?.dns) return 0
  const issues = ['changed', 'multiple', 'failed', 'invalid', 'conflict']
  return (snap.config?.targets || []).filter((t) =>
    t.domain && t.dns !== 'fixed' && issues.includes(snap.dns?.[t.name]?.issue),
  ).length
})
const historySource = computed(() => data('target'))
const timeline = computed(() => history(scoped.value))
const reading = computed(() => historySource.value.loading && !historySource.value.loaded)
const cards = computed(() => {
  const a = overview.value
  const sub = (d, n) => {
    if (d == null) return reading.value ? '正在读取' : '暂无对照'
    return diff(d) + ' · ' + (n === 1 ? '仅 1 次' : num(n) + ' 次')
  }
  const [flow, unit] = widgets.size(a.todayFlow).split(' ')
  const today = s.snapshot.today_partial
    ? '截至 ' + widgets.stamp(s.snapshot.today_through, true).slice(0, 5)
    : '正式业务连接'
  return [
    ['优选目标', num(a.active), '/ ' + num(a.l), '覆盖 ' + a.wanCount + ' 条线路'],
    ['业务收益', gain(a.b), '', sub(a.delta, a.n), a.n === 1],
    ['探测收益', gain(a.p), '', sub(a.pdelta, a.probe), a.probe === 1],
    ['优选命中率', pct(a.hit), '', '回退 ' + num(a.fallback) + ' 次'],
    ['当前连接', num(a.conn), '', '近 1 分钟新增 ' + num(a.new60s)],
    ['可用库存', num(a.available), '/ ' + num(a.cap), '空库 ' + a.emptyStations + ' 站', a.emptyStations > 0],
    ['今日优选', num(a.today), '', today],
    ['探测流量', flow, unit, '今日计量覆盖 ' + pct(a.todayCoverage, 1)],
  ]
})
const order = computed(() => (s.width < 975 ? [1, 2, 0, 3, 4, 5, 6, 7] : [0, 1, 2, 3, 4, 5, 6, 7]))
const sparks = computed(() => {
  const fields = [
    (p) => p.count, (p) => p.business.pct, (p) => p.probe.pct, (p) => p.hit,
    (p) => p.connections, (p) => p.available, (p) => p.issued, (p) => p.flow,
  ]
  return fields.map((f) => sparkline(timeline.value.points.map(f)))
})
function onCard(i) {
  if (i === 4 || i === 5) {
    s.sortKey = i === 4 ? 'conn' : 'stockN'
    s.desc = i === 4
    s.folded = []
    prefs.group = false
    nextTick(() => panel.value?.querySelector('.targets')?.scrollIntoView({ block: 'start' }))
  } else if (i === 3) s.modal = '统计口径'
  else go(i === 0 ? 2 : i === 7 ? 3 : 1, i === 6 ? 4 : i === 7 ? 1 : 0)
}

const panel = ref(null)
let resize, host, frame
function applyTheme() {
  if (host) host.dataset.mode = prefs.dark ? 'dark' : 'light'
}
function keyboard(e) {
  if (e.key !== 'Escape' || !s.locked || s.modal) return
  e.stopPropagation()
  unlock()
}
function resizePanel(width) {
  s.width = width
  const sizes = [[1080, 'narrow'], [940, 'tablet'], [700, 'phone'], [340, 'small']]
  if (host) host.dataset.layout = sizes.filter(([limit]) => width < limit).map(([, key]) => key).join(' ')
}
watch(() => prefs.dark, applyTheme)
onMounted(() => {
  host = panel.value.closest('#ecmp-next')
  applyTheme()
  host?.addEventListener('keydown', keyboard, true)
  resizePanel(s.width)
  resize = new ResizeObserver(([e]) => {
    const width = Math.round(e.contentRect.width)
    cancelAnimationFrame(frame)
    if (width && width !== s.width) frame = requestAnimationFrame(() => resizePanel(width))
  })
  resize.observe(panel.value)
})
onBeforeUnmount(() => {
  resize?.disconnect()
  cancelAnimationFrame(frame)
  host?.removeEventListener('keydown', keyboard, true)
  if (host) {
    delete host.dataset.mode
    delete host.dataset.layout
  }
})
</script>

<template>
  <n-config-provider
    :theme="prefs.dark ? darkTheme : null"
    :locale="zhCN"
    :date-locale="dateZhCN"
    :theme-overrides="themes"
    preflight-style-disabled
  >
    <div class="mast">
      <div class="wrap row between">
        <div class="row panel-brand">
          <div class="logo"><Network :size="22" :stroke-width="2" /></div>
          <h1>ECMPilot</h1>
        </div>
        <div class="row tools">
          <IconBtn :icon="prefs.dark ? Sun : Moon" label="切换主题" @click="prefs.dark = !prefs.dark" />
          <button class="link-classic" type="button" :disabled="s.busy" @click="switchUI">
            <PanelsTopLeft :size="16" />经典版
          </button>
        </div>
      </div>
    </div>
    <div class="topnav">
      <div class="wrap row between">
        <nav aria-label="端口优选">
          <button
            v-for="(n, i) in names" :key="n" type="button"
            :disabled="!s.snapshot.now || s.busy"
            :class="{ chosen: s.page === i }"
            :aria-label="n"
            :aria-current="s.page === i ? 'page' : undefined"
            @click="go(i)"
          >
            <component :is="navIcons[i]" :size="17" />{{ isPhone ? n.slice(2) : n }}
          </button>
        </nav>
        <div v-if="!isPhone" class="row clock">
          <span class="last">更新于 {{ time(s.last) }}</span>
          <Pick v-model="prefs.tick" label="刷新间隔" :options="ticks" :width="82" />
          <IconBtn :icon="RefreshCw" label="刷新" :disabled="s.refreshing || s.busy" @click="tick(true)" />
        </div>
      </div>
    </div>
    <main ref="panel" class="wrap stack main" :class="{ compact: prefs.compact }">
      <div v-if="isPhone" class="row between mobilebar">
        <Flag :label="statusText" />
        <span class="last">{{ time(s.last) }}</span>
        <div class="row tight">
          <Pick v-model="prefs.tick" label="刷新间隔" :options="ticks" :width="85" />
          <IconBtn :icon="RefreshCw" label="刷新" :disabled="s.refreshing || s.busy" @click="tick(true)" />
        </div>
      </div>
      <n-alert v-for="[type, note] in alerts" :key="note" :type="type">{{ note }}</n-alert>
      <n-alert v-if="addresses" type="warning">
        <div class="row between">
          <span>{{ addresses }} 个目标地址待核对</span>
          <button type="button" class="mini-link" @click="s.modal = '待核对地址'">查看</button>
        </div>
      </n-alert>
      <n-empty v-if="!s.snapshot.now" :description="s.failure ? '暂无快照' : '正在读取'" />
      <n-empty v-else-if="s.snapshot.config_error && [2, 4].includes(s.page)" description="配置暂不可用" />
      <template v-else-if="s.page === 0">
        <div class="row between filters">
          <div class="row">
            <Flag v-if="!isPhone" :label="statusText" />
            <Pick v-model="s.wan" :options="['全部线路', ...lines]" :width="110" label="出口线路" />
            <Pick v-model="s.measure" :options="measures" :width="91" label="统计值" />
            <IconBtn :icon="Info" label="统计口径" @click="s.modal = '统计口径'" />
            <HistoryNote v-if="!isPhone" />
          </div>
          <div class="row">
            <Seg v-model="s.period" :options="periods.slice(0, 4)" :index="true" label="统计时段" />
            <n-button @click="s.modal = '导出数据'"><template #icon><Download :size="16" /></template>导出</n-button>
          </div>
          <HistoryNote v-if="isPhone" />
        </div>
        <n-alert v-if="historySource.error" type="error">历史读取失败 · {{ historySource.error }}</n-alert>
        <n-grid class="metrics" :cols="s.width >= 975 ? 4 : 2" :x-gap="isPhone ? 9 : 14" :y-gap="isPhone ? 9 : 14">
          <n-gi v-for="i in order" :key="i">
            <button type="button" class="metric" :class="'m' + i" @click="onCard(i)">
              <span class="m-label"><component :is="buttons[i]" :size="16" />{{ cards[i][0] }}</span>
              <b v-if="reading && i >= 1 && i <= 3" class="skeleton" aria-label="正在读取"></b>
              <b v-else :class="{ bad: String(cards[i][1]).startsWith('-') }">
                {{ cards[i][1] }}<small v-if="cards[i][2]">{{ cards[i][2] }}</small>
              </b>
              <span class="sub" :class="{ caution: cards[i][4] }">{{ cards[i][3] }}</span>
              <svg
                v-if="cards[i][1] !== '—' && sparks[i].length"
                viewBox="0 0 100 36" preserveAspectRatio="none" aria-hidden="true"
              >
                <defs>
                  <linearGradient :id="'ecmp-mini-' + i" x1="0" y1="0" x2="0" y2="1">
                    <stop stop-color="currentColor" stop-opacity=".23" />
                    <stop offset="1" stop-color="currentColor" stop-opacity="0" />
                  </linearGradient>
                </defs>
                <g v-for="(part, j) in sparks[i]" :key="j">
                  <path :d="part.fill" :fill="'url(#ecmp-mini-' + i + ')'" />
                  <path :d="part.line" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"
                    stroke-linejoin="round" fill="none" />
                </g>
              </svg>
            </button>
          </n-gi>
        </n-grid>
        <div class="two charts">
          <Trend v-for="(idx, i) in prefs.plots" :key="i" :slot-id="i" :idx="idx" :rows="scoped"
            :shared="idx === 7 ? null : timeline" />
        </div>
        <Targets />
      </template>
      <Reports v-else-if="s.page === 1 || s.page === 3" :key="s.page" />
      <Targets v-else-if="s.page === 2" manage />
      <Settings v-else-if="s.page === 4" />
      <div v-if="changes.length || s.conflict" class="pending row between">
        <button type="button" class="mini-link" :disabled="s.busy" @click="s.modal = '草稿详情'">
          {{ changes.length ? changes.length + ' 项待应用' : '草稿详情' }}
        </button>
        <div class="row">
          <n-button :disabled="s.busy" @click="resetDraft()">重置</n-button>
          <n-button :disabled="locked" @click="saveDraft()">保存</n-button>
          <n-button :disabled="locked" type="primary" @click="review()">保存应用</n-button>
        </div>
      </div>
    </main>
    <Detail />
    <Overlays />
    <transition name="fade"><div v-if="s.toast" class="toast" role="status">{{ s.toast }}</div></transition>
  </n-config-provider>
</template>
