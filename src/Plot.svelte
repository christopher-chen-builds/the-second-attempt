<script lang="ts">
  import { ids, maxSeconds, type Scenario, type compare } from './model.ts'
  import { money, seconds } from './format.ts'
  let { s, result }: { s:Scenario; result: ReturnType<typeof compare> } = $props()
  let width = $state(650)
  const small = $derived(width < 480)
  let h = $state(285)
  const left = $derived(small ? 47 : 66)
  const right = $derived(width - (small ? 76 : 115))
  const top = 38
  const bottom = $derived(h - 26)
  const cursor = $derived(x(s.seconds))
  const max = $derived(Math.max(1,result.A.cost(maxSeconds),result.B.cost(maxSeconds)))
  const base = $derived(10**Math.floor(Math.log10(max/4)))
  const step = $derived(([1,1.25,1.5,2,2.5,3,4,5,6,8,10].find(t=>t*base >= max/4) ?? 10)*base)
  const root = $derived(result.cross === 'inside' ? result.crossing : null)
  function x(t:number) {return left + (right-left)*t/maxSeconds}
  function y(v:number) {return bottom - (bottom-top)*v/(4*step)}
  function compact(n:number) {
    return '$'+new Intl.NumberFormat('en-US',{notation:'compact',maximumFractionDigits:2}).format(n)
  }
  function labelY(id:'A'|'B') {
    const a = y(result.A.cost(maxSeconds)), b = y(result.B.cost(maxSeconds))
    // Reserve space below the time heading even when both lines hit the top tick.
    const firstLabel = top + 6
    if (Math.abs(a-b) > 41) return Math.max(firstLabel, id === 'A' ? a : b)
    const middle = Math.max(firstLabel+21,Math.min(bottom-22,(a+b)/2))
    return middle + ((a <= b) === (id==='A') ? -21 : 21)
  }
</script>
<div class="plot" bind:clientWidth={width} bind:clientHeight={h}>
  <svg width="100%" height={h} role="img" aria-label="Expected cost from 0 to 240 seconds. At zero seconds A costs {money(result.A.fees)} and B costs {money(result.B.fees)}. At 240 seconds A costs {money(result.A.cost(240))} and B costs {money(result.B.cost(240))}. At {s.seconds} seconds A costs {money(result.A.total)} and B costs {money(result.B.total)}.">
    <defs><pattern id="hatch" width="6" height="6" patternUnits="userSpaceOnUse">
      <path d="M-1 1L1 -1 M0 6L6 0 M5 7L7 5" stroke="currentColor" opacity=".28"/>
    </pattern></defs>
    {#each [0,1,2,3,4] as t}
      <line x1={left} x2={right} y1={y(t*step)} y2={y(t*step)} stroke={t ? '#d6d1c4':'#918f85'}/>
      <text x={left-8} y={y(t*step)+4} text-anchor="end">{compact(t*step)}</text>
      <text x={x(t*60)} y={bottom+20} text-anchor="middle">{t*60}s</text>
    {/each}
    {#if root !== null}
      {const rx = $derived(x(root))}
      {const label = $derived(Math.min(right-52,Math.max(left+46,rx)))}
      <path d="M{rx} {y(result.A.cost(root))} L{cursor} {y(result.A.total)} V{y(result.B.total)}Z" fill="url(#hatch)"/>
      <path d="M{rx} {bottom}V29L{label} 24" stroke="#393934" stroke-dasharray="3 4" fill="none"/>
      <rect x={label-57} y="1" width="114" height="24" rx="3" fill="#282a25"/>
      <text x={label} y="17" text-anchor="middle" class="tag">{root < 1 ? "Tie under 1 sec" : "Tie "+(Number.isInteger(root) ? "at" : "≈")+" "+seconds(root)+" sec"}</text>
    {/if}
    <text x={right+12} y="17" class="when">At {s.seconds}s</text>
    <line x1={cursor} x2={cursor} y1={top-3} y2={bottom} stroke="#22251f" stroke-width="1.5"/>
    {#each ids as id}
      {const curve = $derived(result[id])}
      {const end = $derived(y(curve.cost(maxSeconds)))}
      {const ly = $derived(labelY(id))}
      <g class={id}>
        <path d="M{left} {y(curve.fees)} L{right} {end}" stroke="currentColor" stroke-width="3.5" stroke-dasharray={id==='B'?'8 5':'none'} fill="none"/>
        <path d="M{right} {end} L{right+8} {ly}" stroke="currentColor" fill="none"/>
        <text x={right+12} y={ly-2} class="direct">{small ? id : 'Model '+id}</text>
        <text x={right+12} y={ly+15} class="value">{money(curve.total).length > (small?8:12) ? compact(curve.total) : money(curve.total)}</text>
      </g>
    {/each}
    {#if root !== null}
      {#key result.winner}<circle class="crossing" cx={x(root)} cy={y(result.A.cost(root))} r="5" stroke="#272822" stroke-width="2" fill="#fcf9f0"/>{/key}
    {/if}
    <circle cx={cursor} cy={y(result.A.total)} r="7" class="A marker"/>
    <rect x={cursor-6} y={y(result.B.total)-6} width="12" height="12" class="B marker"/>
  </svg>
</div>
