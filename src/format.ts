export function num(n: number, digits = 4) {
  return n.toLocaleString('en-US',{ maximumFractionDigits: digits })
}
export function money(n: number) {
  if (n > 0 && n < .005) return '<$0.01'
  return n.toLocaleString('en-US',{style:'currency', currency:'USD',
    minimumFractionDigits:Number.isInteger(n) ? 0 : 2, maximumFractionDigits:2})
}
export function seconds(n: number) {
  return n > 0 && n < 1 ? '<1' : num(n,0)
}
