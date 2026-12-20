<script lang="ts">
import { example } from './calculations'

// VitePress remounts the article on back/forward, even for a fragment change.
// Keep only the active page's inputs in memory, never in the URL or storage.
let remount: { path: string, values: typeof example } | undefined
</script>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive } from 'vue'
import { benefit, budget, inventory } from './calculations'

const props = defineProps<{ zh: boolean, kind: 'budget' | 'inventory' | 'benefit' }>()
const t = (zh: string, en: string) => props.zh ? zh : en
const form = reactive({ ...example })
let path = ''
onMounted(() => {
  path = location.pathname
  if (remount?.path === path) Object.assign(form, remount.values)
  remount = undefined
})
onBeforeUnmount(() => {
  remount = path === location.pathname ? { path, values: { ...form } } : undefined
})

interface Field {
  key: keyof typeof example
  label: string
  min: number
  max: number
  unit?: string
  fractional?: boolean
  options?: { value: number, label: string }[]
}

const inputs = computed<Field[]>(() => {
  if (props.kind === 'budget') return [
    { key: 'targets', label: t('目标数', 'Targets'), min: 1, max: 10000 },
    { key: 'fresh', label: t('每目标探索', 'New probes per target'), min: 0, max: 96 },
    { key: 'controls', label: t('每目标对照', 'Controls per target'), min: 8, max: 16,
      options: [{ value: 8, label: '8' }, { value: 16, label: '16' }] },
    { key: 'rechecks', label: t('每目标复测', 'Rechecks per target'), min: 0, max: form.controls },
    { key: 'bytes', label: t('单次收发合计', 'Bytes in + out per probe'), min: 1, max: 1000000, unit: 'B' },
    { key: 'spacing', label: t('全局启动间隔 (ms)', 'Start interval (ms)'), min: 252, max: 505,
      options: [{ value: 252, label: t('常规 252', 'Normal 252') },
        { value: 505, label: t('降速 505', 'Slow 505') }] },
  ]
  if (props.kind === 'inventory') return [
    { key: 'rate', label: t('峰时新建速率', 'Peak rate'), min: 0, max: 60000, fractional: true, unit: t('次/分', '/min') },
    { key: 'wait', label: t('补货空窗', 'Refill gap'), min: 0, max: 86400, unit: 's' },
    { key: 'burst', label: t('额外突发新建', 'Extra burst'), min: 0, max: 1000000 },
    { key: 'margin', label: t('库存余量', 'Headroom'), min: 0, max: 200, unit: '%' },
    { key: 'duration', label: t('平均连接时长', 'Mean lifetime'), min: 0, max: 31536000, unit: 's' },
  ]
  return [
    { key: 'control', label: t('同期随机 RTT', 'Random RTT'), min: 0.001, max: 60000, fractional: true, unit: 'ms' },
    { key: 'preferred', label: t('配对优选 RTT', 'Preferred RTT'), min: 0.001, max: 60000, fractional: true, unit: 'ms' },
    { key: 'issued', label: t('正式优选', 'Preferred flows'), min: 0, max: 1000000000 },
    { key: 'empty', label: t('空库回退', 'Empty pool'), min: 0, max: 1000000000 },
    { key: 'inactive', label: t('未激活回退', 'Inactive'), min: 0, max: 1000000000 },
  ]
})

function invalid(f: Field) {
  const n = form[f.key]
  if (!Number.isFinite(n) || n < f.min || n > f.max) return true
  return f.fractional ? Math.round(n * 1000) / 1000 !== n : !Number.isInteger(n)
}
const ready = computed(() => !inputs.value.some(invalid))
const estimate = computed(() => ready.value && props.kind === 'budget' ? budget(form) : null)
const stock = computed(() => ready.value && props.kind === 'inventory' ? inventory(form) : null)
const gain = computed(() => ready.value && props.kind === 'benefit' ? benefit(form) : null)
const changed = computed(() => inputs.value.some(f => form[f.key] !== example[f.key]))
const formatter = new Intl.NumberFormat('en-US', { maximumFractionDigits: 3 })

