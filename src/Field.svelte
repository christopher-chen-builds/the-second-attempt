<script lang="ts">
  import { limits, valid } from './model.ts'
  let { label, field, value, update, disabled = false }: {
    label: string; field: keyof typeof limits; value: number
    update: (n:number) => void; disabled?: boolean
  } = $props()
  const id = $props.id()
  let invalid = $state<string | null>(null)
  let before: number | undefined
  const bounds = $derived(limits[field])

  function input(event: Event & {currentTarget: HTMLInputElement}) {
    // Keep valid edits live, but never commit a valid prefix of an invalid entry.
    before ??= value
    const el = event.currentTarget
    const ok = /^\d+$/.test(el.value) && valid(field, el.valueAsNumber)
    invalid = ok ? null : el.value
    update(ok ? el.valueAsNumber : before)
  }
</script>
<div class="field"><label for={id}>{label}</label>
  <input {id} aria-describedby={invalid !== null ? id+"-error" : undefined}
    type="number" min={bounds[0]} max={bounds[1]} step="1" inputmode="numeric" required
    {disabled} value={invalid ?? value} aria-invalid={invalid !== null}
    oninput={input}
    onkeydown={e => {
      if (e.key === 'Escape' && before !== undefined) update(before)
      if (e.key === 'Enter' || e.key === 'Escape') e.currentTarget.blur()
    }}
    onblur={e => { e.currentTarget.value = String(value); invalid = null; before = undefined }}/>
  {#if invalid !== null}<small id={id+"-error"} role="alert">Use a whole number from {bounds[0]} to {bounds[1]}. Keeping {value}.</small>{/if}
</div>
