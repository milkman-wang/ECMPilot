<script setup>
import { computed, ref, nextTick, watch } from 'vue'
import {
  s, locked, dns, dnsLocked, lineOptions, stateOptions,
  editorErrors, lookupEditor, resolving, saveEditor,
} from './store'

defineProps({ mobile: Boolean })
const form = ref(null)
const groups = computed(() => [
  {
    label: '目标信息',
    fields: [
      ['name', '目标名称'],
      ['wan', '出口线路', lineOptions.value],
      ['domain', '域名'],
      ['port', '目标端口 · TCP'],
      ['dns', '地址策略', dns],
      ['ip', '目标 IPv4'],
    ],
  },
  {
    label: '优选策略',
    fields: [
      ['state', '运行方式', stateOptions.value],
      ['method', '筛选策略', ['自动', '百分位']],
      ['stock', '库存下限', [{ value: 0, label: '继承' }, 32, 64, 128]],
      ['omit', '普通端口排除'],
    ],
  },
  {
    label: '更多设置',
    fields: [['region', '地区'], ['tag', '标签'], ['note', '备注']],
  },
])
const placeholders = {
  domain: 'example.com',
  omit: '单端口或区间',
  tag: '逗号分隔',
}
const policy = computed(() => {
  if (s.editor.dns === '固定 IP') return '固定地址，不自动更新'
  if (s.editor.dns === '自动更新') return '连续两次一致后更新，多地址需确认'
  return '每 ' + s.conf.dns + ' 分钟检查，仅提醒变更'
})

watch(() => Object.values(editorErrors.value).some(Boolean), async (hasError) => {
  if (!hasError) return
  await nextTick()
  form.value?.querySelector('.problem input, .problem [tabindex="0"]')?.focus()
}, { immediate: true })
</script>

<template>
  <section class="panel" ref="form">
    <n-alert v-if="locked" type="warning">
      {{ s.conflict ? '配置已变更，保留当前输入' : '当前只读' }}
    </n-alert>
    <n-form
      label-placement="top"
      :show-require-mark="false"
      :disabled="locked"
      class="edit-form"
      @submit.prevent="!locked && !resolving && saveEditor()"
    >
      <div v-for="group in groups" :key="group.label">
        <h3>{{ group.label }}</h3>
        <div class="two" :class="{ one: mobile }">
          <n-form-item
            v-for="[key, label, options] in group.fields"
            :key="key"
            :label="label"
            :class="{ problem: !!editorErrors[key], 'full-field': key === 'note' }"
            :validation-status="editorErrors[key] ? 'error' : undefined"
            :feedback="editorErrors[key]"
          >
            <Pick
              v-if="options"
              v-model="s.editor[key]"
              :label="label"
              :options="options"
              :disabled="locked"
            />
            <n-input-number
              v-else-if="key === 'port'"
              v-model:value="s.editor.port"
              :show-button="false"
              :input-props="{ 'aria-label': label, inputmode: 'numeric' }"
              class="fill"
            />
            <div v-else class="row fill">
              <n-input
                v-model:value="s.editor[key]"
                :input-props="{ 'aria-label': label, 'aria-invalid': !!editorErrors[key] }"
                :placeholder="key === 'ip' ? (s.editor.dns === '固定 IP' ? '公网 IPv4' : '按域名解析') : placeholders[key] || '选填'"
                :readonly="key === 'ip' && s.editor.dns !== '固定 IP'"
              />
              <n-button
                v-if="key === 'ip'"
                :disabled="dnsLocked"
                :loading="resolving"
                @click="lookupEditor()"
              >解析</n-button>
            </div>
          </n-form-item>
        </div>
        <small v-if="group.label === '目标信息'">{{ policy }}</small>
      </div>
    </n-form>
  </section>
</template>