function display(n: number | null, unit = '', decimals = 2) {
  if (n == null) return '—'
  if (n !== 0 && Math.abs(n) < 0.5 * 10 ** -decimals) return (n < 0 ? '> −' : '< ') + (10 ** -decimals).toFixed(decimals) + unit
  return n.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals }) + unit
}
function tone(n: number | null) {
  return n == null || n === 0 ? '' : n < 0 ? 'ec-warning' : 'ec-success'
}
</script>

<template>
  <div class="ec-tool ec-calculator">
    <div class="ec-toolbar">
      <span>
        <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24">
          <rect x="4" y="2" width="16" height="20" rx="3"/>
          <path d="M8 7h8M8 12h.1m4 0h.1m4 0h.1M8 17h.1m4 0h.1M16 16v2"/>
        </svg>
        {{ changed ? t('本地估算', 'Local estimate') : t('本地估算 · 示例值', 'Local estimate · Example') }}
      </span>
      <button class="ec-reset" type="button" @click="Object.assign(form, example)">{{ t('恢复示例', 'Reset') }}</button>
    </div>
    <div class="ec-content">
      <div class="ec-fields">
        <label v-for="field in inputs" :key="field.key">
          <span class="ec-name">{{ field.label }}</span>
          <select v-if="field.options" v-model.number="form[field.key]" :name="field.key">
            <option v-for="choice in field.options" :key="choice.value" :value="choice.value">{{ choice.label }}</option>
          </select>
          <span v-else class="ec-number" :class="{ 'has-error': invalid(field) }">
            <input v-model.number="form[field.key]" type="number" :name="field.key"
              :min="field.min" :max="field.max" :step="field.fractional ? 0.001 : 1"
              :aria-invalid="invalid(field)" :inputmode="field.fractional ? 'decimal' : 'numeric'"/>
            <span v-if="field.unit">{{ field.unit }}</span>
          </span>
          <small v-if="invalid(field)" class="ec-warning">
            {{ field.min }} – {{ field.max }} · {{ field.fractional ? t('最多三位小数', 'Up to 3 decimals') : t('整数', 'Whole numbers') }}
          </small>
        </label>
      </div>

      <div class="ec-output" role="status" aria-atomic="true">
        <template v-if="estimate">
          <span>{{ t('每日探测流量', 'Daily probe traffic') }}</span>
          <strong>{{ display(estimate.mib, ' MiB') }}</strong>
          <dl>
            <dt>{{ t('每轮探测', 'Probes per round') }}</dt><dd>{{ formatter.format(estimate.batch) }}</dd>
            <dt>{{ t('每日探测', 'Probes per day') }}</dt><dd>{{ formatter.format(estimate.day) }}</dd>
            <dt>{{ t('首末启动间隔下限', 'Min. start span') }}</dt><dd>{{ display(estimate.firstToLast, ' s', 3) }}</dd>
            <dt>{{ t('启动预算占用', 'Start capacity used') }}</dt>
            <dd :class="{ 'ec-warning': estimate.load > 100 }">{{ display(estimate.load, '%') }}</dd>
          </dl>
          <p v-if="estimate.load > 100" class="ec-warning">{{ t('超出 15 分钟启动预算。', 'Exceeds the 15-minute start budget.') }}</p>
        </template>
        <template v-else-if="stock">
          <span>{{ t('建议库存下限', 'Suggested stock floor') }}</span>
          <strong :class="{ 'ec-warning': stock.need > 128 }">{{ stock.tier ?? (stock.need ? t('超过 128', 'Over 128') : t('暂无需求', 'None needed')) }}</strong>
          <dl>
            <dt>{{ t('所需可发端口', 'Ready ports needed') }}</dt><dd>{{ formatter.format(stock.need) }}</dd>
            <dt>{{ t('占用与冷却', 'In use or cooling') }}</dt><dd>{{ formatter.format(stock.occupied) }}</dd>
          </dl>
          <p v-if="stock.need > 128" class="ec-warning">{{ t('最高档仍可能回退。', 'Even the largest tier may run out.') }}</p>
          <p v-else-if="stock.need > 0" class="ec-note">{{ t('可选下限为 32、64、128。', 'Stock floors are 32, 64 and 128.') }}</p>
        </template>
        <template v-else-if="gain">
          <span>{{ t('配对 RTT 改善', 'Paired RTT reduction') }}</span>
          <strong :class="tone(gain.difference)">{{ display(gain.percent, '%') }}</strong>
          <dl>
            <dt>{{ t('每次优选节省', 'Saved per hit') }}</dt><dd :class="tone(gain.difference)">{{ display(gain.difference, ' ms', 3) }}</dd>
            <dt>{{ t('发放与回退合计', 'Hits + fallbacks') }}</dt><dd>{{ formatter.format(gain.total) }}</dd>
            <dt>{{ t('命中率', 'Hit rate') }}</dt><dd>{{ display(gain.hit, '%') }}</dd>
            <dt>{{ t('每条新建折算', 'Saved per new flow') }}</dt><dd :class="tone(gain.projected)">{{ display(gain.projected, ' ms', 3) }}</dd>
          </dl>
          <p v-if="gain.difference < 0" class="ec-warning">{{ t('优选握手较慢。', 'Preferred handshakes are slower.') }}</p>
          <p v-if="!gain.total" class="ec-note">{{ t('没有发放或回退记录。', 'No hits or fallbacks recorded.') }}</p>
        </template>
        <p v-else class="ec-warning">{{ t('请核对输入范围。', 'Check the highlighted fields.') }}</p>
      </div>
    </div>

    <div class="ec-math">
      <template v-if="kind === 'budget'">
        <p v-if="estimate">{{ t('每日需求', 'Daily demand') }} (MiB) = {{ form.targets }} × ({{ form.fresh }} + {{ form.controls }} + {{ form.rechecks }}) × 96 × {{ form.bytes }} ÷ 1,048,576</p>
        <p class="ec-note">{{ t('同一探测计划，按 15 分钟一轮折算。启动占用为每轮次数 × 启动间隔 ÷ 900 秒，首末启动相差少一个间隔。', 'Assumes a common 15-minute schedule. Capacity used equals probes per round × start interval ÷ 900 s. The time from first to last start has one fewer interval.') }}</p>
        <p class="ec-note">{{ t('单次字节含收发两向。实际周期从上轮结束计时，冷启动、缺货补测和限速会改变总量。', 'Bytes include both directions. The interval starts after each round finishes. Warm-up, early refills and throttling change the actual total.') }}</p>
      </template>
      <template v-else-if="kind === 'inventory'">
        <p v-if="stock">{{ t('可发需求', 'Ready demand') }} = ⌈({{ form.rate }} × {{ form.wait }} ÷ 60 + {{ form.burst }}) × (1 + {{ form.margin }}%)⌉</p>
        <p v-if="stock">{{ t('占用与冷却', 'Held ports') }} = ⌈{{ form.rate }} × ({{ form.duration }} + 125) ÷ 60⌉</p>
        <p class="ec-note">{{ t('按单目标向上取整。补货空窗计至新端口可发，额外突发单独计入。持续峰值下的占用与 125 秒冷却另算。', 'Rounded up per target. The gap ends when new ports are ready. The burst is additional. Held ports assume sustained peak demand and a 125-second cooldown.') }}</p>
        <p class="ec-note">{{ t('库存下限会影响补货目标，实际可发量还受排除端口、复测通过率和过期限制。', 'The floor guides replenishment. Exclusions, failed rechecks and expiry can leave fewer ports available.') }}</p>
      </template>
      <template v-else>
        <p v-if="gain">{{ t('改善', 'Reduction') }} = ({{ form.control }} − {{ form.preferred }}) ÷ {{ form.control }} × 100%</p>
        <p v-if="gain && gain.total">{{ t('命中', 'Hit rate') }} = {{ form.issued }} ÷ ({{ form.issued }} + {{ form.empty }} + {{ form.inactive }}) × 100%</p>
        <p class="ec-note">{{ t('取同目标、同出口、同时段的配对均值。随机对照来自 TCP 探测。正式优选不含限量试用。', 'Use paired means for the same endpoint, WAN and time window. Random controls are TCP probes. Exclude pilot traffic.') }}</p>
        <p class="ec-note">{{ t('假定回退等同随机对照，每条新建折算为 RTT 差 × 命中率。仅估握手，不代表应用耗时。', 'Assuming fallbacks match the random control, savings per new flow equal the RTT difference × hit rate. This estimates handshake time only.') }}</p>
      </template>
    </div>
  </div>
