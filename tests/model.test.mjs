import test from 'node:test'
import assert from 'node:assert/strict'
import { original, compare, encode, decode, retryAdvice, batches } from '../src/model.ts'
import { sample } from '../src/sample.ts'
import { money } from '../src/format.ts'

test('original reversal', () => {
  const s = original(), {A,B,crossing} = compare(s)
  assert.deepEqual([A.calls,A.fixes,B.calls,B.fixes],[12000,400,10200,4])
  assert.deepEqual([A.total,B.total],[640,1024])
  assert.equal(crossing.toFixed(4),'118.1818')
  s.seconds = 180
  const result = compare(s)
  assert.deepEqual([result.A.total,result.B.total,result.saving,result.winner],[1440,1032,408,'B'])
})
test('perfect detection and conditional retries', () => {
  const s = original()
  s.A.retry = 0
  assert.equal(compare(s).A.fixes,2000)
  assert.match(retryAdvice(s,s.A),/more/)
  s.retries = 0
  assert.deepEqual([compare(s).A.calls,compare(s).A.fixes],[10000,2000])
  s.A.first = 100
  assert.equal(compare(s).A.total,200)
  s.pay = 0
  assert.equal(compare(s).cross,'parallel')
  assert.match(retryAdvice(s,s.B),/Retries are off/)
  s.retries = 1
  assert.match(retryAdvice(s,s.B),/more than a manual/)
})
test('line intersections and exact ties', () => {
  const s = original()
  s.B = {...s.A}
  assert.equal(compare(s).cross,'identical')
  s.B.cents++
  assert.equal(compare(s).cross,'parallel')
  s.B.first--
  assert.equal(compare(s).cross,'negative')
  s.A.cents = s.B.cents = 0
  assert.equal(compare(s).cross,'origin')
  assert.equal(compare({...original(),pay:1}).cross,'beyond')
  const edge = {...original(),pay:15,retries:0, A:{first:90,cents:0,retry:0}, B:{first:100,cents:10,retry:0},seconds:240}
  assert.equal(compare(edge).crossing,240)
  assert.equal(compare(edge).winner,'tie')
})
test('strict versioned scenario', () => {
  const s = original(), str = encode(s,'A')
  assert.deepEqual(decode(str),{s,pick:'A'})
  for (const bad of ['v2','',str+'/',str+'\n',str.replace('10000','50001'),str.replace('4217','1e1'),str.replace('80','101'),str.replace('/A/','/C/')]) assert.equal(decode(bad),null)
})
test('seed replay and sample mean within five standard errors', () => {
  const s = {...original(),seconds:180}
  const results = sample(s)
  assert.deepEqual(results,sample(s))
  assert.notDeepEqual(results,sample({...s,seed:4218}))
  for (const [i,id] of ['A','B'].entries()) {
    const {first,retry,cents} = s[id], p = first/100, q = retry/100, c = cents/100
    const cost = compare(s)[id].total, mu = cost/s.tasks
    const variance = p*(c-mu)**2 + (1-p)*(q*(2*c-mu)**2 + (1-q)*(2*c+3-mu)**2)
    assert.ok(Math.abs(results[i].mean-cost) < 5*Math.sqrt(variance*s.tasks/batches))
  }
})
test('version one simulated distribution remains reproducible', () => {
  const rows = sample({...original(),seconds:180})
  assert.deepEqual(rows.map(({mean, low, high})=>[Number(mean.toFixed(4)),low,high]),
    [[1442.8131,1337.36,1544.96],[1032.359,1022.8,1045]])
  const perfect = {first:100,retry:0,cents:50}
  const certain = sample({...original(),tasks:4,A:perfect,B:perfect})
  assert.deepEqual(certain,[{mean:2,low:2,high:2},{mean:2,low:2,high:2}])
})

test('one-minute retry threshold and repeated failures', () => {
  const s = original()
  s.A.retry = 61
  assert.deepEqual([compare(s).A.fixes,compare(s).winner,compare(s).saving],[780,'A',4])
  s.A.retry = 60
  assert.deepEqual([compare(s).A.fixes,compare(s).winner,compare(s).saving],[800,'B',16])
  s.A.retry = s.B.retry = 0
  const both = compare(s)
  assert.deepEqual([both.A.total,both.B.total,both.saving,both.crossing],[2240,1220,1020,26])
  assert.equal(compare({...s,seconds:26}).winner,'tie')
  const off = compare({...s,retries:0})
  assert.deepEqual([both.A.total-off.A.total,both.B.total-off.B.total],[40,20])
  assert.deepEqual([off.A.fixes,off.B.fixes],[2000,200])
})

test('integer labor arithmetic and subcent ranking', () => {
  const s = {...original(),tasks:1,A:{cents:0,first:55,retry:90}}
  assert.equal(compare(s).A.labor,.045)
  assert.equal(money(compare(s).A.labor),'$0.05')
  assert.equal(money(.009),'<$0.01')
  assert.equal(money(0),'$0')
  const tiny = compare({...s,seconds:1,pay:1,retries:0,A:{...s.A,first:100},B:{...s.A,first:99}})
  assert.equal(tiny.winner,'A')
  assert.equal(tiny.saving,1/360000)
  const zero = compare({...s,pay:0,B:{...s.B,cents:0}})
  assert.deepEqual([zero.winner,zero.cross,zero.crossing,zero.saving],['tie','identical',null,0])
})

test('links round-trip boundaries and inactive conditional probabilities', () => {
  const s = {tasks:1,pay:0,seconds:0,seed:4294967295,retries:0,
    A:{cents:1000,first:0,retry:100},B:{cents:0,first:100,retry:73}}
  assert.deepEqual(decode(encode(s,'B')),{s,pick:'B'})
  for (const seed of [-1,4294967296,1.5]) assert.equal(decode(encode({...s,seed},'B')),null)
  assert.equal(compare(s).A.fixes,1)
  assert.equal(compare({...s,retries:1}).A.fixes,0)
})
