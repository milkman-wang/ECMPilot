<script setup>
import { computed, ref, nextTick, watch } from 'vue'
import { Search } from 'lucide-vue-next'
import { s, data, num, pct, periods, stats, widgets } from './store'
import { endpoint } from './targetRows'
import Trend from './Trend.vue'

const props = defineProps({ target: Object, side: Boolean })
const states = { available: '可用', spare: '备用', cooling: '冷却', waiting: '待复测', busy: '使用中' }
const events = { explore: '探索', recheck: '独立复测', issued: '发放', optimized: '业务使用' }
const orders = [
  { label: 'RTT 升序', value: 'rtt' },
  { label: 'RTT 降序', value: 'high' },
  { label: '源端口', value: 'port' },
  { label: '最近验证', value: 'verified' },
  { label: '最近使用', value: 'used' },
]
const query = ref('')
const filter = ref('')
const sort = ref('rtt')
const days = ref(0)
const pool = ref(null)
const initialPort = ref(null)
const reselect = ref(false)
const focusPort = computed(() => !props.side && s.selectedPort != null)
const extended = computed(() => !!s.snapshot.features?.ports)
const identity = computed(() => {
  const { raw, live } = props.target
  if (!live.address || !live.target || live.target !== raw.address || live.port !== raw.port ||
      live.wan !== raw.wan || live.device !== raw.device) return null
  return JSON.stringify([raw.name, live.wan, live.device, live.address, live.target, live.port])
})

// A port number alone is not an identity. Even if the new list contains
// the same number, only a new click may open that path's history.
watch(identity, () => {
  s.selectedPort = null
  initialPort.value = null
  reselect.value = true
  days.value = 0
})
const source = computed((previous) => {
  if (!identity.value) return null
  if (s.editor) return previous
  return data('ports', { target: props.target.id })
})
const inventory = computed(() => source.value?.rows || [])
const counts = computed(() => {
  const result = { available: 0, spare: 0, cooling: 0, waiting: 0, busy: 0 }
  for (const p of inventory.value) if (Object.prototype.hasOwnProperty.call(result, p.state)) result[p.state]++
  return Object.keys(result)
    .filter((key) => extended.value || key === 'available')
    .filter((key) => key !== 'busy' || result[key] || filter.value === key)
    .map((key) => ({ key, label: states[key], count: result[key] }))
})
const rows = computed(() => {
  const key = sort.value === 'high' ? 'rtt' : sort.value
  const direction = ['port', 'rtt'].includes(sort.value) ? 1 : -1
  const q = query.value.trim()
  return inventory.value
    .filter((p) => String(p.port).includes(q) && (!filter.value || p.state === filter.value))
    .sort((a, b) => {
      if (!a[key] || !b[key]) return Number(!a[key]) - Number(!b[key]) || a.port - b.port
      return (a[key] - b[key]) * direction || a.port - b.port
    })
})

watch([query, filter], () => {
  initialPort.value = null
  s.selectedPort = null
  if (pool.value) pool.value.scrollTop = 0
})
watch([rows, () => props.side], ([list, side]) => {
  if (side && !reselect.value && !s.selectedPort && !initialPort.value && list.length)
    initialPort.value = list[0].port
}, { immediate: true })

const chosen = computed(() => {
  if (!extended.value || !identity.value || reselect.value) return null
  const n = s.selectedPort ?? (props.side ? initialPort.value : null)
  if (n == null) return null
  return { n, ...inventory.value.find((p) => p.port === n) }
})
let scrollTop = 0
function pick(port) {
  if (!extended.value || !identity.value) return
  scrollTop = pool.value?.scrollTop || 0
  reselect.value = false
  s.selectedPort = port
  days.value = 0
}
watch(focusPort, async (show) => {
  if (show) return
  await nextTick()
  if (pool.value) pool.value.scrollTop = scrollTop
})

const history = computed(() => {
  if (!chosen.value || s.editor) return null
  return data('timeline', { target: props.target.id, port: chosen.value.n }, days.value + 2)
})
const points = computed(() => [...(history.value?.rows || [])].sort((a, b) => b.at - a.at))
const valid = (row) => row.ok !== false && !row.retransmit && row.rtt > 0
function outcome(row) {
  if (row.retransmit) return '重传'
  if (row.ok === false) return '失败'
  if (row.kind === 'recheck' && row.checked) return row.kept ? '通过' : '淘汰'
  return row.ok === true ? '成功' : '—'
}
const detail = computed(() => points.value.filter((r) => r.kind !== 'summary').map((r) => [
  widgets.stamp(r.at), events[r.kind] || r.kind, valid(r) ? num(r.rtt, 2) : '—', outcome(r),
]))
const daily = computed(() => points.value.filter((r) => r.kind === 'summary').map((r) => [
  widgets.stamp(r.at).slice(0, 5), num(r.checked ?? 0), num(r.connected ?? 0), num(r.n),
  valid(r) ? num(r.rtt, 2) : '—',
]))
function age(at) {
  if (!at || !s.snapshot.now) return '—'
  const seconds = Math.max(0, s.snapshot.now - at)
  if (seconds < 60) return seconds + ' 秒前'
  if (seconds < 3600) return Math.floor(seconds / 60) + ' 分钟前'
  return num(seconds / 3600, 1) + ' 小时前'
}
</script>

