<script setup>
import { computed, ref } from 'vue'
import { Download, Info } from 'lucide-vue-next'
import {
  s, all, scoped, prefs, lines, periods, measures, byLine, total, num, pct, gain,
  diff, detail, statusText, time, stats, widgets, data, options, isPhone, wanKey, changes, unlock,
} from './store'
import { history, distribution, histogram, decaySeries } from './metrics'
import { HistoryNote, Storage } from './kit'
import Trend from './Trend.vue'

const analysis = ['收益总览', '线路对比', '延迟分布', '质量衰减', '收益排行']
const system = ['资源监测', '探测开销', '运行健康', '事件记录']
const mode = ref(0)
const age = ref(0)
const address = ref('')
const rank = ref('业务收益')
const minimum = ref(0)
const monitor = computed(() => s.page === 3)
const rows = computed(() =>
  monitor.value ? all.value : scoped.value.filter((t) => s.filter === -1 || t.id === s.filter),
)
const source = computed(() => data('target'))
const summary = computed(() => byLine(rows.value))
const sum = computed(() => total(rows.value))
const trend = computed(() => history(rows.value))
const gains = computed(() => [
  ['业务收益', 'bw', sum.value.business, sum.value.optimizedN, '握手', 'blue'],
  ['探测收益', 'pw', sum.value.probeStats, sum.value.recheckN, '复测', 'teal'],
])
const one = computed(() => rows.value[0])
const distSource = computed(() => {
  if (!one.value || !s.snapshot.features?.distribution) return null
  // If table percentiles already require every target, reuse the same response.
  return data('distribution', options.value.measure === 'Mean' ? { target: one.value.t.name } : {})
})
const available = computed(() =>
  distSource.value?.rows.filter((r) => stats.matches(r, one.value.t)) || [],
)
const current = computed(() => available.value.find((r) => r.Address === address.value) || available.value[0])
const samples = computed(() => distribution(current.value))
const histogramSpec = computed(() => histogram(samples.value, mode.value === 1, isPhone.value, distSource.value))
const box = computed(() => {
  const values = samples.value.flatMap((r) => r.quantiles.slice(0, 5)).filter(Number.isFinite)
  const lo = Math.min(...values)
  const hi = Math.max(...values)
  return (n) => (lo === hi ? 50 : ((n - lo) / (hi - lo)) * 84 + 8) + '%'
})
const decaySource = computed(() => {
  if (!s.snapshot.features?.decay) return null
  const filters = {}
  if (s.filter !== -1) filters.target = s.filter
  if (s.wan !== '全部线路') filters.wan = wanKey(s.wan)
  return data('decay', filters)
})
const decay = computed(() => {
  const selected = new Map(rows.value.map(({ t }) => [t.name, t]))
  const items = decaySource.value?.rows.filter((r) => {
    const target = selected.get(r.Target)
    return target && stats.matches(r, target)
  }) || []
  return stats.decay(items, age.value ? 'used' : 'verified', options.value)
})
const decaySpec = computed(() => decaySeries(decay.value, decaySource.value))
const rankKey = computed(() => rank.value === '业务收益' ? 'b' : 'p')
const ranking = computed(() => {
  const key = rankKey.value
  return rows.value
    .filter((r) => r[key] != null && r[key === 'b' ? 'n' : 'probe'] >= (minimum.value || 0))
    .sort((a, b) => b[key] - a[key])
})
const rankMax = computed(() => Math.max(0, ...ranking.value.map((t) => Math.abs(t[rankKey.value]))))

