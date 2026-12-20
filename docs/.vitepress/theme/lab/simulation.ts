// A small, repeatable teaching model. The other four tuple fields are fixed.
export interface Network {
  paths: number
  base: number
  spread: number
  jitter: number
  probes: number
}

export const scenarios: Network[] = [
  { paths: 4, base: 129, spread: 12, jitter: 1, probes: 128 },
  { paths: 3, base: 20, spread: 3, jitter: 1, probes: 128 },
  { paths: 4, base: 70, spread: 6, jitter: 14, probes: 128 },
  { paths: 1, base: 129, spread: 0, jitter: 0, probes: 128 },
]

export interface Handshake {
  port: number
  path: number
  ms: number
}

function mix(value: number) {
  let x = Math.imul(value ^ (value >>> 16), 0x7feb352d)
  x = Math.imul(x ^ (x >>> 15), 0x846ca68b)
  return (x ^ (x >>> 16)) >>> 0
}

function median(values: number[]) {
  values.sort((a, b) => a - b)
  const i = Math.floor(values.length / 2)
  return values.length % 2 ? values[i] : (values[i - 1] + values[i]) / 2
}

export function simulate({ paths, base, spread, jitter, probes }: Network) {
  // Closely spaced fast paths and a longer alternative. Queueing varies
  // between independent handshakes without changing the source-port hash.
  const lanes = Array.from({ length: paths }, (_, i) => ({
    index: i, label: String.fromCharCode(65 + i),
    ms: base + spread * (i / Math.max(1, paths - 1)) ** 3,
    tested: 0, shortlisted: 0, accepted: 0,
  }))

  function handshake(port: number, epoch: number): Handshake {
    const path = mix(port ^ 0xcb00714b) % paths
    const noise = mix(port + epoch * 65537) / 2 ** 31 - 1
    return { port, path, ms: Math.max(1, lanes[path].ms + jitter * noise) }
  }

  // The strides are coprime to the two port-range sizes.
  const ordinary = (n: number) => handshake(1024 + (48128 + n * 997) % 59976, 5)
  const discovery = Array.from({ length: probes }, (_, i) => {
    const row = handshake(61000 + (457 + i * 233) % 4536, 1)
    lanes[row.path].tested++
    return row
  })
  const controls = Array.from({ length: 8 }, (_, i) => handshake(1024 + mix(i + 8) % 59976, 4))
  const baseline = median(discovery.concat(controls).slice(-96).map(v => v.ms))
  const reference = median(controls.map(v => v.ms))
  const limit = Math.min(baseline, reference)
  const candidates = discovery.slice().sort((a, b) => a.ms - b.ms).slice(0, Math.ceil(probes / 5))
  const checks = candidates.map(row => {
    const second = handshake(row.port, 2).ms
    const passed = second <= limit
    lanes[row.path].shortlisted++
    if (passed) lanes[row.path].accepted++
    return { ...row, second, passed }
  })
  const pool = checks.filter(row => row.passed).map(row => handshake(row.port, 3))
  return { lanes, ordinary, checks, pool, baseline, reference, limit }
}
