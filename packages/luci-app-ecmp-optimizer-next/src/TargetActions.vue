<script setup>
import { computed } from 'vue'
import { MoreHorizontal } from 'lucide-vue-next'
import { s, locked, command, canCommand, edit, detail, stage } from './store'

const props = defineProps({ target: Object, manage: Boolean, inDetail: Boolean })
const draft = computed(() => s.draft.find((t) => t.id === props.target.id))
const active = computed(() => s.saved.find((t) => t.id === props.target.id))
const options = computed(() => {
  const entries = []
  const add = (key, disabled = false) => entries.push({ key, label: key, disabled })
  const disabled = locked.value || !draft.value
  if (!props.inDetail) {
    add('详情', !active.value)
    add('编辑', disabled)
    add('复测', !canCommand(props.target.id))
  }
  add('重学', !canCommand(props.target.id))
  for (const label of ['优选', '观察', '停用']) {
    if (label !== draft.value?.state) add(label, disabled)
  }
  if (props.manage) add('删除', disabled)
  return entries
})

function choose(key) {
  if (!options.value.some((item) => item.key === key && !item.disabled)) return
  const id = props.target.id
  if (key === '详情') detail(id)
  else if (key === '编辑') edit(draft.value)
  else if (key === '复测' || key === '重学') command(key, id)
  else stage(key, [id])
}
</script>

<template>
  <n-dropdown to="#ecmp-next" trigger="click" :options="options" @select="choose">
    <button class="dots" type="button" :aria-label="target.name + ' 操作'" aria-haspopup="menu">
      <MoreHorizontal :size="18" />
    </button>
  </n-dropdown>
</template>
