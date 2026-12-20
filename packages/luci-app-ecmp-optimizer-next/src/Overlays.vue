<script setup>
import { computed, ref, watch } from 'vue'
import { ArrowDown, ArrowUp } from 'lucide-vue-next'
import {
  s, lines, periods, prefs, locked, columns, options, stats, widgets, isActive, readRows, wanKey,
} from './store'
import {
  activeAction, addressSelection, canCommand, changeDetail, changes, chooseAddress, confirmApply,
  defaultLine, discardDraft, dismiss, dnsLocked, dnsRecord, dnsStatus, execute, importDraft, importRows,
  leaveEditor, lineOptions, openAddress, previewChanges, problem, resolveAddress, resolving, restoreVersion,
} from './config'
import { download, exportRows } from './export'
import Trend from './Trend.vue'
import { formatVal } from './metrics'

const bulk = ref('')
const wan = ref('')
const format = ref('CSV')
const range = ref(2)
const group = ref('按目标')
const which = ref(-1)
const step = ref(0)
const kind = ref('收益对照')
const redact = ref(true)
const fields = ref([])
const order = ref([])
const checked = ref([])
const exporting = ref(false)
const exportError = ref('')
const intervals = [
  { value: 0, label: '全时段' }, { value: 900, label: '15 分钟' }, { value: 3600, label: '1 小时' },
  { value: 21600, label: '6 小时' }, { value: 86400, label: '1 天' },
]
let exportId = 0

watch(() => s.modal, (modal) => {
  exportId++
  exporting.value = false
  exportError.value = ''
  if (modal === '批量导入') {
    bulk.value = ''
    wan.value = defaultLine()
  } else if (modal === '导出数据') {
    wan.value = s.page === 3 ? '全部线路' : s.wan
    range.value = s.period
    which.value = s.page === 1 ? s.filter : -1
    kind.value = s.page === 3 ? '探测开销' : '收益对照'
    step.value = 0
    redact.value = true
    fields.value = ['收益', '样本', '发放']
  } else if (modal === '列设置') {
    order.value = [...prefs.cols, ...columns.map((_, i) => i).filter((i) => !prefs.cols.includes(i))]
    checked.value = [...prefs.cols]
  }
})
watch(bulk, (text) => {
  if (s.modal === '批量导入') s.inputDirty = !!text.trim()
}, { flush: 'sync' })

const choice = computed(() => s.chart?.spec)
const staged = computed(() => importRows(bulk.value, wan.value))
const subset = computed(() => s.saved.filter((t) => wan.value === '全部线路' || wan.value === t.wan))
const addresses = computed(() => {
  if (s.modal !== '待核对地址')
    return s.draft.filter((t) => t.domain && (s.wan === '全部线路' || s.wan === t.wan))
  const issues = ['changed', 'multiple', 'failed', 'invalid', 'conflict']
  return s.saved.filter((t) => issues.includes(dnsRecord(t)?.issue)).map((t) => {
    const draft = s.draft.find((v) => v.id === t.id)
    return draft && dnsRecord(draft) ? draft : { ...t, changed: true }
  })
})
const differences = computed(() => s.modal === '变更预览' ? previewChanges.value : changes.value)
const risky = computed(() => differences.value.some((x) => x.field === 'delete' || x.field === 'enabled' && !x.after))
const stopping = computed(() => differences.value.some((x) => x.target === 'main' && x.field === 'enabled' && !x.after))
const costs = computed(() => kind.value === '探测开销')
const confirmDanger = computed(() => ['停用', '删除', '清空历史', '重启', '重学'].includes(activeAction.value?.label))

function resetColumns() {
  order.value = columns.map((_, i) => i)
  checked.value = [...order.value]
}
function saveColumns() {
  prefs.cols = order.value.filter((i) => checked.value.includes(i))
  dismiss()
}
function swap(i, j) {
  const a = order.value
  ;[a[i], a[j]] = [a[j], a[i]]
}

