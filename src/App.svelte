<script lang="ts">
  import { tick } from 'svelte'
  import { original, compare, encode, decode, ids, retryAdvice, maxSeconds, batches, type Pick } from './model.ts'
  import { money, num, seconds } from './format.ts'
  import type { sample } from './sample.ts'
  import Plot from './Plot.svelte'
  import Field from './Field.svelte'

  let s = $state(original())
  let pick = $state<Pick | null>(null)
  let sampled = $state(false)
  let settings = $state(false)
  let revision = $state(0)
  let path = $state(false)
  let method = $state(false)
  let error = $state('')
  let copied = $state('')
  let results = $state<ReturnType<typeof sample> | null>(null)
  let failed = $state(false)
  let copyTimer: ReturnType<typeof setTimeout>
  const result = $derived(compare(s))
  const futileRetries = $derived(ids.filter(id =>
    result[id].extra > 0 && s[id].retry === 0 && s[id].cents > 0
  ))
  const scenario = $derived(encode(s,pick ?? 'both'))
  const edited = $derived(encode({...s,seconds:60,seed:4217},'both') !== encode(original(),'both'))
  const crossText = $derived({
    inside: 'Costs match at '+num(result.crossing ?? 0,6)+(result.crossing === 1 ? ' second.' : ' seconds.'),
    beyond: 'The lines meet beyond this chart at '+num(result.crossing ?? 0,2)+' seconds.',
    parallel: 'Parallel lines. The cost gap stays fixed.',
    identical: 'Both models cost the same at every fix time.',
    origin: 'Costs match only at zero seconds.',
    negative: 'The lines never meet at a nonnegative fix time.'
  }[result.cross])
  function restore() {
    revision++
    const hash = location.hash.slice(1)
    const parsed = decode(hash)
    s = parsed?.s ?? original()
    pick = parsed?.pick ?? null
    // An invalid fragment can arrive while the pick is already null.
    // In that case the scenario effect has no state change to observe.
    if (hash && !parsed) history.replaceState(null, '', location.pathname + location.search)
    error = hash && !parsed ? 'Invalid scenario link. Showing the original example.' : ''
    sampled = settings = method = path = false
  }
  restore()
  $effect(() => {
    const target = location.pathname + location.search + (pick ? '#'+scenario : '')
    if (target !== location.pathname + location.search + location.hash) history.replaceState(null,'',target)
    copied = ''
  })
  $effect(() => {
    if (!sampled) return
    const request = scenario
    results = null
    failed = false
    let worker: Worker | undefined
    const timer = setTimeout(() => {
      worker = new Worker('./worker.js',{type:'module'})
      worker.onmessage = event => { results = event.data; worker?.terminate() }
      worker.onerror = () => { failed = true; worker?.terminate() }
      worker.postMessage(request)
    },120)
    return () => { clearTimeout(timer); worker?.terminate() }
  })
  async function choose(value: Pick | null) {
    error = ''
    if (!value) { s = original(); sampled = settings = path = method = false }
    pick = value
    await tick()
    document.querySelector('h1')?.focus({preventScroll:true})
    window.scrollTo(0,0)
  }
  async function copy() {
    clearTimeout(copyTimer)
    try { await navigator.clipboard.writeText(location.href); copied = 'Link copied' }
    catch { copied = 'Copy the address bar link' }
    copyTimer = setTimeout(()=> copied = '',3500)
  }
  function preset(name:string) {
    const { seconds,seed } = s
    s = {...original(),seconds,seed}
    if (name === 'Repeated failures') { s.A.retry = 0; s.B.retry = 0 }
    if (name === 'Free review') s.pay = 0
  }
  async function edit() {
    settings = true
    await tick()
    document.querySelector<HTMLElement>('#assumptions summary')?.focus()
    document.getElementById('assumptions')?.scrollIntoView({block:'start'})
  }
</script>

