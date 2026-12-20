import { h, ref, computed, defineComponent } from 'vue'
import { NButton, NSelect, NStatistic, NDataTable, NRadioGroup, NRadioButton, NEmpty, NAlert, NProgress } from 'naive-ui'
import { s, data, stats, widgets } from './store'
export const IconBtn = defineComponent({
  props: ['icon', 'label', 'active', 'disabled'],
  setup(p) {
    return () =>
      h(
        NButton,
        {
          quaternary: true,
          disabled: p.disabled,
          circle: true,
          title: p.label,
          'aria-label': p.label,
          class: ['ico', { active: p.active }],
        },
        { default: () => h(p.icon, { size: 17, strokeWidth: 1.8, 'aria-hidden': true }) },
      )
  },
})
export const Seg = defineComponent({
  props: { modelValue: [String, Number], options: Array, index: Boolean, label: String },
  emits: ['update:modelValue'],
  setup(p, { emit }) {
    return () =>
      h(
        NRadioGroup,
        {
          value: p.modelValue,
          size: 'small',
          'aria-label': p.label,
          'onUpdate:value': (v) => emit('update:modelValue', v),
        },
        {
          default: () =>
            p.options.map((item, i) =>
              h(NRadioButton, { value: p.index ? i : item, key: item }, { default: () => item }),
            ),
        },
      )
  },
})
export const Pick = defineComponent({
  props: {
    modelValue: [String, Number], options: Array, label: String, width: Number,
    index: Boolean, disabled: Boolean, filterable: Boolean,
  },
  emits: ['update:modelValue'],
  setup(p, { emit }) {
    const opts = computed(() =>
      p.options.map((o, i) => (typeof o === 'object' ? o : { label: String(o), value: p.index ? i : o })),
    )
    return () =>
      h(NSelect, {
        to: '#ecmp-next',
        value: p.modelValue,
        options: opts.value,
        'aria-label': p.label,
        placeholder: p.label,
        disabled: !!p.disabled,
        filterable: !!p.filterable,
        style: { width: p.width ? p.width + 'px' : '100%' },
        'onUpdate:value': (v) => emit('update:modelValue', v),
      })
  },
})
export const Matrix = defineComponent({
  props: { headers: Array, rows: Array, pages: Number, left: Boolean },
  setup(p) {
    const cols = computed(() =>
      p.headers.map((title, i) => ({
        title,
        key: i,
        align: p.left || !i ? 'left' : 'right',
        render: (r) => r[i] ?? '—',
      })),
    )
    return () =>
      h('div', { class: 'matrix' }, [
        h(NDataTable, {
          columns: cols.value,
          data: p.rows,
          bordered: false,
          singleLine: true,
          size: 'small',
          pagination: p.pages ? { pageSize: p.pages } : false,
          'row-key': (r) => p.rows.indexOf(r),
        }),
      ])
  },
})
export const Pairs = defineComponent({
  props: ['items'],
  setup: (p) => () =>
    h(
      'div',
      { class: 'pairs' },
      p.items.map(([a, b]) => h('div', [h('span', a), h('strong', b ?? '—')])),
    ),
})
export const Tile = defineComponent({
  props: ['label', 'value', 'hint', 'color'],
  setup: (p) => () =>
    h('div', { class: 'tile' }, [
      h(
        NStatistic,
        { label: p.label },
        { default: () => h('span', { style: { color: p.color } }, p.value ?? '—') },
      ),
      p.hint ? h('small', p.hint) : null,
    ]),
})
export const Flag = defineComponent({
  props: ['label'],
  setup: (p) => () =>
    h(
      'span',
      {
        class: [
          'flag',
          ['优选', '运行中', '可用', '正常', '通过'].includes(p.label)
            ? 'ok'
            : ['保护降速', '降速中', '学习', '观察', '待复测', '验证'].includes(p.label)
              ? 'warn'
              : ['保护暂停', '数据过期', '离线'].includes(p.label) ? 'problem' : 'off',
        ],
      },
      p.label,
    ),
})