async function exportData() {
  if (exporting.value || !s.snapshot.now || (!costs.value && !fields.value.length)) return
  const id = ++exportId
  const snapshot = s.snapshot
  const query = stats.range(snapshot.now, range.value)
  if (step.value) query.step = step.value
  const args = { ...query, kind: 'target' }
  if (wan.value !== '全部线路') args.wan = wanKey(wan.value)
  if (which.value !== -1) args.target = which.value
  const selection = {
    fields: fields.value, redact: redact.value, byTarget: group.value === '按目标',
    byTime: !!step.value, costs: costs.value,
  }
  const file = format.value
  const weights = options.value
  exporting.value = true
  exportError.value = ''
  try {
    const rows = await readRows('history', args)
    if (!isActive() || s.modal !== '导出数据' || id !== exportId) return
    if (!rows.length) throw new Error('没有匹配数据')
    download(exportRows(rows, query, selection, snapshot, stats, weights), file)
    dismiss()
  } catch (e) {
    if (isActive() && id === exportId) exportError.value = e.message
  } finally {
    if (isActive() && id === exportId) exporting.value = false
  }
}

function close() {
  if (s.modal === '批量导入' && s.inputDirty && !window.confirm('放弃未导入的内容？')) return
  dismiss()
}
</script>

<template>
  <n-modal
    to="#ecmp-next"
    :show="!!s.modal"
    @update:show="(v) => !v && close()"
    preset="card"
    :title="s.modal"
    :style="{ width: s.modal === '放大图表' ? '94vw' : 'min(620px,94vw)' }"
    class="dialog"
    :closable="!s.busy"
    :close-on-esc="!s.busy"
    :mask-closable="!s.busy"
    :auto-focus="false"
  >
    <div class="stack">
      <template v-if="s.modal === '统计口径'">
        <Pairs :items="[
          ['业务收益', '真实优选握手与同期随机对照'],
          ['探测收益', '同端口独立复测与同期随机对照'],
          ['降幅', '（随机 RTT − 优选 RTT）÷ 随机 RTT'],
          ['优选 RTT', '真实优选业务握手（ms）'],
          ['优选命中率', '正式发放 ÷（正式发放＋缺货＋未激活）'],
          ['正式发放', '发放总数扣除受控验证'],
          ['分组', '按目标、出口及地址分时配对'],
          ['统计范围', '连接和库存取快照，今日值按设备本地日'],
          ['缺样', '无有效样本或无法合并时留空'],
        ]" />
        <small>业务收益为同期估计，回退连接不计入对照。</small>
      </template>

      <template v-if="s.modal === '列设置'">
        <div v-for="(i, k) in order" :key="i" class="row between">
          <n-checkbox
            :disabled="i === 0"
            :checked="checked.includes(i)"
            @update:checked="(v) => (checked = v ? [...checked, i] : checked.filter((x) => x !== i))"
          >{{ columns[i] }}</n-checkbox>
          <div class="row tight">
            <IconBtn :icon="ArrowUp" :disabled="k < 2" label="上移" @click="swap(k, k - 1)" />
            <IconBtn :icon="ArrowDown" label="下移" :disabled="!k || k === order.length - 1" @click="swap(k, k + 1)" />
          </div>
        </div>
        <div class="row end">
          <n-button @click="resetColumns">重置</n-button>
          <n-button type="primary" @click="saveColumns">保存</n-button>
        </div>
      </template>

      <Trend v-if="s.modal === '放大图表'" v-bind="s.chart" big solo />
      <Matrix
        v-if="s.modal === '图表数据' && choice"
        :headers="[choice.title, ...choice.seq.map((k) => k.name)]"
        :rows="(choice.labels || choice.x).map((label, i) => [label, ...choice.seq.map((a) => formatVal(a.values[i], a.unit))])"
        :pages="10"
      />

      <template v-if="s.modal === '导出数据'">
        <div class="two formset">
          <label>格式<Pick v-model="format" label="格式" :disabled="exporting" :options="['CSV', 'JSON']" /></label>
          <label>数据<Pick v-model="kind" label="数据" :disabled="exporting" :options="['收益对照', '探测开销']" /></label>
          <label>时间<Pick v-model="range" label="时间" :disabled="exporting" :options="periods" :index="true" /></label>
          <label>时间粒度<Pick v-model="step" label="时间粒度" :disabled="exporting" :options="intervals" /></label>
          <label>线路<Pick
            v-model="wan" label="线路" :disabled="exporting" :options="['全部线路', ...lines]"
            @update:model-value="which = -1"
          /></label>
          <label>目标<Pick
            v-model="which" label="目标" :filterable="true" :disabled="exporting"
            :options="[{ label: '全部目标', value: -1 }, ...subset.map((t) => ({ label: t.name, value: t.id }))]"
          /></label>
          <label>分组<Pick v-model="group" label="分组" :disabled="exporting" :options="['按目标', '按线路']" /></label>
        </div>
        <div class="row wraprow">
          <n-checkbox
            v-for="f in ['收益', '样本', '发放']"
            :key="f"
            :checked="fields.includes(f)"
            :disabled="costs || exporting"
            @update:checked="(on) => (fields = on ? [...fields, f] : fields.filter((x) => x !== f))"
          >{{ f }}</n-checkbox>
          <n-checkbox v-model:checked="redact" :disabled="exporting">隐藏出口 IP</n-checkbox>
        </div>
        <n-alert v-if="exportError" type="error">{{ exportError }}</n-alert>
        <div class="row end">
          <n-button @click="dismiss">取消</n-button>
          <n-button
            type="primary" :loading="exporting"
            :disabled="!s.snapshot.now || (!costs && !fields.length)"
            @click="exportData"
          >导出</n-button>
        </div>
      </template>

      <template v-if="s.modal === '批量导入'">
        <div class="row">出口线路<Pick v-model="wan" label="出口线路" :options="lineOptions" :disabled="locked" /></div>
        <n-input
          v-model:value="bulk"
          type="textarea"
          :disabled="locked"
          :input-props="{ 'aria-label': '每行一个目标', spellcheck: false }"
          :placeholder="'域名:端口\n域名:端口@固定地址\nIPv4:端口'"
          :rows="5"
        />
        <Matrix
          v-if="staged.length"
          :headers="['行', '目标', '校验']"
          :rows="staged.map((a) => [a.index, a.raw, a.error || (a.t.dns === 'fixed' ? '固定 IP' : '变更提醒')])"
          :pages="10"
        />
        <div class="row end">
          <n-button @click="close">取消</n-button>
          <n-button
            :disabled="locked || !staged.length || staged.some((a) => a.error)"
            type="primary"
            @click="importDraft(staged)"
          >加入草稿</n-button>
        </div>
      </template>

      <template v-if="s.modal === '地址检查' || s.modal === '待核对地址'">
        <n-empty v-if="!addresses.length" description="暂无域名目标" />
        <div v-for="row in addresses" :key="row.id" class="row between wraprow">
          <div style="min-width: 0; overflow-wrap: anywhere">
            <b>{{ row.domain }}</b>
            <div><small>{{ row.wan }} · {{ row.ip || '待解析' }} · {{ row.dns }}</small></div>
            <small v-if="dnsRecord(row)?.at">{{ widgets.stamp(dnsRecord(row).at) }}</small>
          </div>
          <div class="row">
            <span>{{ dnsStatus(row) }}</span>
            <small v-if="row.changed">草稿已改</small>
            <n-button v-else-if="row.raw.dns !== 'fixed'" size="small" @click="openAddress(row)">查看</n-button>
          </div>
        </div>
      </template>

      <template v-if="(s.modal === '地址变更' || s.modal === '选择地址') && addressSelection">
        <Pairs :items="[
          ['域名', addressSelection.row.domain],
          ['当前地址', addressSelection.row.ip || '待解析'],
          ...(addressSelection.at ? [['最近检查', widgets.stamp(addressSelection.at)]] : []),
        ]" />
        <n-alert v-if="addressSelection.error" type="error">{{ addressSelection.error }}</n-alert>
        <n-empty v-else-if="!addressSelection.choices.length" description="暂无有效解析结果" />
        <div v-for="item in addressSelection.choices" :key="item.address" class="row between wraprow">
          <b>{{ item.address }}</b>
          <small v-if="item.error" class="bad">{{ item.error }}</small>
          <n-button
            :disabled="locked || resolving || !!item.error || item.address === addressSelection.row.ip"
            @click="chooseAddress(item)"
          >{{ item.address === addressSelection.row.ip ? '当前' : s.editor ? '选择' : '加入草稿' }}</n-button>
        </div>
        <div class="row end">
          <n-button @click="dismiss">关闭</n-button>
          <n-button
            v-if="!s.editor" :disabled="dnsLocked" :loading="resolving" type="primary" @click="resolveAddress"
          >解析</n-button>
        </div>
      </template>

      <template v-if="s.modal === '变更预览' || s.modal === '草稿详情'">
        <n-alert v-if="s.conflict" type="warning">配置已更新，草稿待核对</n-alert>
        <n-alert v-if="stopping" type="warning">停止服务仍保留回退规则，停用目标后恢复原 NAT。</n-alert>
        <n-empty v-if="!differences.length" description="没有新更改" />
        <div v-for="(entry, i) in differences.map(changeDetail)" :key="i" class="panel">
          <b style="overflow-wrap: anywhere">{{ entry.title }}</b>
          <Pairs :items="entry.items" />
        </div>
        <div class="row between">
          <small>{{ differences.length }} 项变更</small>
          <div class="row">
            <n-button :disabled="s.busy" @click="dismiss">{{ s.modal === '变更预览' ? '取消' : '关闭' }}</n-button>
            <n-button
              v-if="s.modal === '变更预览'" :disabled="locked || !differences.length"
              :loading="s.busy" :type="risky ? 'error' : 'primary'" @click="confirmApply"
            >确认应用</n-button>
          </div>
        </div>
      </template>

      <template v-if="activeAction">
        <b style="overflow-wrap: anywhere">
          {{ activeAction.name }}{{ activeAction.port ? ' · ' + activeAction.port : '' }} · {{ activeAction.label }}
        </b>
        <span>{{ activeAction.explanation }}</span>
        <small>{{ activeAction.ids ? '已建立连接保持原映射。' : '立即执行，不随草稿撤销。' }}</small>
        <div class="row end">
          <n-button :disabled="s.busy" @click="dismiss">取消</n-button>
          <n-button
            :key="s.modal"
            :disabled="activeAction.ids ? locked : !canCommand(activeAction.id)" :loading="s.busy"
            :type="confirmDanger ? 'error' : 'primary'" @click="execute"
          >{{ activeAction.ids ? '加入草稿' : activeAction.final ? '确认' : '继续' }}</n-button>
        </div>
      </template>

      <template v-if="s.modal === '重置草稿' || s.modal === '放弃编辑'">
        <span>{{ s.modal === '重置草稿' ? '清除全部未应用的更改？' : '放弃未保存的输入？' }}</span>
        <div class="row end">
          <n-button @click="dismiss">取消</n-button>
          <n-button type="error" @click="s.modal === '重置草稿' ? discardDraft() : (leaveEditor(), dismiss())">放弃</n-button>
        </div>
      </template>

      <template v-if="s.modal === '历史配置'">
        <small v-if="changes.length">请先处理当前草稿</small>
        <small v-if="s.busy && !s.versions.length">正在读取</small>
        <n-empty v-else-if="!s.versions.length" description="暂无历史配置" />
        <div class="row between" v-for="v in s.versions" :key="v.id">
          {{ widgets.stamp(v.at) }} · {{ v.count }} 个目标
          <n-button :disabled="locked || !!changes.length" @click="restoreVersion(v)">回滚</n-button>
        </div>
      </template>

      <n-alert v-if="s.modal === '操作失败'" type="error">{{ problem }}</n-alert>
    </div>
  </n-modal>
</template>
