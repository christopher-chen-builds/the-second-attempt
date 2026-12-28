export type Model = { cents: number; first: number; retry: number }
export type Scenario = {
  tasks: number; pay: number; seconds: number; retries: 0 | 1
  A: Model; B: Model; seed: number
}
export type Pick = 'A' | 'B' | 'both'
export const ids = ['A', 'B'] as const
export const maxSeconds = 240
export const batches = 200
export const limits = {
  tasks: [1, 50000], pay: [0, 500], seconds: [0, maxSeconds], retries: [0, 1],
  cents: [0, 1000], first: [0, 100], retry: [0, 100], seed: [0, 4294967295]
} as const

export function original(): Scenario {
  return { tasks: 10000, pay: 60, seconds: 60, retries: 1, seed: 4217,
    A: { cents: 2, first: 80, retry: 80 }, B: { cents: 10, first: 98, retry: 98 } }
}

export function valid(key: keyof typeof limits, n: number) {
  const [min, max] = limits[key]
  return Number.isInteger(n) && n >= min && n <= max
}

// Cost per task in units of 1/36,000,000 dollar. Integer coefficients
// keep decisions exact, even when displayed prices round to the same cent.
export function line(s: Scenario, m: Model) {
  const failed = 100 - m.first
  const extra = failed * s.retries
  const unresolved = failed * (100 - s.retries * m.retry)
  const base = 3600 * m.cents * (100 + extra)
  const slope = unresolved * s.pay
  const calls = s.tasks * (100 + extra) / 100
  const fixes = s.tasks * unresolved / 10000
  const fees = s.tasks * base / 36e6
  const labor = slope * s.tasks * s.seconds / 36e6
  return { calls, extra: s.tasks * extra / 100, fixes, fees, labor, base, slope,
    cost: (seconds: number) => (base + slope * seconds) * s.tasks / 36e6,
    total: (base + slope * s.seconds) * s.tasks / 36e6 }
}
export function compare(s: Scenario) {
  const A = line(s, s.A), B = line(s, s.B)
  const offset = B.base - A.base, rise = A.slope - B.slope
  const delta = offset - rise * s.seconds
  const winner = delta === 0 ? 'tie' : delta > 0 ? 'A' : 'B'
  const cross = rise === 0 ? (offset === 0 ? 'identical' : 'parallel')
    : offset === 0 ? 'origin' : offset / rise < 0 ? 'negative'
    : offset / rise > maxSeconds ? 'beyond' : 'inside'
  const crossing = cross === 'inside' || cross === 'beyond' ? offset / rise : null
  return { A, B, winner, saving: Math.abs(delta) * s.tasks / 36e6, cross, crossing }
}

export function retryAdvice(s: Scenario, m: Model) {
  if (!s.retries) return 'Retries are off. Every first failure goes to manual review.'
  if (m.first === 100) return 'No failures to retry.'
  const avoided = m.retry * s.seconds * s.pay
  const fee = m.cents * 3600
  if (fee > 100 * s.seconds * s.pay) return 'One retry costs more than a manual fix.'
  if (fee > avoided) return 'A retry costs more than the labor it saves on average.'
  if (fee === avoided) return 'A retry breaks even on average.'
  return 'A retry saves money on average.'
}

export function encode(s: Scenario, pick: Pick) {
  return ['v1', pick, s.tasks, s.pay, s.seconds, s.retries, s.seed,
    ...ids.flatMap(k => [s[k].cents, s[k].first, s[k].retry])].join('/')
}

export function decode(hash: string): { s: Scenario; pick: Pick } | null {
  if (hash.length > 100) return null
  const [v, pick, ...raw] = hash.split('/')
  if (v !== 'v1' || (pick !== 'A' && pick !== 'B' && pick !== 'both')) return null
  const fields = ['tasks','pay','seconds','retries','seed','cents','first','retry','cents','first','retry'] as const
  if (raw.length !== fields.length || raw.some((x,i) => !/^(0|[1-9]\d*)$/.test(x) || !valid(fields[i], +x))) return null
  const [tasks,pay,seconds,retries,seed,a,p,q,b,u,w] = raw.map(Number)
  return { pick, s: { tasks,pay,seconds,retries: retries as 0|1,seed,
    A: { cents:a, first:p, retry:q }, B: { cents:b, first:u, retry:w } } }
}
