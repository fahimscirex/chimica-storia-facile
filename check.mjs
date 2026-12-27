// Controllo della guida: bun check.mjs (non va pubblicato)
import { readFileSync } from 'node:fs';
import assert from 'node:assert';
const el = () => ({ dataset: {}, style: {}, classList: { add() {}, remove() {} }, setAttribute() {}, removeAttribute() {}, addEventListener() {} });
Object.assign(globalThis, { window: globalThis, addEventListener() {}, location: { hash: '' }, innerWidth: 1200, document: { ...el(), querySelector: el, querySelectorAll: () => [], body: el(), documentElement: el() } });
for (const f of ['parole', 'chimica', 'storia', 'app']) (0, eval)(readFileSync(new URL(f + '.js', import.meta.url), 'utf8'));
const { atoms, CALC, right, parse, num, md, FIG, byId, frasi, termini } = GUIDA, bad = [], L = [...CHIMICA, ...STORIA];
const usate = new Set();
assert.equal(new Set(L.map(l => l.id)).size, 24);
for (const l of L) {
  for (const k of termini(l)) { usate.add(k); if (!PAROLE[k]) bad.push(`${l.id}: parola senza spiegazione "${k}"`); else if (PAROLE[k][2] !== l.id[0]) bad.push(`${l.id}: "${k}" è dell'altra materia`); }
  for (const s of frasi(l.b)) if (/\*\*|\[\[|\]\]|[{}]/.test(md(s))) bad.push(`${l.id}: segni rimasti in ${s.slice(0, 90)}`);
  for (const b of l.b) {
    if (b.f && !FIG[b.f]) bad.push(`${l.id}: figura ${b.f}`);
    if (b.t) b.t.forEach((r, i) => r.length !== b.t[0].length && bad.push(`${l.id}: tabella, riga ${i}`));
    if (typeof b === 'object' && !Object.keys(b).every(k => 'hlsgkmxetcf'.includes(k))) bad.push(`${l.id}: blocco ${Object.keys(b)}`);
  }
  for (const [q, o, why] of l.q) if (!q || o.length < 3 || new Set(o).size !== o.length || !why) bad.push(`${l.id}: domanda "${q}"`);
  if (l.q.length < 4 || !l.o.length || !l.en) bad.push(`${l.id}: mancano domande o inglese`);
}
for (const [k, v] of Object.entries(PAROLE)) if (k !== k.toLowerCase() || v.length !== 3 || !v[0] || !v[1] || !'cs'.includes(v[2])) bad.push('parola ' + k);
for (const [t, , , id] of DATE) if (!byId[id]) bad.push('data ' + t);
assert.deepEqual(DATE.map(d => d[0]), DATE.map(d => d[0]).sort((a, b) => a - b), 'date in ordine');
assert.equal(new Set(PERSONE.map(p => p[0])).size, PERSONE.length);
assert.deepEqual(atoms('Ca(OH)2'), { Ca: 1, O: 2, H: 2 }); assert.deepEqual(atoms('C6H12O6'), { C: 6, H: 12, O: 6 }); assert.deepEqual(atoms('H2SO4'), { H: 2, S: 1, O: 4 });
assert.equal(parse('2,5'), 2.5); assert.equal(parse('−5'), -5); assert(Number.isNaN(parse('due'))); assert(Number.isNaN(parse('')));
for (const [k, [, gen]] of Object.entries(CALC)) for (let i = 0; i < 3000; i++) {
  const x = gen(), last = x.s.at(-1).split(/[=:]/).at(-1);
  if (!(Number.isFinite(x.a) && right(x.a, x.a) && right(parse(num(x.a)), x.a) && right(parse(last.replace(/[^\d,.−–-]/g, '')), x.a) && !right(x.a * 1.05 + .05, x.a) && (k === 'kelvin' || x.a > 0))) { bad.push(`${k}: ${JSON.stringify(x)}`); break; }
}
console.log('termini mai usati nelle lezioni:', Object.keys(PAROLE).filter(k => !usate.has(k)).join(', ') || 'nessuno');
console.log(bad.length ? bad.join('\n') : `OK: ${L.length} lezioni, ${Object.keys(PAROLE).length} parole, ${L.reduce((n, l) => n + l.q.length, 0)} domande, ${Object.keys(CALC).length} tipi di calcolo`);
process.exit(bad.length ? 1 : 0);
