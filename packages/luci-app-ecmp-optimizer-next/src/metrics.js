import { s, data, stats, widgets, options, byLine, chartNames, num, pct, hhmm } from './store'

const blue = 'var(--blue)'
const teal = 'var(--teal)'
const orange = 'var(--orange)'
const purple = 'var(--purple)'
const groups = [
  ['随机对照', 'Control', orange],
  ['业务优选', 'Optimized', blue],
  ['独立复测', 'Recheck', teal],
]
const finite = Number.isFinite

function line(name, values, color, unit = '%', type = 'line', axis = 0) {
  return { name, values, color, unit, type, axis }
}

// Keep the original bucket boundaries. A rolling query may have partial first and last buckets.
export function history(rows, resource = false, period = s.period) {
  const source = data(resource ? 'resource' : 'target', {}, period)
  const samples = resource ? source.rows : rows.flatMap((t) => t.history)
  const query = source.query
  const points = stats.timeline(samples, query, options.value, resource)
  const step = query.step
  const day = query.dayStart || 0
  const ends = new Map()
  let first = Infinity
  for (const r of samples) {
    const at = day + Math.floor((r.At - day) / step) * step
    first = Math.min(at, first)
    if (r.End > r.At) ends.set(at, Math.max(ends.get(at) || 0, r.End))
  }
  const spans = points.map((_, i) => {
    const at = first + i * step
    const start = Math.max(query.from, at)
    const settled = source.receipt?.end
    const end = Math.min(query.to, ends.get(at) || at + step, settled > start ? settled : Infinity)
    return { start: start * 1000, end: end * 1000 }
  })
  const labels = spans.map(({ start, end }) => {
    const left = widgets.stamp(start / 1000).slice(0, -3)
    const right = widgets.stamp(end / 1000).slice(0, -3)
    return left + ' – ' + (left.slice(0, 5) === right.slice(0, 5) ? right.slice(6) : right)
  })
  return { points, spans, labels, step: step * 1000, source }
}

function frame(title, x, seq, source) {
  const state = source?.error || (source?.loading && !source.loaded ? '正在读取' : '')
  return { title, x, seq, labels: x, spans: [], step: 0, state }
}

export function series(idx, rows, port, period, shared) {
  if (idx === 8) return portSeries(rows[0], port, period)
  if (idx === 2) {
    const lines = byLine(rows)
    return frame(chartNames[idx], lines.map((l) => l.key), [
      line('业务收益', lines.map((l) => l.summary.b), blue, '%', 'group'),
      line('探测收益', lines.map((l) => l.summary.p), teal, '%', 'group'),
    ], data('target'))
  }
  const { points, spans, step, labels, source } = shared || history(rows, idx === 7, period)
  const values = (key) => points.map((p) => p[key])
  let seq
  switch (idx) {
    case 0:
      seq = [
        line('业务收益', points.map((p) => p.business.pct), blue),
        line('探测收益', points.map((p) => p.probe.pct), teal, '%', 'dash'),
      ]
      break
    case 1:
      seq = [
        line('优选', values('issued'), blue, '次', 'bar'),
        line('回退', values('fallback'), orange, '次', 'stack'),
        line('命中率', values('hit'), purple, '%', 'line', 1),
      ]
      break
    case 3:
      seq = [
        line('随机 RTT', values('control'), orange, 'ms'),
        line('优选 RTT', values('optimized'), blue, 'ms'),
        line('复测 RTT', values('recheck'), teal, 'ms', 'dash'),
      ]
      break
    case 4:
      seq = [
        line('库存目标', values('stock'), 'var(--muted)', '个', 'dash'),
        line('可用', values('available'), blue, '个'),
        line('备用', values('spare'), teal, '个'),
        line('冷却', values('cooling'), orange, '个'),
        line('待复测', values('waiting'), purple, '个'),
      ]
      break
    case 5:
      seq = [
        line('握手成功率', values('success'), blue),
        line('命中率', values('hit'), teal, '%', 'dash'),
      ]
      break
    case 6: {
      const small = points.every((p) => !(p.rx >= 1048576 || p.tx >= 1048576))
      const unit = small ? 'KiB' : 'MiB'
      const amount = (key) => points.map((p) => finite(p[key]) ? p[key] / (small ? 1024 : 1048576) : null)
      seq = [line('发送', amount('tx'), blue, unit), line('接收', amount('rx'), teal, unit, 'dash')]
      break
    }
    case 7:
      seq = [
        line('单核 CPU', values('cpu'), blue),
        line('内存峰值', values('rss'), teal, 'MiB', 'line', 1),
      ]
      break
  }
  return { ...frame(chartNames[idx], points.map((p) => p.label), seq, source), labels, spans, step }
}