const status = computed(() => s.snapshot.status || {})
const sys = computed(() => status.value.system || {})
const connectionRate = computed(() => stats.ratio(sys.value.Conntrack, sys.value.Limit))
const resourceHistory = computed(() => history([], true))
const resources = computed(() => {
  const v = sys.value
  const cores = (v.CoreCPU || []).map((n) => ({ n }))
  const bars = [['整机 CPU', stats.average(cores, 'n'), '系统负载']]
  if (v.TotalKiB && Number.isFinite(v.AvailableKiB)) {
    bars.push(['内存使用', stats.ratio(v.TotalKiB - v.AvailableKiB, v.TotalKiB)])
  }
  for (const [i, value] of (v.SoftIRQ || []).entries())
    bars.push(['核 ' + i + ' 软中断', value, '单核软中断'])
  bars.push(['连接跟踪', connectionRate.value, '连接跟踪'])
  return bars
})
function limit(key) {
  const item = s.snapshot.policy?.limits?.find(([name]) => name === key)
  if (!item) return ''
  const [low, high] = item[1].split(' / ')
  return low + (low.includes(' ') || !high?.includes(' ') ? '' : ' ' + high.split(' ').pop())
}
function warning(key) {
  const value = limit(key)
  return value ? '预警 ' + value : ''
}
function pressure(key, value) {
  const threshold = parseFloat(limit(key))
  return value != null && value >= threshold ? 'var(--orange)' : 'var(--blue)'
}
const cards = computed(() => {
  const v = sys.value
  const snapshot = s.snapshot
  const current = status.value
  if (s.sub === 0) return [
    ['插件单核 CPU', pct(v.ServiceCPU), warning('插件单核')],
    ['插件常驻内存', widgets.size(v.ServiceRSSKiB * 1024), warning('常驻内存')],
    ['系统可用内存', widgets.size(v.AvailableKiB * 1024), warning('可用内存')],
    ['连接跟踪', pct(connectionRate.value, 1), num(v.Conntrack) + ' / ' + num(v.Limit)],
  ]
  return [
    ['全局速率', num(snapshot.probe_rate, 2), current.probe_spacing_ms > 0
      ? '次/秒 · 间隔 ' + num(current.probe_spacing_ms) + ' ms' : '次/秒'],
    ['当前并发', num(current.inflight) + ' / ' + num(current.probe_limit), '在途 / 上限'],
    ['今日流量', widgets.size(sum.value.todayFlow), snapshot.today_partial
      ? '截至 ' + widgets.stamp(snapshot.today_through, true).slice(0, 5) : '发送及接收'],
    ['今日计量覆盖', pct(sum.value.todayCoverage, 1)],
  ]
})
const health = computed(() => {
  const snap = s.snapshot
  const v = status.value
  const targets = Object.values(v.targets || {})
  const config = s.conflict ? '存在冲突' : snap.pending ? '其他更改待提交' : changes.value.length ? '待应用' : '已同步'
  const guard = v.guard ? widgets.reason(v.guard) + ' · 暂停' : !v.system ? '—' : v.system.Reduced ? '降速中' : '正常'
  return [
    ['运行状态', [
      ['核心服务', !v.state ? '—' : v.state === 'running' ? '运行中' : '已停止'],
      ['资源保护', guard],
      ['配置变更', snap.config_error || config],
      ['面板接口', snap.api === 1 && snap.compatible ? '兼容' : '只读'],
      ['最近快照', widgets.stamp(v.updated)],
      ['启动时间', widgets.stamp(v.started)],
    ]],
    ['优选与回退', [
      ['端口冲突', num(stats.sum(targets, 'conflicts'))],
      ['库存用尽', num(targets.filter((t) => t.state === 'live' && t.available === 0).length) + ' 站'],
      ['可用端口', num(stats.sum(targets.filter((t) => t.state === 'live'), 'available'))],
      ['库存不足回退', num(stats.sum(targets, 'fallback_empty'))],
      ['未激活回退', num(stats.sum(targets, 'fallback_inactive'))],
      ['历史写入', v.history_error || (v.history_error === '' ? '正常' : '—')],
    ]],
  ]
})
function chooseTab(n) {
  s.sub = n
  unlock()
}
</script>