export const HistoryNote = defineComponent({
  setup() {
    return () => {
      const source = data('target')
      const end = s.stamp
      if (!end && source.error) return null
      const at = end && widgets.stamp(end / 1000, end >= s.snapshot.day_start * 1000).slice(0, -3)
      const label = end ? '统计至 ' + at : source.loading ? '读取历史中' : '暂无历史'
      return h('span', { class: ['hint period-end', { caution: source.delayed }] },
        label + (source.delayed ? ' · 待汇总' : ''))
    }
  },
})

const eventNames = {
  reload: '配置重载', pause: '保护暂停', resume: '恢复运行', probe_limit: '探测限速',
  conflict: '端口冲突', empty: '库存用尽', recheck: '复测', relearn: '重新学习',
  restart: '服务重启', clear: '清空历史', start: '开始运行', stop: '停止运行',
  dns: '地址检查', apply: '配置应用', history_error: '历史写入失败', incomplete_accounting: '计量不完整',
  invalid_config: '配置无效', detach: '出口变更',
}
export const Events = defineComponent({
  props: ['target'],
  setup(p) {
    const selected = ref('')
    const source = computed(() => data('event', p.target ? { target: p.target.t.name } : {}))
    const rows = computed(() => source.value.rows.filter((r) => !p.target || stats.matches(r, p.target.t)))
    const types = computed(() => [...new Set(rows.value.map((r) => r.Event))])
    const active = computed(() => types.value.includes(selected.value) ? selected.value : '')
    const entries = computed(() => rows.value.filter((r) => !active.value || active.value === r.Event).map((r) => [
      widgets.stamp(r.At),
      r.Target || '全局',
      eventNames[r.Event] || r.Event,
      widgets.reason(r.Detail),
    ]))
    return () => h('div', { class: 'stack' }, [
      h(Pick, {
        width: 154,
        options: [
          { label: '全部事件', value: '' },
          ...types.value.map((type) => ({ value: type, label: eventNames[type] || type })),
        ],
        modelValue: active.value,
        label: '事件筛选',
        'onUpdate:modelValue': (v) => (selected.value = v),
      }),
      source.value.error && h(NAlert, { type: 'error' }, { default: () => source.value.error }),
      entries.value.length
        ? h(Matrix, { headers: ['时间', '目标', '事件', '记录'], rows: entries.value, pages: 10, left: true })
        : !source.value.error && h(NEmpty, { description: source.value.loading ? '正在读取' : '暂无事件' }),
    ])
  },
})

const archiveLabels = {
  resource: '系统资源', target: '收益与库存', daily: '每日汇总', event: '事件',
  ports: '端口明细', summary: '端口汇总',
}
export const Storage = defineComponent({
  setup() {
    return () => {
      const storage = s.snapshot.storage
      const groups = [['系统与业务', storage?.system], ['端口历史', storage?.ports]]
      const ranges = groups.flatMap(([label, item]) => {
        if (!item) return []
        if (!item.series) return [[label, item]]
        return Object.entries(item.series).map(([key, range]) => [archiveLabels[key] || key, range])
      })
      return h('div', { class: 'stack storage' }, [
        ...groups.map(([label, item]) => {
          const used = stats.ratio(item?.used, item?.cap)
          const text = item ? widgets.size(item.used) + ' / ' + widgets.size(item.cap) : '—'
          return h('div', { class: 'meter' }, [
            h('div', { class: 'row between' }, [h('span', label), h('small', text)]),
            used != null && h(NProgress, {
              type: 'line', percentage: Math.min(100, used), showIndicator: false, color: 'var(--blue)',
            }),
          ])
        }),
        ranges.length ? h('section', { class: 'archive' }, [
          h('h3', '归档范围'),
          h(Pairs, {
            items: ranges.map(([label, r]) => [
              label,
              r?.since && r?.until
                ? [h('span', widgets.stamp(r.since)), ' – ', h('span', widgets.stamp(r.until))]
                : '—',
            ]),
          }),
        ]) : null,
      ])
    }
  },
})
