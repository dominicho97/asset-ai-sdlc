const usd = new Intl.NumberFormat('en-US', {style:'currency', currency:'USD', currencyDisplay:'code'});
export function moneyInput(cents: number) {
  const value = BigInt(cents);
  return String(value / 100n) + '.' + String(value % 100n).padStart(2, '0');
}
export function money(cents: number) {
  const [whole, fraction] = moneyInput(cents).split('.');
  return usd.formatToParts(BigInt(whole)).map(part=>part.type==='fraction' ? fraction : part.value).join('');
}
export const percent = (value: number) => new Intl.NumberFormat('en-US', {style:'percent'}).format(value / 100);
export function dateOnly(value: string | null) {
  if (!value) return '—';
  return new Intl.DateTimeFormat('en-US', {dateStyle:'medium', timeZone:'UTC'}).format(new Date(value + 'T00:00:00Z'));
}