<template>
  <n-alert v-if="!identity" type="warning">当前出口不可用</n-alert>
  <div v-else class="port-area" :class="{ split: side && extended }">
    <section v-show="!focusPort" class="panel stack">
      <div class="row between">
        <h3>端口库存</h3>
        <small v-if="source?.loaded">{{ rows.length }} 个</small>
      </div>
      <n-alert v-if="reselect && extended" type="warning">出口已变更，请重新选择端口</n-alert>
      <n-alert v-if="source?.error" type="error">{{ source.error }}</n-alert>
      <small v-if="!extended">当前版本仅显示可发端口</small>
      <div class="row wraprow port-controls">
        <n-input v-model:value="query" class="portquery" clearable placeholder="源端口"
          :input-props="{ 'aria-label': '查找源端口', inputmode: 'numeric' }">
          <template #prefix><Search :size="14" /></template>
        </n-input>
        <Pick v-if="extended" v-model="filter" label="端口状态" :width="109"
          :options="[{ value: '', label: '全部状态' }, ...counts.map((v) => ({ value: v.key, label: v.label }))]" />
        <Pick v-model="sort" :options="orders" label="端口排序" :width="111" />
      </div>
      <div v-if="extended && source?.loaded" class="port-filters">
        <button v-for="entry in counts" :key="entry.key" type="button" :aria-pressed="filter === entry.key"
          @click="filter = filter === entry.key ? '' : entry.key">
          {{ entry.label }} {{ num(entry.count) }}
        </button>
      </div>
      <div class="port-list" ref="pool">
        <div class="port-row head">
          <span>源端口</span><span>状态</span><span>RTT · ms</span><span>复测</span>
        </div>
        <button
          v-for="p in rows"
          :key="p.port"
          type="button"
          class="port-row"
          :disabled="!extended"
          :aria-pressed="chosen?.n === p.port"
          :class="{ chosen: chosen?.n === p.port }"
          :title="p.verified ? '最近验证 ' + widgets.stamp(p.verified) : undefined"
          @click="pick(p.port)"
        >
          <b :class="{ blue: extended }">{{ p.port }}</b>
          <Flag :label="states[p.state] || '未知'" />
          <span>{{ p.rtt > 0 ? num(p.rtt, 2) : '—' }}</span>
          <span>{{ p.checked == null ? '—' : num(p.checked) + ' 次' }}</span>
        </button>
        <n-empty v-if="!rows.length && !source?.error"
          :description="source?.loading ? '正在读取' : inventory.length ? '暂无匹配端口' : '暂无端口'" />
      </div>
    </section>
    <div v-if="chosen && !s.editor" class="stack">
      <n-alert v-if="focusPort && source?.error" type="error">{{ source.error }}</n-alert>
      <section class="panel stack">
        <div class="row between wraprow">
          <h3>{{ target.wan }}<span v-if="side"> · {{ chosen.n }}</span></h3>
          <Seg v-model="days" :options="periods.slice(2)" :index="true" label="端口时段" />
        </div>
        <div class="row between wraprow">
          <small>{{ target.live.address }} → {{ endpoint(target) }}</small>
          <small>{{ states[chosen.state] || '不在库存' }}{{ chosen.until ? '至 ' + widgets.stamp(chosen.until) : '' }}</small>
        </div>
        <div class="three inline-stats port-stats">
          <Tile label="最近验证" :value="chosen.rtt > 0 ? num(chosen.rtt, 2) + ' ms' : '—'"
            :hint="chosen.verified ? widgets.stamp(chosen.verified) : null" />
          <Tile label="复测通过率" :value="pct(stats.ratio(chosen.kept, chosen.checked), 1)"
            :hint="chosen.checked ? num(chosen.kept) + ' / ' + num(chosen.checked) : null" />
          <Tile label="最近使用" :value="age(chosen.used)" :hint="chosen.used ? widgets.stamp(chosen.used) : null" />
        </div>
      </section>
      <n-alert v-if="history?.error" type="error">{{ history.error }}</n-alert>
      <Trend v-if="points.some(valid)" :idx="8" :rows="[target]" :port="chosen" :period="days + 2" solo />
      <section v-if="detail.length || (!daily.length && !history?.error)" class="panel stack">
        <h3>复测与使用</h3>
        <Matrix v-if="detail.length" :key="chosen.n + '-' + days" :headers="['时间', '事件', 'RTT (ms)', '结果']"
          :rows="detail" :pages="detail.length > 12 ? 12 : 0" />
        <n-empty v-else :description="history?.loading ? '正在读取' : '暂无记录'" />
      </section>
      <section v-if="daily.length" class="panel stack">
        <h3>每日汇总</h3>
        <Matrix :key="chosen.n + '-' + days" :headers="['日期', '复测', '已连接', '有效数', '均值 (ms)']"
          :rows="daily" :pages="daily.length > 7 ? 7 : 0" />
      </section>
    </div>
  </div>
</template>
