// The small calculation on the start page: quantity / output per day x 8 h x people x wage
const $ = id => document.getElementById(id), read = id => { const v = $(id).value.trim(); return /^\d{1,3}(\.\d{3})+(,\d+)?$|^\d+([.,]\d+)?$/.test(v) ? Number(/,|\.\d{3}(\.|$)/.test(v) ? v.replace(/\./g, '').replace(',', '.') : v) : NaN };
const show = (id, x, digits, unit) => $(id).textContent = Number.isFinite(x) ? x.toLocaleString('de-DE', { minimumFractionDigits: unit === '€' ? 2 : 0, maximumFractionDigits: digits }) + ' ' + unit : '–';
const draw = () => {
  const m = read('c-menge'), dauer = m / read('c-leistung') * 8, stunden = dauer * read('c-personen'), kosten = stunden * read('c-lohn');
  show('r-dauer', dauer, 1, 'h'); show('r-stunden', stunden, 1, 'h'); show('r-kosten', kosten, 2, '€'); show('r-ep', kosten / m, 2, '€');
};
$('calc').addEventListener('input', draw); $('calc').addEventListener('submit', e => e.preventDefault());