</template>

<style scoped src="./tool.css"></style>
<style scoped>
.ec-content {
  display: grid;
  grid-template-columns: minmax(0, 1.22fr) minmax(0, 1fr);
  gap: var(--ec-pad);
  padding: var(--ec-pad);
}
.ec-fields {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  align-content: start;
  gap: 16px 12px;
}
.ec-fields label {
  display: flex;
  flex-direction: column;
  justify-content: end;
  min-width: 0;
  gap: 6px;
}
.ec-fields .ec-name { font-weight: 550; line-height: 1.45; font-size: 13px }
.ec-fields select,
.ec-number {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 44px;
  max-width: 100%;
  min-width: 0;
  gap: 5px;
  padding: 0 10px;
  border-radius: 8px;
  border: 1px solid color-mix(in srgb, var(--vp-c-text-2) 42%, var(--vp-c-divider));
  background: var(--vp-c-bg);
  font-size: 16px;
  color: var(--vp-c-text-1);
}
.ec-fields select { appearance: auto; padding-right: 2px; cursor: pointer }
.ec-number.has-error { border-color: var(--ec-caution) }
.ec-number:focus-within { outline: 3px solid var(--ec-accent); outline-offset: 2px }
.ec-number input {
  appearance: textfield;
  border: none;
  padding: 0;
  background: transparent;
  min-width: 0;
  width: 100%;
  height: 100%;
  outline: none;
  font: inherit;
  color: inherit;
}
.ec-tool .ec-number input:focus-visible { outline: none }
.ec-number input::-webkit-inner-spin-button,
.ec-number input::-webkit-outer-spin-button { appearance: none; margin: 0 }
.ec-number span { font-size: 13px; color: var(--vp-c-text-2); white-space: nowrap }
.ec-output {
  padding: 18px;
  border-radius: 12px;
  background: var(--vp-c-bg-soft);
  overflow-wrap: anywhere;
  font-size: 13px;
}
.ec-output span { font-weight: 550 }
.ec-output strong {
  display: block;
  margin-top: 4px;
  color: var(--ec-accent);
  font-size: clamp(25px, 4cqw, 34px);
  font-weight: 650;
  letter-spacing: -.02em;
  line-height: 1.3;
}
.ec-output strong.ec-warning { color: var(--ec-caution) }
.ec-output strong.ec-success { color: var(--ec-positive) }
.ec-output dl {
  display: grid;
  grid-template-columns: 1fr auto;
  align-items: baseline;
  gap: 7px 8px;
  border-top: 1px solid var(--vp-c-divider);
  margin: 14px 0 0;
  padding-top: 12px;
}
.ec-output dt { margin: 0; font-weight: 400; color: var(--vp-c-text-2) }
.ec-output dd { margin: 0; text-align: right; font-weight: 600 }
.ec-output p { margin-top: 10px; font-size: 13px }
.ec-math { padding: 0 var(--ec-pad) var(--ec-pad); overflow-wrap: anywhere }
.ec-math p + p { margin-top: 6px }
@container tool (max-width: 655px) {
  .ec-content { grid-template-columns: minmax(0, 1fr) }
  .ec-output { padding: 16px }
}
@container tool (min-width: 460px) and (max-width: 655px) {
  .ec-fields { grid-template-columns: repeat(3, minmax(0, 1fr)) }
}
@container tool (max-width: 370px) {
  .ec-fields { gap: 12px 8px }
  .ec-number, .ec-fields select { padding-left: 8px; font-size: 16px }
  .ec-fields select { padding-right: 0 }
  .ec-output { padding: 14px }
}
@container tool (max-width: 285px) {
  .ec-fields { grid-template-columns: minmax(0, 1fr) }
}
</style>
