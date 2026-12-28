<script lang="ts">
  import { limits, valid } from './model.ts'
  let { label, field, value, update, disabled = false }: {
    label: string; field: keyof typeof limits; value: number
    update: (n:number) => void; disabled?: boolean
  } = $props()
  const id = $props.id()
  let error = $state(false)
  const bounds = $derived(limits[field])
</script>
<div class="field"><label for={id}>{label}</label>
  <input {id} aria-describedby={error ? id+"-error" : undefined} type="number" min={bounds[0]} max={bounds[1]} step="1" inputmode="numeric" required
    {disabled} {value} aria-invalid={error}
    oninput={e => {
      const n = e.currentTarget.valueAsNumber
      error = !valid(field,n)
      if (!error) update(n)
    }}
    onblur={e => { e.currentTarget.value = String(value); error = false }}/>
  {#if error}<small id={id+"-error"} role="alert">Use a whole number from {bounds[0]} to {bounds[1]}. Keeping {value}.</small>{/if}
</div>
