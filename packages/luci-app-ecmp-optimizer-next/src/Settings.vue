<script setup>
import { computed, h } from 'vue'
import { Settings2, RadioTower, Network, ShieldCheck, Database, Wrench } from 'lucide-vue-next'
import { Storage } from './kit'
import { s, settingsNames, locked, num, statusText, widgets } from './store'
import { excludeError, dnsLocked, command, canCommand, saveDraft, openVersions } from './config'

const icons = [Settings2, RadioTower, Network, ShieldCheck, Database, Wrench]
const sectionKeys = { 0: ['service', 'stock', 'dns'], 2: ['exclude'] }
const changed = (i) => sectionKeys[i]?.some((key) => s.conf[key] !== s.settings[key])
const opts = computed(() => settingsNames.map((name, i) => ({
  label: name + (changed(i) ? ' •' : ''),
  key: i,
  value: i,
  icon: () => h(icons[i], { size: 17 }),
})))
const snap = computed(() => s.snapshot || {})
const info = computed(() => {
  const { policy = {}, core, api, compatible } = snap.value
  return [
    [
      ['转发范围', '本机及下游'],
      ['线路匹配', '实际出口设备'],
      ['默认端口', 'TCP 443'],
      ['低收益目标', '持续优选'],
    ],
    policy.probe,
    policy.ports,
    policy.limits,
    policy.storage,
    [
      ['核心服务', statusText.value],
      ['核心版本', core || '—'],
      ['接口版本', num(api)],
      ['兼容状态', compatible && api === 1 ? '兼容' : '只读'],
      ['安装来源', '本地安装包'],
      ['外部通知', '未接入'],
    ],
  ][s.sub] || []
})
const values = computed(() => {
  const status = snap.value.status || {}
  if (s.sub === 1) return [
    ['探测速率', widgets.fmt(snap.value.probe_rate ?? status.probe_rate, 2, ' 次/秒')],
    ['探测间隔', widgets.fmt(status.probe_spacing_ms, 0, ' ms')],
    ['并发上限', num(status.probe_limit)],
    ...(s.expert ? [
      ['累计探测', num(status.probe_starts)],
      ['并发峰值', num(status.peak_inflight)],
      ['RTT 样本上限', num(status.rtt_window)],
    ] : []),
  ]
  const sys = status.system
  const reason = status.guard || sys?.Pressure
  return [
    ['保护状态', status.guard ? '已暂停' : !sys ? '—' : sys.Reduced ? '降速中' : '正常'],
    ['资源压力', widgets.reason(reason)],
    ...(s.expert ? [
      ['核心 CPU', widgets.fmt(sys?.CPU, 2, '%')],
      ['辅助 CPU', widgets.fmt(sys?.HelperCPU, 2, '%')],
      ['连接跟踪上限', num(sys?.Limit)],
    ] : []),
  ]
})
function revert() {
  if (locked.value) return
  for (const key of sectionKeys[s.sub]) s.conf[key] = s.settings[key]
  saveDraft(true)
}
</script>

<template>
  <div class="row between">
    <h2>全局设置</h2>
    <Seg
      :options="['标准', '专家']"
      label="显示模式"
      :model-value="s.expert ? '专家' : '标准'"
      @update:model-value="(v) => (s.expert = v === '专家')"
    />
  </div>
  <div class="settings" :class="{ side: s.width > 1050 }">
    <n-menu v-if="s.width > 1050" class="panel" v-model:value="s.sub" :options="opts" />
    <Pick v-else-if="s.width < 700" label="设置分组" v-model="s.sub" :options="opts" />
    <div v-else class="subnav">
      <button v-for="(op, i) in opts" :key="i" :class="{ on: s.sub === i }" @click="s.sub = i">
        {{ op.label }}
      </button>
    </div>
    <div class="two" :class="{ one: s.width < 700 }">
      <div class="panel stack">
        <h3>{{ settingsNames[s.sub] }}</h3>
        <n-form v-if="s.sub === 0" label-placement="top" @submit.prevent>
          <n-form-item label="核心服务">
            <Pick v-model="s.conf.service" label="核心服务" :disabled="locked" :options="['启用', '停用']" />
          </n-form-item>
          <n-form-item label="默认库存下限">
            <Pick v-model="s.conf.stock" label="默认库存下限" :disabled="locked" :options="['32', '64', '128']" />
          </n-form-item>
          <n-form-item label="地址检查间隔（分钟）">
            <Pick v-model="s.conf.dns" label="地址检查间隔" :disabled="dnsLocked" :options="['15', '30', '60']" />
          </n-form-item>
        </n-form>
        <Pairs v-if="s.sub === 1 || s.sub === 3" :items="values" />
        <n-form-item
          v-if="s.sub === 2"
          label="全局优选端口排除"
          :validation-status="excludeError ? 'error' : undefined"
          :feedback="excludeError"
        >
          <n-input
            v-model:value="s.conf.exclude"
            :disabled="locked"
            :input-props="{ 'aria-label': '全局优选端口排除' }"
            placeholder="单端口或区间，逗号分隔"
          />
        </n-form-item>
        <div class="row" v-if="sectionKeys[s.sub]">
          <n-button :disabled="locked || !changed(s.sub)" @click="revert">重置本组</n-button>
        </div>
        <Storage v-if="s.sub === 4" />
        <template v-if="s.sub === 5">
          <n-button :disabled="locked" @click="openVersions">历史配置</n-button>
          <n-divider />
          <b class="bad">服务操作</b>
          <div class="row">
            <n-button :disabled="!canCommand()" @click="command('重启')">重启</n-button>
            <n-button :disabled="!canCommand()" secondary type="error" @click="command('清空历史')">
              清空历史
            </n-button>
          </div>
        </template>
      </div>
      <div class="panel">
        <h3>{{ ['匹配范围', '采样规则', '端口范围', '保护阈值', '保留周期', '版本管理'][s.sub] }}</h3>
        <Pairs v-if="info.length" :items="info" />
        <n-empty v-else description="暂无参数" />
      </div>
    </div>
  </div>
</template>
