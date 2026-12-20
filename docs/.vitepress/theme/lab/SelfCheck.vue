<script setup lang="ts">
import { computed, reactive, useId } from 'vue'

const props = defineProps<{ zh: boolean }>()
const t = (zh: string, en: string) => props.zh ? zh : en
const id = useId()
const questions = computed(() => [
  { key: 'protocol', label: t('业务协议', 'Traffic'),
    options: ['IPv4 TCP', 'UDP / QUIC', 'IPv6'] },
  { key: 'remote', label: t('目标地址与端口', 'Remote IP and port'),
    options: [t('固定', 'Fixed'), t('域名可核对', 'DNS, verifiable'), t('无法固定', 'Unstable')] },
  { key: 'wan', label: t('出口线路', 'WAN selection'),
    options: [t('已确定', 'Known'), t('待核实', 'Unsure'), t('无法固定', 'Cannot pin')] },
  { key: 'consent', label: t('TCP 探测许可', 'TCP probe permission'),
    options: [t('已许可', 'Allowed'), t('待确认', 'Pending'), t('不允许', 'Prohibited')] },
  { key: 'nat', label: t('上级 NAT', 'Upstream NAT'),
    options: [t('无或保留端口', 'None / same port'), t('不确定', 'Unsure'), t('改写端口', 'Rewrites ports')] },
  { key: 'frequency', label: t('新建连接', 'New connections'),
    options: [t('经常新建', 'Frequent'), t('偶尔新建', 'Occasional'), t('长期复用', 'Long-lived')] },
])
const answers = reactive<Record<string, number>>({})
const answered = computed(() => Object.keys(answers).length)
function reset() {
  for (const name of Object.keys(answers)) delete answers[name]
}
const result = computed(() => {
  if (answered.value < questions.value.length) return null
  const { protocol, remote, wan, consent, nat, frequency } = answers
  const blocked: string[] = []
  if (protocol !== 0) blocked.push(t('仅支持 IPv4 TCP。', 'Only IPv4 TCP is supported.'))
  if (remote === 2) blocked.push(t('需明确目标 IPv4 和端口。', 'A fixed IPv4 address and port are required.'))
  if (wan === 2) blocked.push(t('需先确定出口线路。', 'Pin the outbound WAN first.'))
  if (consent === 2) blocked.push(t('未经许可，禁止探测。', 'Do not probe without permission.'))
  if (blocked.length) return { label: t('暂不支持', 'Unsupported'), tone: 'ec-warning', reasons: blocked }

  const verify: string[] = []
  if (consent !== 0) verify.push(t('取得明确许可前保持停用。', 'Keep probing disabled until permission is confirmed.'))
  if (remote !== 0) verify.push(t('核对当前 IPv4 与变更通知。', 'Check the current IPv4 address and DNS change notices.'))
  if (wan !== 0) verify.push(t('核对实际出口与分流规则。', 'Confirm the actual WAN and routing policy.'))
  if (nat !== 0) verify.push(t('核对服务端看到的源端口。', 'Compare source ports at the server.'))
  const low = t('仅新建连接可用优选端口，已有连接保持原映射。', 'Only new connections can use selected ports. Open sessions keep their mapping.')
  if (verify.length) {
    if (frequency !== 0) verify.push(low)
    return { label: t('建议验证', 'Verify first'), tone: 'ec-warning', reasons: verify }
  }
  if (frequency !== 0) return { label: t('收益有限', 'Limited benefit'), tone: '', reasons: [low] }
  return {
    label: t('推荐', 'Recommended'), tone: 'ec-success',
    reasons: [t('先观察一个目标的 RTT 分布与复测保持率，再用新连接核对实际收益。', 'Start with one target in observe mode. Review RTT and recheck retention, then measure gains on new connections.')],
  }
})
</script>

