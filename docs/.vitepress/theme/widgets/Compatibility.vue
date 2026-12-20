<script setup>
import { computed, ref } from 'vue'
import { CircleCheck, CircleAlert, Download } from '@lucide/vue'

const props = defineProps({ zh:Boolean })
const t = (en, cn) => props.zh ? cn : en
const firmware = ref('OpenWrt')
const family = ref('25.12')
const arch = ref('x86_64')
const versions = {
  OpenWrt: { '25.12':'25.12.7', '24.10':'24.10.8' },
  ImmortalWrt: { '25.12':'25.12.2', '24.10':'24.10.7' }
}
const architectures = ['x86_64','aarch64_generic','aarch64_cortex-a53','aarch64_cortex-a72','aarch64_cortex-a76']
const verified = computed(() => versions[firmware.value]?.[family.value])
const available = computed(() => verified.value && arch.value === 'x86_64')
const result = computed(() => {
  if (firmware.value === 'other' || family.value === 'other')
    return [t('Unsupported','不支持'), t('The v1.0.0 installer accepts only the two listed systems and release families.', 'v1.0.0 安装器只接受列出的两个系统及对应版本系列。')]
  if (!verified.value || arch.value === 'other')
    return [t('Unverified','未验证'), t('There is no verified kit for this combination. Do not install an x86_64 package by analogy.', '此组合没有验证过的套件。请勿套用 x86_64 安装包。')]
  const release = firmware.value + ' ' + verified.value + ' · ' + arch.value
  if (!available.value)
    return [t('QEMU verified · unpublished','仿真已验证 · 未发布'), release + t(' passed isolated ARM64 tests. Physical devices and performance are unverified.', ' 通过 ARM64 隔离测试，实板与性能尚未验证。')]
  return [t('Verified in a VM','虚拟机已验证'), release + ' · ' + (family.value === '25.12' ? 'APK' : 'IPK') +
    t('. Confirm the kernel and package feeds for other patch levels.', '。其他补丁版本需另核对内核及软件源。')]
})
</script>
<template>
  <div class="compat">
    <div class="pick">
      <label>{{ t('Firmware','系统') }}
        <select v-model="firmware"><option>OpenWrt</option><option>ImmortalWrt</option><option value="other">{{ t('Other','其他') }}</option></select>
      </label>
      <label>{{ t('Release family','版本系列') }}
        <select v-model="family"><option>25.12</option><option>24.10</option><option>SNAPSHOT</option><option value="other">{{ t('Other','其他') }}</option></select>
      </label>
      <label>{{ t('Package architecture','软件包架构') }}
        <select v-model="arch"><option v-for="a in architectures" :key="a">{{ a }}</option><option value="other">{{t('Other','其他')}}</option></select>
      </label>
    </div>
    <div class="outcome" role="status">
      <component :is="available ? CircleCheck : CircleAlert" :size="20" :class="{ good:available }"/>
      <div><strong>{{ result[0] }}</strong><p>{{result[1]}}</p></div>
      <a v-if="available" :href="zh?'/zh/download':'/en/download'"><Download :size="15"/>{{ t('Download','下载') }}</a>
    </div>
  </div>
</template>
<style scoped>
.compat{padding:20px;border:1px solid var(--line);border-radius:15px;background:var(--soft)}
.pick{display:grid;grid-template-columns:1fr .9fr 1.34fr;gap:12px}
label{display:grid;gap:6px;color:var(--muted);font-size:13px;font-weight:550;min-width:0}
select{max-width:100%;width:100%;min-width:0;border:1px solid var(--line);border-radius:8px;padding:10px;font-size:14px;line-height:1.45;background:var(--surface);color:var(--ink);min-height:44px}
.outcome{display:flex;align-items:flex-start;gap:11px;margin-top:17px;border-top:1px solid var(--line);padding-top:17px;font-size:14px}
.outcome>svg{color:var(--warning);margin-top:2px}
.outcome>.good{color:var(--success)}
.outcome div{flex:1;min-width:0;overflow-wrap:anywhere}
.outcome p{color:var(--muted);margin-top:4px}
.outcome a{display:inline-flex;align-items:center;gap:6px;color:var(--blue);font-weight:550;padding:3px}
@media(max-width:740px){.pick{grid-template-columns:1fr 1fr}.pick label:last-child{grid-column:1/-1}.compat{padding:14px}.outcome{flex-wrap:wrap}.outcome a{margin-left:auto}}
</style>