<svelte:window onhashchange={restore}/>
<header>
  <div class="brand"><img src="./mark.svg" alt="" width="36" height="36"/>The Second Attempt</div>
  <nav aria-label="Scenario">
    {#if pick}
      <button onclick={copy} class="link">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7 0l4-4a5 5 0 0 0-7-7l-2 2M14 11a5 5 0 0 0-7 0l-4 4a5 5 0 0 0 7 7l2-2"/></svg>
        <span aria-live="polite">{copied || 'Copy link'}</span>
      </button>
      <button onclick={()=>choose(null)} class="link"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3v6h6M3 9a9 9 0 1 1 0 6"/></svg>Reset</button>
    {:else}<span class="by">An experiment by Christopher Chen</span>{/if}
  </nav>
</header>
<main>
  {#if error}<p role="alert">{error}</p>{/if}
  {#if !pick}
    <section class="intro">
      <div class="eyebrow">A cost experiment &nbsp; / &nbsp; Fictional models</div>
      <h1 tabindex="-1">Which model costs less?</h1>
      <p>Run <strong>10,000 tasks</strong>. Each failure gets one retry at the same odds. A reviewer earning <strong>$60 an hour</strong> spends <strong>one minute</strong> fixing each remaining mistake.</p>
      <div class="choices">
        {#each ids as id}
          <button class={'choice '+id} onclick={()=>choose(id)}>
            <span class="choice-title">Model {id}<span class="key" aria-hidden="true"></span></span>
            <span class="price">{s[id].cents}¢ <span>per attempt</span></span>
            <span class="dots" aria-hidden="true">
              {#each Array(100) as _, i}<i class={(i*37)%100 >= s[id].first ? 'miss' : ''}></i>{/each}
            </span>
            <span class="odds"><b>{s[id].first}%</b> first-pass success</span>
            <span class="cta">Pick Model {id} <span aria-hidden="true">→</span></span>
          </button>
        {/each}
      </div>
      <button class="skip" onclick={()=>choose('both')}>Show both</button>
    </section>
  {:else}
    <section class="hero">
      <div>
        <div class="eyebrow">{pick === 'both' ? 'Both models' : 'Your pick · Model '+pick} <span>/</span> {edited?'Edited assumptions':'Fictional example'}</div>
        <h1 tabindex="-1" aria-live="polite">
          {#if result.winner === 'tie'}It’s a tie.
          {:else}<span class={result.winner}>Model {result.winner}</span> saves {money(result.saving)}.{/if}
        </h1>
      </div>
      <div class="assume">
        <b>{num(s.tasks)} {s.tasks===1?'task':'tasks'} · ${s.pay}/hour · {s.retries ? '1 retry' : 'No retry'}</b>
        <button class="edit" onclick={edit}>Edit assumptions <span aria-hidden="true">↘</span></button>
      </div>
    </section>
    <div class="spread">
      <section class="graph">
        <div class="graph-title"><h2>All-in cost</h2><span>USD · Exact expectation</span></div>
        <Plot {s} {result}/>
        <div class="control">
          <label for="time">Time per manual fix</label><output for="time">{s.seconds} sec</output>
          <input id="time" type="range" min="0" max={maxSeconds} step="1" bind:value={s.seconds} aria-valuetext={s.seconds+' seconds'}/>
          <div class="scale">{#each [0,1,2,3,4] as minute}<button aria-pressed={s.seconds===minute*60} onclick={()=>s.seconds=minute*60}>{minute} min</button>{/each}</div>
        </div>
        <p class="cross">
          {#if result.cross === 'inside'}
            {#if result.crossing! < 1}
              <b>Break-even in under one second.</b>
            {:else}
              <b>Break-even {Number.isInteger(result.crossing) ? 'at' : 'near'} {seconds(result.crossing!)} {seconds(result.crossing!) === '1' ? 'second' : 'seconds'}.</b>
            {/if}
            {result.A.slope > result.B.slope ? 'A' : 'B'} needs more manual fixes, so its cost rises faster.
          {:else}{crossText}{/if}
        </p>
      </section>
      <section class="breakdown">
        <div class="graph-title"><h2>Cost breakdown</h2></div>
        <div class="tabs">
          <button aria-pressed={!sampled} onclick={()=>sampled=false}>Exact</button>
          <button aria-pressed={sampled} onclick={()=>sampled=true}>Seeded batches</button>
        </div>
        {#if !sampled}
          <table>
            <thead><tr><th scope="col">Per batch</th>{#each ids as id}<th scope="col" class={id}><i class="key"></i> Model {id}</th>{/each}</tr></thead>
            <tbody>
              <tr><th>Per attempt</th>{#each ids as id}<td>{s[id].cents}¢</td>{/each}</tr>
              <tr><th>First pass / retry</th>{#each ids as id}<td>{s[id].first}% / {s.retries?s[id].retry+'%':'—'}</td>{/each}</tr>
              <tr class="rule"><th>Paid calls</th>{#each ids as id}<td>{num(result[id].calls)}</td>{/each}</tr>
              <tr><th>Of which retries</th>{#each ids as id}<td>{num(result[id].extra)}</td>{/each}</tr>
              <tr><th>Manual fixes</th>{#each ids as id}<td>{num(result[id].fixes)}</td>{/each}</tr>
              <tr class="rule"><th>Call fees</th>{#each ids as id}<td>{money(result[id].fees)}</td>{/each}</tr>
              <tr><th>Labor</th>{#each ids as id}<td>{money(result[id].labor)}</td>{/each}</tr>
            </tbody>
            <tfoot><tr><th>All-in cost</th>{#each ids as id}<td class={id} style:white-space="nowrap">{money(result[id].total)}</td>{/each}</tr></tfoot>
          </table>
          {#if result.saving > 0 && (result.saving < .01 || money(result.A.total) === money(result.B.total))}
            <p class="note">The winner uses unrounded costs. The gap is {num(result.saving * 100, 6)}¢ across the batch.</p>
          {/if}
          <p class="note">Each fix costs <b>{money(s.seconds*s.pay/3600)}</b>. Every mistake is caught and fixed.</p>
        {:else}
          <div class="simulation">
            <p>{batches} batches of {num(s.tasks)} tasks each</p>
            <div aria-live="polite">
              {#if failed}Sampling failed. Exact costs are still available.
              {:else if !results}Sampling…
              {:else}
                {#each results as row,i}
                  <h3 class={ids[i]}>Model {ids[i]} · {money(row.mean)} mean</h3>
                  <p>Middle 90% &nbsp; {money(row.low)} – {money(row.high)}</p>
                {/each}
              {/if}
            </div>
            <div class="seed">
              <Field label="Seed" field="seed" value={s.seed} update={n=>s.seed=n}/>
              <button class="pill" onclick={()=>s.seed=(s.seed+1)>>>0}>Next seed</button>
            </div>
            <p class="note">These ranges show variation across simulated batches. They assume the success rates are known. The chart and savings stay exact.</p>
          </div>
        {/if}
      </section>
    </div>
    {#each ids as id}
      {#if s.retries && s[id].first<100 && s[id].cents*3600>s[id].retry*s.seconds*s.pay}
        <p class="warning"><b>Model {id}</b> · {retryAdvice(s,s[id])}</p>
      {/if}
    {/each}
    <section class="presets">
      <strong>Try a preset</strong>
      {#each ['Independent retries','Repeated failures','Free review'] as name}
        <button class="pill" onclick={()=>preset(name)}>{name}</button>
      {/each}
    </section>
    {#if futileRetries.length}
      {const savings = $derived(futileRetries.map(id => money(s.tasks*(100-s[id].first)*s[id].cents/10000)+' on '+id))}
      <p class="note">{futileRetries.length === 2 ? 'Every retry fails.' : 'Every retry on Model '+futileRetries[0]+' fails.'} Skipping those retries would save {savings.join(' and ')} without adding any manual fixes.</p>
    {/if}
    <details id="assumptions" bind:open={settings}>
      <summary>Edit assumptions</summary>
      <div class="panel">
        <p>All inputs are fictional. Presets restore the original rates and task count, then change the retry odds or pay. Fix time and seed stay put.</p>
        {#key revision}
        <div class="columns">
          <section>
            <h3>Workload</h3>
            <Field label="Tasks" field="tasks" value={s.tasks} update={n=>s.tasks=n}/>
            <Field label="Reviewer pay ($/hour)" field="pay" value={s.pay} update={n=>s.pay=n}/>
            <label class="field">Retries per failure<select bind:value={s.retries}><option value={0}>None</option><option value={1}>One</option></select></label>
          </section>
          {#each ids as id}
            <section aria-label="Model {id} settings">
              <h3 class={id}>Model {id}</h3>
              <Field label="Cents per attempt" field="cents" value={s[id].cents} update={n=>s[id].cents=n}/>
              <Field label="First-pass success (%)" field="first" value={s[id].first} update={n=>s[id].first=n}/>
              <Field label="Retry success after failure (%)" field="retry" disabled={!s.retries} value={s[id].retry} update={n=>s[id].retry=n}/>
              <p class="note">{retryAdvice(s,s[id])}</p>
            </section>
          {/each}
        </div>
        {/key}
        <p>Retry success applies only to tasks that failed once. Hard tasks may fail again, so changing first-pass success leaves the retry rate alone.</p>
        <button class="pill" onclick={()=>{s=original();sampled=false}}>Restore original example</button>
        <button class="pill dark" onclick={async()=>{settings=false;await tick();document.querySelector('h1')?.focus({preventScroll:true});window.scrollTo(0,0)}}>View comparison ↑</button>
      </div>
    </details>
    <details bind:open={path}>
      <summary>Follow one task</summary>
      <div class="panel">
        <p>Branch labels show the odds at that step. The right side shows each outcome’s share of all tasks.</p>
        <div class="trees">
          {#each ids as id}
            {const m = $derived(s[id])}
            <section>
              <h3 class={id}>Model {id} · First attempt</h3>
              <ul class="tree">
                <li>Pass ({m.first}%) <b>{m.first}%</b></li>
                <li>Fail ({100-m.first}%)
                  <ul>
                    {#if s.retries}
                      <li>Retry passes ({m.retry}%) <b>{num((100-m.first)*m.retry/100)}%</b></li>
                      <li>Retry fails ({100-m.retry}%) → fix <b>{num((100-m.first)*(100-m.retry)/100)}%</b></li>
                    {:else}<li>Manual fix <b>{100-m.first}%</b></li>{/if}
                  </ul>
                </li>
              </ul>
            </section>
          {/each}
        </div>
      </div>
    </details>
    <details bind:open={method}>
      <summary>How the costs work</summary>
      <div class="panel">
        <p>Each task pays for a first attempt. With retries on, each first failure adds one paid call. Multiply paid calls by the per-attempt price, then add the remaining failures times the manual cost per fix.</p>
        <p>Cost per completed task equals the batch total divided by the task count. Here that’s {num(result.A.total * 100 / s.tasks, 6)}¢ for A and {num(result.B.total * 100 / s.tasks, 6)}¢ for B.</p>
        <p>Manual cost equals seconds × hourly pay ÷ 3,600. A second of extra work adds {money(result.A.slope*s.tasks/36e6)} to A and {money(result.B.slope*s.tasks/36e6)} to B across this batch. {crossText}</p>
        <h3>When do repeat failures erase A’s advantage?</h3>
        <p>Start with the original one-minute example. A saves $780 on calls, and each manual fix costs $1. B needs four fixes. The totals tie when A needs 784 fixes.</p>
        <p>Of A’s 2,000 first failures, 1,216 must succeed on retry to tie. That’s 60.8%. Change only A’s retry success. At 61%, A saves $4. At 60%, B saves $16.</p>
        <p>With <b>Repeated failures</b>, both models fail every retry. At one minute, A needs 2,000 fixes and B needs 200. B saves $1,020, and the break-even time falls to 26 seconds.</p>
        <p>Every error is detected and manual work always succeeds. No hidden errors, fixed overhead or waiting costs are included. Expected counts can be fractional. Values are rounded for display only.</p>
        <p>Scenario v1 · Seed {s.seed}. All prices and success rates are invented for this experiment. No live model is queried.</p>
      </div>
    </details>
  {/if}
</main>
<footer><span>© Christopher Chen</span><a href="https://www.christopherchen.info/writing/the-token-tax-is-over" rel="noreferrer">The Token Tax Is Over ↗</a></footer>
