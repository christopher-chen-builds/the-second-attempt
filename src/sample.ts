import { batches, ids, type Scenario } from './model.ts'

// Mulberry32. Each model draws from a separate deterministic stream.
function random(seed: number) {
  return () => {
    let t = seed = (seed + 0x6D2B79F5) >>> 0
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
export function sample(s: Scenario) {
  return ids.map(id => {
    const m = s[id], draw = random(id === 'A' ? s.seed : s.seed ^ 0x9e3779b9)
    const costs = []
    for (let j = 0; j < batches; j++) {
      let calls = s.tasks, fixes = 0
      for (let i = 0; i < s.tasks; i++) {
        if (draw() < m.first / 100) continue
        if (s.retries) {
          calls++
          if (draw() < m.retry / 100) continue
        }
        fixes++
      }
      costs.push(calls * m.cents * 36 + fixes * s.pay * s.seconds)
    }
    costs.sort((a,b) => a-b)
    return { mean: costs.reduce((a,b) => a+b, 0) / (3600 * batches),
      low: costs[batches / 20] / 3600, high: costs[batches - 1 - batches / 20] / 3600 }
  })
}
