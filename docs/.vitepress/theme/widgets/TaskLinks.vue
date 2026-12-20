<script setup>
import { ClipboardCheck, CircleCheck, ArrowRight, Settings2, ChartNoAxesCombined, LifeBuoy, Download } from '@lucide/vue'
defineProps({ zh: Boolean })
const steps = [
  ['start/preflight', ClipboardCheck, 'Check your setup', '安装前检查', 'Check the router, WAN and service.', '核对设备、线路与业务'],
  ['install', Download, 'Install', '安装套件', 'Verify the kit for your firmware.', '按固件校验签名和套件'],
  ['start/first-target', Settings2, 'Add a target', '配置目标', 'Start in observation mode.', '开启观察，等待复测'],
  ['start/verify', CircleCheck, 'Open a new connection', '新建连接', 'Check that it got a preferred port.', '检查新连接是否命中'],
  ['evaluation/metrics', ChartNoAxesCombined, 'Measure the gain', '核对收益', 'Compare paired RTT samples.', '对比同期握手与回退'],
  ['troubleshooting/hits', LifeBuoy, 'Troubleshoot', '排查问题', 'Find the cause of missed allocations.', '检查出口、库存和端口']
]
</script>
<template>
  <nav class="steps" :aria-label="zh ? '使用步骤' : 'First setup'">
    <a v-for="[slug,icon,en,cn,summary,note] in steps" :key="slug" :href="(zh?'/zh/':'/en/')+slug">
      <component :is="icon" :size="21"/><strong>{{ zh ? cn : en }}</strong><span>{{ zh ? note : summary }}</span><ArrowRight :size="16"/>
    </a>
  </nav>
</template>
<style scoped>
.steps{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,255px),1fr));gap:14px;margin:26px 0 0}
a{display:grid;grid-template-columns:auto 1fr auto;gap:8px 14px;align-items:center;border:1px solid var(--line);border-radius:14px;padding:21px 20px;color:var(--ink)}
a:hover{border-color:var(--blue);background:var(--tint)}
a svg:first-child{color:var(--blue)}
span{grid-column:2/-1;font-size:14px;color:var(--muted);line-height:1.55}
svg:last-child{grid-row:1;grid-column:3;color:var(--muted)}
strong{font-weight:620;font-size:16px}
@media(min-width:1040px){:global(.home) .steps{grid-template-columns:repeat(3,1fr)}}
</style>
