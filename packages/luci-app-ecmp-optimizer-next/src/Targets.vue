<script setup>
import { h, computed, ref, watch } from 'vue'
import { NButton, NCheckbox } from 'naive-ui'
import {
  Search, ChevronDown, ChevronRight, ArrowDown, ArrowUp, ArrowUpDown, Columns3,
  Plus, ArrowDownToLine, Globe, AlignJustify,
} from 'lucide-vue-next'
import { s, columns, lines, prefs, locked, num, pct, gain, detail, edit, stage, isPhone } from './store'
import { Flag } from './kit'
import TargetActions from './TargetActions.vue'
import { sortKeys, matchingTargets, targetGroups, endpoint } from './targetRows'

const props = defineProps({ manage: Boolean })
const expanded = ref([])
const groups = computed(() => (prefs.group ? '按线路' : '平铺'))
const primary = [0, 1, 2, 6, 7, 9]
const secondary = computed(() => prefs.cols.filter((i) => !primary.includes(i)))
const expandable = computed(() => props.manage || secondary.value.length > 0)
const items = computed(() => matchingTargets(props.manage))
const selected = computed(() => items.value.filter((t) => s.selected.includes(t.id)))
const states = computed(() => [
  '全部状态', '优选', '观察', '停用', '验证',
  ...(props.manage ? [] : ['学习', '暂停', '离线', '未知']),
])
const sortOptions = computed(() => [
  { label: '默认排序', value: '' },
  ...(props.manage
    ? [['name', '目标'], ['wan', '线路'], ['ip', '目标地址'], ['status', '状态']].map(([value, label]) => ({ label, value }))
    : prefs.cols.map((i) => ({ label: columns[i], value: sortKeys[i] }))),
])
const data = computed(() =>
  targetGroups(items.value, props.manage).flatMap(({ key, rows, summary }) => {
    const head = key == null ? [] : [{ id: 'group:' + key, group: { key, rows, summary } }]
    if (key != null && s.folded.includes(key)) return head
    const list = expandable.value && !isPhone.value && s.width < 960
      ? rows.flatMap((t) => expanded.value.includes(t.id) ? [t, { id: 'extra:' + t.id, extra: t }] : [t])
      : rows
    return [...head, ...list]
  }),
)

watch(() => [s.wan, s.q, s.status], () => { s.selected = [] })

function clearFilters() {
  s.wan = '全部线路'
  s.status = '全部状态'
  s.q = ''
}

function selectAll(on) {
  if (!locked.value) s.selected = on ? items.value.map((t) => t.id) : []
}
function bulk(action) {
  if (!locked.value && selected.value.length) stage(action, selected.value.map((t) => t.id))
}