<template>
  <div class="subnav">
    <button
      v-for="(n, i) in monitor ? system : analysis"
      :key="n" type="button" :class="{ on: s.sub === i }"
      :aria-pressed="s.sub === i" @click="chooseTab(i)"
    >{{ n }}</button>
  </div>
  <div class="row between filters">
    <div v-if="!monitor" class="row wraprow analysis-filters">
      <Pick v-model="s.wan" :options="['全部线路', ...lines]" :width="108" label="出口线路" />
      <Pick v-model="s.filter" :filterable="true" :width="146" label="目标"
        :options="[{ label: '全部目标', value: -1 }, ...scoped.map((t) => ({ label: t.name, value: t.id }))]" />
      <Pick v-model="s.measure" :options="measures" :width="88" label="统计值" />
      <IconBtn :icon="Info" label="统计口径" @click="s.modal = '统计口径'" />
      <HistoryNote v-if="s.sub !== 2 && s.sub !== 3" />
    </div>
    <div v-else-if="!isPhone" class="row">
      <Flag :label="statusText" />
      <span class="hint">最近快照 {{ time(status.updated * 1000) }}</span>
    </div>
    <div class="row wraprow">
      <Seg v-if="!monitor || s.sub !== 2" v-model="s.period" :options="periods" :index="true" label="统计时段" />
      <n-button @click="s.modal = '导出数据'">
        <template #icon><Download :size="15" /></template>导出
      </n-button>
    </div>
  </div>
  <n-alert v-if="(!monitor && ![2, 3].includes(s.sub) || monitor && s.sub === 1) && source.error" type="error">
    历史读取失败 · {{ source.error }}
  </n-alert>
  <template v-if="!monitor">
    <template v-if="s.sub === 0">
      <div class="two">
        <div class="panel stack" v-for="[title, key, pair, count, type, color] in gains" :key="key">
          <div class="row between">
            <h3>{{ title }}</h3>
            <Pick v-model="prefs[key]" :options="['连接加权', '目标等权']" :width="119" :label="title + '权重'" />
          </div>
          <div class="row wraprow">
            <b class="bigvalue" :class="pair.pct < 0 ? 'bad' : color">{{ gain(pair.pct) }}</b>
            <span v-if="pair.delta != null">{{ diff(pair.delta) }}</span>
            <small class="push" :class="{ caution: pair.n === 1 }">
              {{ pair.n ? (pair.n === 1 ? '仅 ' : '') + num(pair.n) + ' / ' + num(count) + ' 次' + type
                : source.loading && !source.loaded ? '正在读取' : '样本不足' }}
            </small>
          </div>
          <small>样本覆盖 {{ pair.coverage }} / {{ rows.length }} 个目标</small>
        </div>
      </div>
      <div class="two charts">
        <Trend :idx="0" :rows="rows" :shared="trend" />
        <Trend :idx="1" :rows="rows" :shared="trend" />
      </div>
      <Trend :idx="5" :rows="rows" :shared="trend" solo />
    </template>
    <template v-else-if="s.sub === 1">
      <Trend :idx="2" :rows="rows" />
      <section class="panel">
        <Matrix :headers="['线路', '目标', '业务收益', '探测收益', '业务样本', '独立复测', '回退']"
          :rows="summary.map(({ key, summary: a }) => [
            key, a.l, gain(a.b), gain(a.p), num(a.n), num(a.probe), num(a.fallback),
          ])" />
      </section>
    </template>
    <template v-else-if="s.sub === 2">
      <n-empty v-if="!s.snapshot.features?.distribution" description="当前版本缺少分布数据" />
      <n-empty v-else-if="!one" description="暂无目标" />
      <template v-else>
        <div class="row wraprow">
          <Seg v-model="mode" :index="true" :options="['直方图', '累计分布', '箱线图']" label="分布图" />
          <Pick v-if="available.length > 1" :model-value="current.Address" :options="available.map(r => r.Address)"
            :width="166" label="出口地址" @update:model-value="v => address = v" />
          <small class="endpoint">{{ one.name }} · {{ one.wan }}</small>
        </div>
        <n-alert v-if="distSource.error" type="error">{{ distSource.error }}</n-alert>
        <n-empty v-if="!current && !distSource.error" :description="distSource.loading ? '正在读取' : '暂无分布样本'" />
        <template v-if="current">
          <Trend v-if="mode !== 2" :idx="10 + mode" :spec="histogramSpec" solo />
          <section v-else class="panel stack">
            <h3>延迟分布 · ms</h3>
            <div v-for="{name, color, quantiles: q} in samples" :key="name" class="row">
              {{ name }}
              <div v-if="q.slice(0, 5).every(Number.isFinite)" class="boxline" :style="{ '--color': color }">
                <div :style="{ left: box(q[0]), right: 'calc(100% - ' + box(q[4]) + ')' }"></div>
                <i :style="{ left: box(q[1]), right: 'calc(100% - ' + box(q[3]) + ')' }"></i>
                <b :style="{ left: box(q[2]) }"></b>
                <small :style="{ left: box(q[2]) }">{{ num(q[2], 2) }}</small>
              </div>
              <small v-else>样本不足</small>
            </div>
          </section>
          <section class="panel">
            <Matrix :headers="['样本 · ms', '最低', 'P25', '中位数', 'P75', '最高', 'P95', '有效数']"
              :rows="samples.map((r) => [r.name, ...r.quantiles.map(v => num(v, 2)), num(r.n)])" />
          </section>
        </template>
      </template>
    </template>
    <template v-else-if="s.sub === 3">
      <n-empty v-if="!decaySource" description="当前版本缺少衰减数据" />
      <template v-else>
        <Seg v-model="age" :index="true" :options="['距上次验证', '距上次使用']" label="间隔基准" />
        <n-alert v-if="decaySource.error" type="error">{{ decaySource.error }}</n-alert>
        <Trend :idx="9" :spec="decaySpec" solo />
        <section class="panel">
          <Matrix :headers="['间隔（分钟）', '业务收益', '探测收益', '复测通过率', 'RTT 漂移 (ms)', '复测数']"
            :rows="decay.map(r => [r.label, gain(r.business.pct), gain(r.probe.pct), pct(r.pass),
              num(r.drift, 2), num(r.checked)])" />
        </section>
      </template>
    </template>
    <section v-else class="panel stack">
      <div class="row wraprow">
        <Pick v-model="rank" :options="['业务收益', '探测收益']" :width="112" label="排行依据" /> 最少样本
        <n-input-number v-model:value="minimum" :min="0" :precision="0" style="width: 106px"
          :input-props="{ 'aria-label': '最少样本' }" />
      </div>
      <div class="rankrow rank-label">
        <small>#</small><small>目标</small><small>线路</small><small class="desk">排序依据 · {{ rank }}</small>
        <small>业务收益</small><small>探测收益</small>
      </div>
      <div v-for="(r, i) in ranking" :key="r.id" class="rankrow">
        <small>{{ i + 1 }}</small>
        <button type="button" class="name-link" :title="r.name" @click="detail(r.id)">{{ r.name }}</button>
        <small>{{ r.wan }}</small>
        <div class="bar-track">
          <i :style="{ width: rankMax ? Math.abs(r[rankKey]) * 100 / rankMax + '%' : 0,
            background: r[rankKey] < 0 ? 'var(--red)' : rankKey === 'b' ? 'var(--blue)' : 'var(--teal)' }"></i>
        </div>
        <b :class="r.b < 0 ? 'bad' : 'blue'">{{ gain(r.b) }}<small>{{ num(r.n) }} 次</small></b>
        <b :class="r.p < 0 ? 'bad' : 'teal'">{{ gain(r.p) }}<small>{{ num(r.probe) }} 次</small></b>
      </div>
      <n-empty v-if="!ranking.length" :description="source.loading && !source.loaded ? '正在读取' : '暂无匹配样本'" />
    </section>
  </template>
  <template v-else>
    <div class="four" v-if="s.sub < 2">
      <div class="panel" v-for="a in cards" :key="a[0]">
        <Tile :label="a[0]" :value="a[1]" :hint="a[2]" />
      </div>
    </div>
    <div class="two resources" v-if="s.sub === 0">
      <div class="stack">
        <n-alert v-if="resourceHistory.source.error" type="error">{{ resourceHistory.source.error }}</n-alert>
        <Trend :idx="7" :shared="resourceHistory" solo />
        <div class="panel stack">
          <h3>资源使用</h3>
          <div class="meter" v-for="[label, value, key] in resources" :key="label">
            <div class="row between">
              <span>{{ label }}</span><b>{{ pct(value, 1) }}</b>
            </div>
            <n-progress v-if="value != null" type="line" :percentage="Math.min(100, Math.max(0, value))"
              :show-indicator="false" :color="pressure(key, value)" />
          </div>
        </div>
      </div>
      <div class="panel stack">
        <h3>历史存储</h3>
        <Storage />
      </div>
    </div>
    <template v-if="s.sub === 1">
      <Trend :idx="6" :rows="all" :shared="trend" solo />
      <div class="panel">
        <Matrix :headers="['线路', '发送', '接收', '复测次数', '计量覆盖']"
          :rows="summary.map(({ key, summary: a }) => [
            key, widgets.size(a.tx), widgets.size(a.rx), num(a.checked), pct(a.coverage, 1),
          ])" />
      </div>
    </template>
    <div v-if="s.sub === 2" class="two">
      <div class="panel" v-for="[title, items] in health" :key="title">
        <h3>{{ title }}</h3>
        <Pairs :items="items" />
      </div>
    </div>
    <div class="panel" v-if="s.sub === 3"><Events /></div>
  </template>
</template>
