export const example = {
  targets: 24, fresh: 16, controls: 8, rechecks: 8, bytes: 300, spacing: 252,
  rate: 12, wait: 125, burst: 8, margin: 20, duration: 60,
  control: 135, preferred: 130, issued: 96, empty: 3, inactive: 1,
}

export function budget(v: Pick<typeof example, 'targets' | 'fresh' | 'controls' | 'rechecks' | 'bytes' | 'spacing'>) {
  const batch = v.targets * (v.fresh + v.controls + v.rechecks)
  const day = batch * 96
  return {
    batch, day,
    mib: day * v.bytes / 1048576,
    firstToLast: (batch - 1) * v.spacing / 1000,
    load: batch * v.spacing / 900000 * 100,
  }
}

export function inventory(v: Pick<typeof example, 'rate' | 'wait' | 'burst' | 'margin' | 'duration'>) {
  // Avoid rounding an exact tier boundary up because of binary fractions.
  const slots = Math.round(v.rate * 1000)
  const need = Math.ceil((slots * v.wait + v.burst * 60000) * (100 + v.margin) / 6000000)
  const occupied = Math.ceil(slots * (v.duration + 125) / 60000)
  return { need, occupied, tier: [32, 64, 128].find(n => need > 0 && n >= need) }
}

export function benefit(v: Pick<typeof example, 'control' | 'preferred' | 'issued' | 'empty' | 'inactive'>) {
  const total = v.issued + v.empty + v.inactive
  const difference = v.control - v.preferred
  const hit = total ? v.issued / total : null
  return {
    total, difference,
    percent: difference * 100 / v.control,
    hit: hit == null ? null : hit * 100,
    projected: hit == null ? null : difference * hit,
  }
}