function click(t) {
  if (!props.manage || s.saved.some((v) => v.id === t.id)) detail(t.id)
  else if (!locked.value) edit(t)
}
function actions(t) {
  return h(TargetActions, { target: t, manage: props.manage })
}
function sort(k) {
  s.desc = s.sortKey === k ? !s.desc : ['rtt', 'opt', 'b', 'p', 'hit', 'stockN', 'conn'].includes(k)
  s.sortKey = k
}
function toggle(a, x) {
  if (a.includes(x)) a.splice(a.indexOf(x), 1)
  else a.push(x)
}
function cell(t, i) {
  switch (i) {
    case 0:
      return h('button', { type: 'button', class: 'name-link', title: [t.domain, endpoint(t)].filter(Boolean).join(' · '), onClick: () => click(t) }, t.name)
    case 1:
      return t.wan
    case 2:
      return h(Flag, { label: t.status })
    case 3:
      return t.algo
    case 4:
      return num(t.rtt, 2)
    case 5:
      return num(t.opt, 2)
    case 6:
    case 7: {
      const x = i === 6 ? t.b : t.p
      return h('b', { class: x == null ? 'hint' : x < 0 ? 'bad' : i === 6 ? 'blue' : 'teal' }, gain(x))
    }
    case 8:
      return pct(t.hit, 1)
    case 9:
      return h('button', { type: 'button', class: 'stock-link', 'aria-label': t.name + ' 端口库存', onClick: () => detail(t.id, 2) }, [
        h('span', { class: t.active && t.stockN === 0 ? 'bad' : '' }, num(t.stockN)),
        h('span', { class: 'hint' }, ' / ' + num(t.cap)),
      ])
    case 10:
      return num(t.conn)
  }
}
function extra(t) {
  const vals = props.manage
    ? [
        ['域名', t.domain],
        ...(isPhone.value ? [['地址', endpoint(t)]] : []),
        ['地址策略', t.dns],
        ['库存下限', t.stock || '继承'],
        ['策略', t.method],
        ['地区', t.region],
      ]
    : (isPhone.value ? prefs.cols.filter((i) => i > 2) : secondary.value).map((i) => [columns[i], cell(t, i)])
  return h(
    'div',
    { class: 'expansion' },
    vals.map(([k, v]) => h('span', [h('small', k), v || '—'])),
  )
}
function groupTitle(g) {
  const hidden = s.folded.includes(g.key)
  return h(
    'button',
    { type: 'button', class: 'group-line', onClick: () => toggle(s.folded, g.key), 'aria-expanded': !hidden },
    [
      h(hidden ? ChevronRight : ChevronDown, { size: 15 }),
      h('b', g.key),
      h('small', g.rows.length + ' 个目标'),
      ...(!props.manage
        ? [h('span', '业务 ' + gain(g.summary.b)), h('span', '探测 ' + gain(g.summary.p))]
        : []),
    ],
  )
}
const dataCols = computed(() => {
  const wide = s.width >= 1280,
    narrow = s.width < 960,
    mg = props.manage,
    cols = []
  const add = (key, title, render, width, align = 'left', sortable = false) => {
    const idx = cols.length
    cols.push({
      key,
      title: sortable
        ? () =>
            h('button', { type: 'button', class: ['sort-btn', s.sortKey === key ? 'blue' : ''],
              'aria-label': title + '排序' + (s.sortKey === key ? (s.desc ? ' · 降序' : ' · 升序') : ''),
              onClick: () => sort(key) }, [
              title,
              h(s.sortKey !== key ? ArrowUpDown : s.desc ? ArrowDown : ArrowUp, { size: 12 }),
            ])
        : title,
      width:
        width && !['check', 'expand', 'more'].includes(key) && wide
          ? width + Math.floor(Math.max(0, s.width - (mg ? 1080 : 1260)) / (mg ? 8 : 11))
          : width,
      align,
      ellipsis: !narrow,
      colSpan: idx === 0 ? (r) => (r.group || r.extra ? cols.length : 1) : undefined,
      render: (r) => (r.group ? groupTitle(r.group) : r.extra ? extra(r.extra) : render(r)),
    })
  }
  if (mg)
    add(
      'check',
      () =>
        h(NCheckbox, {
          disabled: locked.value || !items.value.length,
          checked: !!items.value.length && selected.value.length === items.value.length,
          indeterminate: selected.value.length > 0 && selected.value.length < items.value.length,
          'aria-label': '全选',
          'onUpdate:checked': selectAll,
        }),
      (t) =>
        h(NCheckbox, {
          disabled: locked.value,
          checked: s.selected.includes(t.id),
          'aria-label': '选择 ' + t.name,
          'onUpdate:checked': () => !locked.value && toggle(s.selected, t.id),
        }),
      42,
    )
  if (narrow && expandable.value)
    add(
      'expand',
      '',
      (r) =>
        h(
          'button',
          { type: 'button', class: 'dots', onClick: () => toggle(expanded.value, r.id), 'aria-label': '展开 ' + r.name, 'aria-expanded': expanded.value.includes(r.id) },
          [h(expanded.value.includes(r.id) ? ChevronDown : ChevronRight, { size: 15 })],
        ),
      36,
    )
  if (mg) {
    add('name', '目标', (r) => cell(r, 0), undefined, 'left', true)
    add('wan', '线路', (r) => r.wan, 75, 'left', true)
    add('ip', '目标地址', endpoint, 173, 'left', true)
    if (!narrow) {
      add('dns', '地址策略', (r) => r.dns, 114)
      add('method', '筛选策略', (r) => r.method, 98)
      add('stock', '库存下限', (r) => r.stock || '继承', 88)
    }
    add('status', '状态', (r) => cell(r, 2), 89, 'left', true)
  } else {
    const merge = !wide && !narrow
    const widths = merge
      ? [0, 75, 115, 82, 100, 100, 99, 99, 88, 84, 67]
      : [0, 75, 80, 82, 107, 107, 104, 104, 97, 91, 75]
    const active = prefs.cols.filter(
      (i) =>
        wide ||
        (merge && !(i === 1 || (i === 3 && prefs.cols.includes(2)))) ||
        (narrow && i !== 1 && primary.includes(i)),
    )
    for (const i of active)
      add(
        sortKeys[i],
        columns[i],
        (r) => {
          if (i === 0 && !wide)
            return h('div', { class: 'inline-key' }, [
              cell(r, i),
              prefs.cols.includes(1) ? h('small', r.wan) : null,
            ])
          if (i === 2 && merge && prefs.cols.includes(3))
            return h('div', { class: 'inline-key' }, [cell(r, i), h('small', r.algo)])
          return cell(r, i)
        },
        i === 0 ? undefined : widths[i],
        i >= 4 ? 'right' : 'left',
        true,
      )
  }
  add(
    'more',
    '操作',
    (r) =>
      h('div', { class: 'row tight end' }, [
        mg
          ? h(
              NButton,
              { text: true, type: 'primary', disabled: locked.value, onClick: () => edit(r) },
              { default: () => '编辑' },
            )
          : null,
        actions(r),
      ]),
    mg ? 98 : 62,
    'right',
  )
  return cols
})
const ExpandedRow = (props) => extra(props.item)
const groupTab = (v) => (prefs.group = v === '按线路')
</script>
<template>
  <section class="panel targets stack" :class="{ 'mobile-table': isPhone }">
    <div v-if="manage" class="row between wraprow">
      <div class="row">
        <h2>目标管理</h2>
        <Pick v-model="s.wan" label="出口线路" :width="110" :options="['全部线路', ...lines]" />
      </div>
      <div class="row wraprow">
        <n-button v-if="!isPhone" @click="s.modal = '导出数据'">导出</n-button>
        <n-button @click="s.modal = '地址检查'"
          ><template #icon><Globe :size="15" /></template>地址检查</n-button
        >
        <n-button :disabled="locked" @click="s.modal = '批量导入'"
          ><template #icon><ArrowDownToLine :size="15" /></template>批量导入</n-button
        >
        <n-button :disabled="locked" type="primary" @click="edit()"
          ><template #icon><Plus :size="16" /></template>新增</n-button
        >
      </div>
    </div>
    <div class="row between toolbar wraprow">
      <div class="row">
        <h3>{{ manage ? '目标列表' : '目标状态' }}</h3>
        <small>{{ items.length }} 个{{ manage ? '' : ' · RTT 单位 ms' }}</small>
      </div>
      <div class="row wraprow controls">
        <n-input v-model:value="s.q" clearable :input-props="{ 'aria-label': '搜索目标' }" placeholder="目标、IP 或标签" class="query"
          ><template #prefix><Search :size="15" /></template
        ></n-input>
        <Pick
          v-model="s.status"
          label="状态"
          :width="108"
          :options="states"
        />
        <Seg :model-value="groups" :options="['按线路', '平铺']" @update:model-value="groupTab" />
        <IconBtn
          v-if="isPhone && manage"
          :icon="ArrowDownToLine"
          label="导出"
          @click="s.modal = '导出数据'"
        />
        <Seg
          v-if="isPhone"
          :model-value="prefs.cards ? '卡片' : '紧凑'"
          :options="['紧凑', '卡片']"
          @update:model-value="(v) => (prefs.cards = v === '卡片')"
        />
        <IconBtn
          v-else
          :icon="AlignJustify"
          label="紧凑模式"
          :active="prefs.compact"
          @click="prefs.compact = !prefs.compact"
        />
        <n-button v-if="!manage && !isPhone" @click="s.modal = '列设置'"
          ><template #icon><Columns3 :size="15" /></template>列设置</n-button
        >
        <IconBtn v-if="!manage && isPhone" :icon="Columns3" label="列设置" @click="s.modal = '列设置'" />
        <Pick
          v-if="s.width < (manage ? 960 : 1280)" label="排序"
          :model-value="s.sortKey || ''"
          :options="sortOptions"
          :width="109"
          @update:model-value="sort"
        />
        <IconBtn
          v-if="s.width < (manage ? 960 : 1280) && s.sortKey"
          :icon="s.desc ? ArrowDown : ArrowUp"
          label="切换顺序"
          @click="s.desc = !s.desc"
        />
      </div>
    </div>
    <div v-if="manage" class="row">
      <n-checkbox
        v-if="isPhone"
        :disabled="locked || !items.length"
        :checked="!!selected.length && selected.length === items.length"
        :indeterminate="selected.length > 0 && selected.length < items.length"
        @update:checked="selectAll"
        >全选</n-checkbox
      >
      <span class="hint">已选 {{ selected.length }} 个</span>
      <n-dropdown
        to="#ecmp-next"
        trigger="click"
        :options="['优选', '观察', '停用', '删除'].map((key) => ({ label: key, key }))"
        @select="bulk"
        ><n-button :disabled="locked || !selected.length">批量操作</n-button></n-dropdown
      >
    </div>
    <n-empty v-if="!data.length" description="没有匹配的目标" class="target-empty">
      <template #extra><n-button size="small" @click="clearFilters">清除筛选</n-button></template>
    </n-empty>
    <n-data-table
      v-else-if="!isPhone"
      class="main-table fullbleed"
      :data="data"
      :columns="dataCols"
      :row-key="(r) => r.id"
      :bordered="false"
      :row-class-name="(r) => (r.group ? 'grouprow' : r.extra ? 'extrarow' : '')"
      size="small"
    />
    <div v-else :class="['phone-list', { cardmode: prefs.cards }]">
      <template v-for="r in data" :key="r.id">
        <button v-if="r.group" type="button" class="group-line" :aria-expanded="!s.folded.includes(r.group.key)" @click="toggle(s.folded, r.group.key)">
          <component :is="s.folded.includes(r.group.key) ? ChevronRight : ChevronDown" :size="15" />{{
            r.group.key
          }}<small>{{ r.group.rows.length }} 个</small>
          <span v-if="!manage">业务 {{ gain(r.group.summary.b) }}</span>
          <span v-if="!manage">探测 {{ gain(r.group.summary.p) }}</span>
        </button>
        <div v-else-if="!r.extra" class="mobile-target">
          <div class="row between">
            <n-checkbox
              v-if="manage"
              :disabled="locked"
              :checked="s.selected.includes(r.id)"
              :aria-label="'选择 ' + r.name"
              @update:checked="!locked && toggle(s.selected, r.id)"
            />
            <button type="button" class="name-link" @click="click(r)">{{ r.name }}</button>
            <small v-if="manage || prefs.cols.includes(1)">{{ r.wan }}</small>
            <Flag v-if="manage || prefs.cols.includes(2)" :label="r.status" />
            <div class="row end tight push">
              <button v-if="!prefs.cards && expandable" type="button" class="dots"
                :aria-label="'展开 ' + r.name" :aria-expanded="expanded.includes(r.id)" @click="toggle(expanded, r.id)">
                <component :is="expanded.includes(r.id) ? ChevronDown : ChevronRight" :size="17" />
              </button>
              <TargetActions :target="r" :manage="manage" />
            </div>
          </div>
          <ExpandedRow v-if="prefs.cards || expanded.includes(r.id)" :item="r" />
          <div v-else-if="!manage" class="row between hint">
            <span v-if="prefs.cols.includes(6)">业务 <b :class="r.b < 0 ? 'bad' : 'blue'">{{ gain(r.b) }}</b></span>
            <span v-if="prefs.cols.includes(7)">探测 <b :class="r.p < 0 ? 'bad' : 'teal'">{{ gain(r.p) }}</b></span>
            <button v-if="prefs.cols.includes(9)" type="button" @click="detail(r.id, 2)">
              库存 {{ num(r.stockN) }}/{{ num(r.cap) }}
            </button>
          </div>
          <small v-else>{{ endpoint(r) }}</small>
        </div>
      </template>
    </div>
  </section>
</template>