function portSeries(station, port, period) {
  const source = data('timeline', { target: station.t.name, port: port.n }, period)
  const recent = [...source.rows].sort((a, b) => a.at - b.at)
  const samples = (kind) => recent.map((r) =>
    r.kind === kind && r.ok !== false && !r.retransmit && r.rtt > 0 ? r.rtt : null,
  )
  const seq = [
    line('独立复测', samples('recheck'), teal, 'ms'),
    line('业务握手', samples('optimized'), blue, 'ms'),
    line('探索', samples('explore'), orange, 'ms'),
  ]
  if (recent.some((r) => r.kind === 'summary')) seq.push(line('日均值', samples('summary'), purple, 'ms'))
  const x = recent.map((r) => r.kind === 'summary' ? widgets.stamp(r.at).slice(0, 5) : hhmm(r.at * 1000))
  const labels = recent.map((r) => r.kind === 'summary' ? widgets.stamp(r.at).slice(0, 5) : widgets.stamp(r.at))
  return { ...frame('历史 RTT', x, seq, source), labels }
}

export function decaySeries(points, source) {
  return frame('间隔（分钟）', points.map((p) => p.label), [
    line('业务收益', points.map((p) => p.business.pct), blue),
    line('探测收益', points.map((p) => p.probe.pct), teal, '%', 'dash'),
    line('复测通过率', points.map((p) => p.pass), purple, '%', 'line', 1),
  ], source)
}

export function distribution(row) {
  return groups.map(([name, key, color]) => {
    const sample = row?.[key]
    const n = sample?.N
    const bins = n > 0 && sample.Covered === n ? new Map(sample.Bins) : new Map()
    if ([...bins.values()].reduce((a, b) => a + b, 0) !== n) bins.clear()
    const quantiles = ['Min', 'P25', 'Median', 'P75', 'Max', 'P95'].map((q) => n > 0 ? sample[q] : null)
    return { name, color, n, bins, quantiles }
  })
}

// Combine adjacent display bins only. Percentiles always come from the selected endpoint's RPC row.
export function histogram(groups, cumulative, phone, source) {
  const x = [...new Set(groups.flatMap((g) => [...g.bins.keys()]))].filter(finite).sort((a, b) => a - b)
  const stride = Math.max(1, Math.ceil(x.length / (phone ? 18 : 48)))
  const ranges = []
  for (let i = 0; i < x.length; i += stride) ranges.push(x.slice(i, i + stride))
  const seq = groups.map(({ name, n, bins, color }) => {
    let count = 0
    const values = ranges.map((range) => {
      if (!bins.size) return null
      const size = range.reduce((a, rtt) => a + (bins.get(rtt) || 0), 0)
      count += size
      return stats.ratio(cumulative ? count : size, n)
    })
    return line(name, values, color, '%', cumulative ? 'line' : 'group')
  })
  const labels = ranges.map((range) => {
    const end = num(range[range.length - 1], 2)
    if (cumulative) return '≤ ' + end + ' ms'
    return (range.length > 1 ? num(range[0], 2) + ' – ' : '') + end + ' ms'
  })
  const marks = ranges.map((range) => num(range[range.length - 1], 2))
  return { ...frame(cumulative ? '累计分布 · ms' : '延迟直方图 · ms', marks, seq, source), labels }
}

export function formatVal(x, unit) {
  if (!finite(x)) return '—'
  if (unit === '%') return pct(x)
  const digits = ['次', '个'].includes(unit) ? 0 : unit === 'MiB' ? 3 : 2
  return num(x, digits) + ' ' + unit
}

export function sparkline(values) {
  const valid = values.filter(finite)
  if (valid.length < 2) return []
  const low = Math.min(...valid)
  const span = Math.max(...valid) - low
  const segments = []
  let line = ''
  let first
  values.forEach((value, i) => {
    if (!finite(value)) return
    const x = (1 + 98 * i / (values.length - 1)).toFixed(1)
    const y = span === 0 ? 18 : (33 - 29 * (value - low) / span).toFixed(1)
    if (!line) first = x
    line += (line ? 'L' : 'M') + x + ',' + y
    if (!finite(values[i + 1])) {
      if (first !== x) segments.push({ line, fill: line + 'L' + x + ',36L' + first + ',36Z' })
      line = ''
    }
  })
  return segments
}