<template>
  <div class="ec-tool ec-check">
    <div class="ec-toolbar">
      <span>
        <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24">
          <path d="M12 2 4 5v6c0 5 3 9 8 11 5-2 8-6 8-11V5Z"/>
          <path d="m8.5 12 2.5 2.5 5-5"/>
        </svg>
        {{ t('本地自检', 'Local check') }} · {{ answered }} / {{ questions.length }}
      </span>
      <button type="button" class="ec-reset" @click="reset">{{ t('重置', 'Reset') }}</button>
    </div>
    <div class="ec-progress" aria-hidden="true"><span :style="{width: (100 * answered / questions.length) + '%'}"/></div>
    <div class="ec-questions">
      <div v-for="question in questions" :key="question.key" class="ec-question"
        role="group" :aria-labelledby="id + '-' + question.key">
        <div :id="id + '-' + question.key" class="ec-label">{{ question.label }}</div>
        <div class="ec-options">
          <label v-for="(choice, index) in question.options" :key="index">
            <input v-model="answers[question.key]" type="radio" :name="id + '-' + question.key" :value="index"/>
            <span>{{ choice }}</span>
          </label>
        </div>
      </div>
    </div>
    <div class="ec-verdict" role="status" aria-atomic="true">
      <template v-if="result">
        <strong :class="result.tone">{{ result.label }}</strong>
        <p v-for="reason in result.reasons" :key="reason">{{ reason }}</p>
      </template>
      <p v-else class="ec-note">{{ t('仅在本页判断，不上传、不发起探测。', 'Answers stay on this page. No probes are sent.') }}</p>
    </div>
  </div>
</template>

<style scoped src="./tool.css"></style>
<style scoped>
.ec-check .ec-toolbar { border: none }
.ec-progress { height: 3px; background: var(--vp-c-divider) }
.ec-progress span { display: block; height: 100%; background: var(--ec-accent) }
.ec-questions { padding: 4px var(--ec-pad) }
.ec-question {
  display: grid;
  grid-template-columns: minmax(128px, 24%) minmax(0, 1fr);
  gap: 12px;
  padding: 12px 0;
  align-items: center;
}
.ec-question + .ec-question { border-top: 1px solid var(--vp-c-divider) }
.ec-label { font-weight: 550 }
.ec-options { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px }
.ec-options label { position: relative; display: flex; min-width: 0; cursor: pointer; touch-action: manipulation }
.ec-options input { position: absolute; width: 1px; height: 1px; left: 50%; top: 50%; opacity: 0 }
.ec-options span {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 44px;
  width: 100%;
  padding: 6px;
  font-size: 13px;
  line-height: 1.35;
  text-align: center;
  text-wrap: balance;
  color: var(--vp-c-text-1);
  border: 1px solid color-mix(in srgb, var(--vp-c-text-2) 42%, var(--vp-c-divider));
  border-radius: 8px;
}
.ec-options span:hover { background: var(--vp-c-bg-soft) }
.ec-options input:checked + span {
  color: var(--ec-accent);
  border-color: var(--ec-accent);
  box-shadow: inset 0 0 0 1px var(--ec-accent);
  background: var(--vp-c-brand-soft);
  font-weight: 650;
}
.ec-options input:focus-visible + span { outline: 3px solid var(--ec-accent); outline-offset: 2px }
.ec-verdict {
  padding: 16px var(--ec-pad);
  border-radius: 0 0 15px 15px;
  background: var(--vp-c-bg-soft);
}
.ec-verdict strong { display: block; font-size: 18px; line-height: 1.4; font-weight: 650 }
.ec-verdict p { color: var(--vp-c-text-2) }
.ec-verdict strong + p { margin-top: 6px }
@container tool (max-width: 625px) {
  .ec-question { grid-template-columns: minmax(0, 1fr); gap: 8px }
}
@container tool (max-width: 400px) {
  .ec-options { gap: 5px }
  .ec-options span { padding-inline: 3px; font-size: 13px; overflow-wrap: anywhere }
}
@container tool (max-width: 292px) {
  .ec-options { grid-template-columns: 1fr }
}
@media print {
  .ec-options { display: flex }
  .ec-options input:not(:checked) + span { display: none }
}
</style>
