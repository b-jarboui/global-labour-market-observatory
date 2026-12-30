/* (c) 2026 Global Labour Market Observatory. All rights reserved. */
"use strict";
function engine(raw) {
const J = new DataView(raw).getUint32(0, true), M = JSON.parse(new TextDecoder().decode(new Uint8Array(raw, 4, J))), X = {};
for (const [k, w, p, n] of M.arrays) X[k] = new (w === 2 ? Uint16Array : Uint32Array)(raw, 4 + J + p, n);
const NI = M.industries.length, NC = M.countries.length, NG = M.isco.length, NY = M.months.length, NS = M.skills.length, CN = X.cells.length, CT = X.n, ST0 = X.start, ID = X.id, FL = X.fl, KT = X.k, ES = X.es, EX = X.ex, EK = X.ek, FV = M.flags;
const CC = new Uint8Array(CN), CM = new Uint8Array(CN), CG = new Uint8Array(CN), CI = new Uint8Array(CN);
for (let i = 0; i < CN; i++) { const k0 = X.cells[i], k = Math.floor(k0 / (NI + 1)), r = Math.floor(k / (NG + 1)); CI[i] = k0 % (NI + 1); CG[i] = k % (NG + 1); CM[i] = r % 12; CC[i] = Math.floor(r / 12); }
const TYPE = Uint8Array.from(M.skills, (s) => s[1]);
const int = (v, lo, hi, d) => (Number.isInteger(v) && v >= lo && v <= hi ? v : d);
function clean(F = {}) {
const f = { m0: int(F.m0, 0, NY - 1, 0), m1: int(F.m1, 0, NY - 1, NY - 1) };
const one = (a, hi) => (Array.isArray(a) && a.length === 1 ? int(a[0], 0, hi, null) : null);
f.g = one(F.isco, NG - 1); f.c = one(F.emi, NC - 1); f.i = one(F.ind, NI - 1);
f.major = Array.isArray(F.major) && /^[1-9]$/.test(F.major[0]) ? String(F.major[0]) : null;
f.types = Array.isArray(F.types) ? F.types.filter((t) => int(t, 0, 5, null) !== null).slice(0, 6) : null;
f.skill = int(F.skill, 0, NS - 1, null);
let mask = 511;
if (F.req === "required") mask &= 1 | 4 | 16;
if (F.req === "preferred") mask &= 2 | 8 | 32;
if (F.where === "requirements") mask &= 1 | 2 | 128;
if (F.where === "duties") mask &= 4 | 8 | 64;
f.mask = mask; f.tm = f.types && f.types.length ? f.types.reduce((a, t) => a | (1 << t), 0) : 63;
return f;
}
const win = (w) => [int(w?.[0], 0, NY - 1, 0), int(w?.[1], 0, NY - 1, NY - 1)];
const MAJ = M.isco.map((g) => g[0][0]);
const usable = (F) => FV.map((v) => (v & F.mask ? 1 : 0));
function match(F) {
const o = [];
for (let i = 0; i < CN; i++) {
if (CM[i] < F.m0 || CM[i] > F.m1 || (F.c !== null && CC[i] !== F.c) || (F.g !== null && CG[i] !== F.g) || (F.i !== null && CI[i] !== F.i)) continue;
if (F.major && !(CG[i] < NG && MAJ[CG[i]] === F.major)) continue;
o.push(i);
}
return o;
}
function counts(keep, F, w) {
const c = new Uint32Array(NS + 3), u = usable(F); let n = 0;
for (const i of keep) {
if (w && (CM[i] < w[0] || CM[i] > w[1])) continue;
n += CT[i];
for (let p = ST0[i]; p < ST0[i + 1]; p++) if (u[FL[p]] && ID[p] < NS && (F.tm >> TYPE[ID[p]] & 1)) c[ID[p]] += KT[p];
}
return { c, n };
}
const sh = (x) => Math.round(x * 1e4) / 1e4, cc = (n) => (n > 0 && n < 10 ? 1 : n);
const sr = (c, n) => (n && !(c > 0 && c < 10) ? sh(c / n) : 0);
const nm = (s) => ({ id: s, name: M.skills[s][0], type: M.skills[s][1] });
function overview(F) {
const keep = match(F), byMonth = new Array(NY).fill(0), byIsco = new Array(NG + 1).fill(0), byEmi = new Array(NC + 1).fill(0), byInd = new Array(NI + 1).fill(0), yh = new Float64Array(256), u = usable(F);
let n = 0, eduStated = 0, degreeReq = 0;
for (const i of keep) {
let k = CT[i];
if (F.skill !== null) { k = 0; for (let p = ST0[i]; p < ST0[i + 1]; p++) if (ID[p] === F.skill && u[FL[p]]) k += KT[p]; }
n += k; byMonth[CM[i]] += k; byIsco[CG[i]] += k; byEmi[CC[i]] += k; byInd[CI[i]] += k;
if (F.skill === null) for (let p = ES[i]; p < ES[i + 1]; p++) { const e = EX[p] >> 8; if (e) { eduStated += EK[p]; if (e & 7) degreeReq += EK[p]; } yh[EX[p] & 255] += EK[p]; }
}
const stated = F.skill === null ? n - yh[255] : 0; let med = null, acc = 0;
if (stated) for (let y = 0; y < 255; y++) { acc += yh[y]; if (acc > Math.floor(stated / 2)) { med = y; break; } }
const { c } = counts(keep, F), idx = [];
for (let s = 0; s < NS; s++) if (c[s] >= 10) idx.push(s);
idx.sort((a, b) => c[b] - c[a]);
return { n: cc(n), companies: F.g === null && F.i === null && !F.major && F.m0 === 0 && F.m1 === NY - 1 ? M.companies[F.c === null ? 0 : F.c + 1] ?? null : null, fields: byIsco.slice(0, NG).filter(Boolean).length, eduStated: cc(eduStated), degreeReq: cc(degreeReq), yrsMedian: med, yrsStated: cc(stated),
byMonth: byMonth.map(cc), byIsco: byIsco.map(cc), byEmi: byEmi.map(cc), byInd: byInd.map(cc), topSkills: idx.slice(0, 20).map((s) => ({ ...nm(s), ads: c[s], share: sr(c[s], n) })) };
}
function trend(F, ids) {
ids = (Array.isArray(ids) ? ids : []).filter((x) => int(x, 0, NS - 1, null) !== null).slice(0, 5);
const tot = new Array(NY).fill(0), hit = ids.map(() => new Array(NY).fill(0)), pos = new Map(ids.map((s, k) => [s, k])), u = usable(F);
for (const i of match(F)) { tot[CM[i]] += CT[i];
for (let p = ST0[i]; p < ST0[i + 1]; p++) { const k = pos.get(ID[p]); if (k !== undefined && u[FL[p]]) hit[k][CM[i]] += KT[p]; } }
return { tot: tot.map(cc), series: hit.map((h) => h.map(cc)) };
}
function shift(F, a, b, k) {
a = win(a); b = win(b); k = int(k, 1, 10, 10);
const keep = match({ ...F, m0: Math.min(a[0], b[0]), m1: Math.max(a[1], b[1]) }), x = counts(keep, F, a), y = counts(keep, F, b), rows = [];
for (let s = 0; s < NS; s++) { const ca = x.c[s], cb = y.c[s]; if (ca + cb < 25) continue;
const pa = x.n ? ca / x.n : 0, pb = y.n ? cb / y.n : 0; rows.push({ s, ca, cb, d: pb - pa }); }
rows.sort((p, q) => q.d - p.d);
const pack = (r) => ({ ...nm(r.s), a: sr(r.ca, x.n), b: sr(r.cb, y.n), ca: cc(r.ca), cb: cc(r.cb), d: sh(r.d) });
return { na: cc(x.n), nb: cc(y.n), up: rows.slice(0, k).map(pack), down: rows.slice(-k).reverse().map(pack) };
}
function matrix(F, groups, skills) {
groups = (Array.isArray(groups) ? groups : []).filter((g) => int(g, 0, NG - 1, null) !== null).slice(0, NG); skills = (Array.isArray(skills) ? skills : []).filter((s) => int(s, 0, NS - 1, null) !== null).slice(0, 12);
const gi = new Map(groups.map((g, k) => [g, k])), si = new Map(skills.map((s, k) => [s, k])), tot = groups.map(() => 0), cell = groups.map(() => skills.map(() => 0)), u = usable(F);
for (const i of match(F)) { const g = gi.get(CG[i]); if (g === undefined) continue; tot[g] += CT[i];
for (let p = ST0[i]; p < ST0[i + 1]; p++) { const s = si.get(ID[p]); if (s !== undefined && u[FL[p]]) cell[g][s] += KT[p]; } }
return { tot: tot.map(cc), cell: cell.map((r) => r.map(cc)) };
}
function requirements(F, a, b) {
a = win(a); b = win(b);
const keep = match(F), years = {}, bands = [[0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0]], band = (y) => (y === 255 ? 5 : y === 0 ? 0 : y <= 2 ? 1 : y <= 5 ? 2 : y <= 9 ? 3 : 4);
for (const i of keep) { const y = M.months[CM[i]].slice(0, 4), m = CM[i], yy = (years[y] = years[y] || {});
for (let p = ES[i]; p < ES[i + 1]; p++) { const e = EX[p] >> 8, r = band(EX[p] & 255), k = EK[p];
const l = !e ? "none" : e & 1 ? "phd" : e & 2 ? "master" : e & 4 ? "bachelor" : e & 8 ? "diploma" : e & 64 ? "vocational" : e & 16 ? "certificate" : "secondary";
yy[l] = (yy[l] || 0) + k; if (m >= a[0] && m <= a[1]) bands[0][r] += k; if (m >= b[0] && m <= b[1]) bands[1][r] += k; } }
for (const y in years) for (const l in years[y]) years[y][l] = cc(years[y][l]);
return { years, bands: bands.map((r) => r.map(cc)) };
}
function growth(F, a, b) {
a = win(a); b = win(b);
const ka = match({ ...F, m0: a[0], m1: a[1] }), kb = match({ ...F, m0: b[0], m1: b[1] }), x = counts(ka, F), y = counts(kb, F);
const out = { na: cc(x.n), nb: cc(y.n), a, b, technical: [], emerging: [], foundation: [], isco: [], ind: [] };
if (x.n < 300 || y.n < 300) return out;
const row = (id, ca, cb) => { const pa = ca / x.n, pb = cb / y.n; return { id, ca, cb, a: pa, b: pb, d: pb - pa, g: ca >= 10 && pa >= 0.0001 ? pb / pa - 1 : null }; };
const min = Math.max(50, Math.ceil(0.005 * y.n));
for (let s = 0; s < NS; s++) {
if (y.c[s] < min && !(x.c[s] < 10 && y.c[s] >= 50)) continue;
if (x.c[s] >= 10 && x.c[s] < 30) continue;
const r = { ...row(s, x.c[s], y.c[s]), ...nm(s) };
if (r.type === 2 || r.type === 5) out.foundation.push(r); else if (r.d > 0) (r.g === null ? out.emerging : out.technical).push(r);
}
const ca = new Float64Array(NG + 1), cb = new Float64Array(NG + 1);
for (const i of ka) ca[CG[i]] += CT[i];
for (const i of kb) cb[CG[i]] += CT[i];
for (let id = 0; id < NG; id++) if (cb[id] >= 50) { const r = row(id, ca[id], cb[id]); if (r.d > 0) out.isco.push(r); }
const ia = new Float64Array(NI + 1), ib = new Float64Array(NI + 1);
for (const i of ka) ia[CI[i]] += CT[i];
for (const i of kb) ib[CI[i]] += CT[i];
for (let id = 0; id < NI; id++) if (ib[id] >= 50) { const r = row(id, ia[id], ib[id]); if (r.d > 0) out.ind.push(r); }
out.technical.sort((p, q) => q.g - p.g || q.cb - p.cb); out.emerging.sort((p, q) => q.b - p.b); out.foundation.sort((p, q) => (q.g ?? -Infinity) - (p.g ?? -Infinity));
out.isco.sort((p, q) => (q.g ?? -Infinity) - (p.g ?? -Infinity) || q.cb - p.cb); out.ind.sort((p, q) => (q.g ?? -Infinity) - (p.g ?? -Infinity) || q.cb - p.cb);
const fd = out.foundation, down = fd.filter((r) => r.g !== null && r.d < 0).slice(-2); out.foundation = [...fd.filter((r) => !down.includes(r)).slice(0, 4), ...down];
out.technical = out.technical.slice(0, 8); out.emerging = out.emerging.slice(0, 6); out.isco = out.isco.slice(0, 6);
for (const k of ["technical", "emerging", "foundation", "isco", "ind"]) out[k] = out[k].map((r) => ({ ...r, a: r.ca > 0 && r.ca < 10 ? 0 : sh(r.a), b: sh(r.b), d: sh(r.d), g: r.g === null ? null : Math.round(r.g * 100) / 100, ca: cc(r.ca), cb: cc(r.cb) }));
return out;
}
const ST = NC + 1, VERSION = "g1", Z = 1.96;
const DIG = M.digital, FAM = ["ai", "advanced", "basic"];
const FMEM = FAM.map((n) => new Set(DIG.filter(([, c]) => (n === "ai" ? c === "ai_development" || c === "applied_ai" : n === "basic" ? c === "basic" : c !== "basic")).map(([i]) => i)));
const FMASK = new Uint8Array(NS + 3); FMEM.forEach((m, k) => m.forEach((i) => (FMASK[i] |= 1 << k)));
const safe = (n) => (n > 0 && n < 10 ? null : n);
const windowsOf = (F, preset) => {
const w = preset === "gpt" ? [[0, 3], [4, 7]] : [[4, 7], [8, 11]];
return w.map(([a, b]) => [Math.max(a, F.m0), Math.min(b, F.m1)]).map(([a, b], i) => (a > b ? w[i] : [a, b]));
};
const wilson = (c, n) => { if (!n || safe(c) === null) return null; const p = c / n, d = 1 + Z * Z / n, h = Z * Math.sqrt(p * (1 - p) / n + Z * Z / (4 * n * n)); return [sh((p + Z * Z / (2 * n) - h) / d), sh((p + Z * Z / (2 * n) + h) / d)]; };
function collect(F, a, b, kind, group) {
const size = kind === "skill" ? NS : kind === "family" ? 3 : 1, H = new Uint32Array(size * 2 * ST), Q = new Uint32Array(size * 8);
const tot = [0, 1].map(() => ({ n: 0, st: new Array(ST).fill(0), q: [0, 0, 0, 0], un: 0 }));
const u = usable(F);
for (let i = 0; i < CN; i++) {
const m = CM[i], w = m >= a[0] && m <= a[1] ? 0 : m >= b[0] && m <= b[1] ? 1 : -1;
if (w < 0 || m < F.m0 || m > F.m1 || (F.c !== null && CC[i] !== F.c) || (F.i !== null && CI[i] !== F.i)) continue;
if (group != null ? CG[i] !== group : (F.g !== null && CG[i] !== F.g) || (F.major && !(CG[i] < NG && MAJ[CG[i]] === F.major))) continue;
const c = CC[i], W = w ? b : a, q = Math.min(3, Math.floor(4 * (m - W[0]) / (W[1] - W[0] + 1))), t = tot[w], k = CT[i];
t.n += k; t.st[c] += k; t.q[q] += k; if (CG[i] === NG) t.un += k;
const add = (id, k) => { H[(id * 2 + w) * ST + c] += k; Q[id * 8 + w * 4 + q] += k; };
if (kind === "degree") { for (let p = ES[i]; p < ES[i + 1]; p++) if ((EX[p] >> 8) & 7) add(0, EK[p]); continue; }
for (let p = ST0[i]; p < ST0[i + 1]; p++) { const s = ID[p]; if (!u[FL[p]]) continue;
if (kind === "skill") { if (s < NS && (F.tm >> TYPE[s] & 1)) add(s, KT[p]); } else if (s >= NS) add(s - NS, KT[p]); }
}
return { a, b, kind, size, H, Q, tot };
}
function judge(C) {
const { H, Q, tot, kind, size } = C, strata = []; let pooled = 0; const kept = [0, 0];
for (let h = 0; h < ST; h++) if (tot[0].st[h] >= 20 && tot[1].st[h] >= 20) { strata.push(h); pooled += tot[0].st[h] + tot[1].st[h]; for (let w = 0; w < 2; w++) kept[w] += tot[w].st[h]; }
const retention = kept.map((n, w) => (tot[w].n ? sh(n / tot[w].n) : 0)), common = retention.every((x) => x >= 0.4), na = tot[0].n, nb = tot[1].n, rows = [];
const adj = (o, hs, pool) => { const r = [0, 0]; for (const h of hs) { const k = (tot[0].st[h] + tot[1].st[h]) / pool; for (let w = 0; w < 2; w++) r[w] += k * H[o + w * ST + h] / tot[w].st[h]; } return r; };
for (let id = 0; id < size; id++) {
const o = id * 2 * ST; let ca = 0, cb = 0; for (let h = 0; h < ST; h++) { ca += H[o + h]; cb += H[o + ST + h]; }
if (!ca && !cb) continue;
const pa = na ? ca / na : 0, pb = nb ? cb / nb : 0, ad = common ? adj(o, strata, pooled) : [pa, pb], [aa, bb] = ad, d = bb - aa, rawd = pb - pa;
let pos = 0, neg = 0, Kq = 0;
for (let q = 0; q < 4; q++) { const x = Q[id * 8 + q], y = Q[id * 8 + 4 + q]; if (y >= 5) pos++;
if (tot[0].q[q] >= 50 && tot[1].q[q] >= 50) { const ch = y / tot[1].q[q] - x / tot[0].q[q]; if (ch < 0) neg++; if (Math.sign(ch) === Math.sign(d) && ch !== 0) Kq++; } }
const vol = na >= 300 && nb >= 300 && Math.max(ca, cb) >= 50, conflict = common && Math.sign(rawd) !== Math.sign(d) && Math.abs(rawd) > 1e-4 && Math.abs(d) > 1e-4;
let status = !vol ? "Insufficient data" : !common || conflict ? "Coverage-limited" : "Provisional", cls = "none";
if (vol && common && !conflict) {
if (aa < 0.005 && bb >= 0.01 && d >= 0.005 && cb >= 50 && pos >= 3) cls = "emerging";
else if (ca >= 30 && cb >= 50 && aa >= 0.005 && d >= 0.005 && d / aa >= 0.25 && pos >= 3) cls = "growing";
else if (ca >= 50 && aa >= 0.01 && d <= -0.005 && d / aa <= -0.25 && neg >= 3) cls = "declining";
}
const loo = [];
if (vol) for (const s of strata) { const hs = strata.filter((h) => h !== s), pool = hs.reduce((v, h) => v + tot[0].st[h] + tot[1].st[h], 0); if (!pool || na - tot[0].st[s] < 300 || nb - tot[1].st[s] < 300) continue; const r = adj(o, hs, pool); loo.push({ excluded: s, d: r[1] - r[0] }); }
const agree = loo.length && loo.every((x) => Math.sign(x.d) === Math.sign(d));
if (status === "Provisional" && Kq >= 3 && Math.abs(d) >= 0.005 && Math.sign(rawd) === Math.sign(d) && agree) status = "Stronger evidence";
const hid = safe(ca) === null || safe(cb) === null;
const score = 0.4 * Math.min(Math.abs(d) * 20, 1) + 0.2 * Math.min(Math.max(aa, bb) / 0.1, 1) + 0.25 * Kq / 4 + 0.15 * ((Math.sign(rawd) === Math.sign(d) ? 0.5 : 0) + (agree ? 0.5 : 0));
rows.push({ id, ca, cb, pa, pb, ad, d, hid, status, cls, Kq, loo, rare: Math.max(ca, cb) >= 10 && Math.max(ca, cb) < 50, score });
}
rows.sort((x, y) => Math.abs(y.d) - Math.abs(x.d));
const pack = (r) => { const o = r.id * 2 * ST;
const src = []; if (!r.hid) for (let h = 0; h < ST; h++) { const n0 = tot[0].st[h], n1 = tot[1].st[h]; if (n0 < 30 || n1 < 30) continue; const x = safe(H[o + h]), y = safe(H[o + ST + h]); src.push({ source: h, na: n0, nb: n1, ca: x, cb: y, a: x === null ? null : sh(x / n0), b: y === null ? null : sh(y / n1) }); }
return { ...(kind === "skill" ? nm(r.id) : { id: kind === "family" ? FAM[r.id] : "degree", name: kind === "family" ? FAM[r.id] : "Degree mentions" }), ca: safe(r.ca), cb: safe(r.cb), a: safe(r.ca) === null || !na ? null : sh(r.pa), b: safe(r.cb) === null || !nb ? null : sh(r.pb),
adjusted: common && !r.hid ? r.ad.map(sh) : null, d: r.hid ? null : sh(r.d), intervals: [wilson(r.ca, na), wilson(r.cb, nb)], status: r.status, classification: r.cls, K: r.Kq, src, loo: r.hid ? [] : r.loo.map((l) => ({ ...l, d: sh(l.d) })),
priority: r.status === "Stronger evidence" && !r.hid ? Math.round(100 * r.score) : null, rare: r.rare }; };
return { rows, pack, head: { a: C.a, b: C.b, na: cc(na), nb: cc(nb), retention, common, coverage: tot.map((t) => ({ unclassified: safe(t.un), src: t.st.map(safe) })), version: VERSION, taxonomy: M.taxonomy } };
}
function evidence(F, preset, ids) {
const [a, b] = windowsOf(F, preset), J = judge(collect(F, a, b, "skill")), pick = new Map(), take = (l, k) => l.slice(0, k).forEach((r) => pick.set(r.id, r));
if (Array.isArray(ids)) take(J.rows.filter((r) => ids.slice(0, 12).includes(r.id)), 12);
else {
for (const c of ["emerging", "growing", "declining"]) take(J.rows.filter((r) => r.cls === c), 20);
const cand = J.rows.filter((r) => r.cls !== "none"); take(cand.filter((r) => r.status === "Stronger evidence"), 20); take(cand.filter((r) => r.status === "Provisional"), 20);
take(J.rows.filter((r) => r.cb >= 50), 4); take(J.rows.filter((r) => r.rare), 12); take(J.rows.filter((r) => r.status === "Coverage-limited"), 20);
take(J.rows.filter((r) => FMASK[r.id] & 2), 12);
}
return { ...J.head, rows: J.rows.filter((r) => pick.has(r.id)).map((r) => ({ ...J.pack(r), digital: !!(FMASK[r.id] & 2) })) };
}
function monitor(F, preset) {
const [a, b] = windowsOf(F, preset), out = [];
for (let g = 0; g < NG; g++) { if ((F.g !== null && F.g !== g) || (F.major && MAJ[g] !== F.major)) continue; const J = judge(collect(F, a, b, "family", g)); if (J.head.na || J.head.nb) out.push({ id: g, ...J.head, rows: J.rows.map((r) => { const p = J.pack(r); delete p.src; delete p.loo; return p; }) }); }
const ok = (r) => r && (r.status === "Provisional" || r.status === "Stronger evidence"), adv = (x) => x.rows.find((r) => r.id === "advanced");
return out.sort((x, y) => { const p = adv(x), q = adv(y), vx = x.common && ok(p), vy = y.common && ok(q); return Number(vy) - Number(vx) || (vx && vy ? Math.abs(q.d || 0) - Math.abs(p.d || 0) : x.id - y.id); });
}
function qualifications(F, preset) {
const [a, b] = windowsOf(F, preset), keep = match(F), ord = [0, 1, 2, 3, 6, 4, 5];
const out = [a, b].map(() => ({ n: 0, stated: 0, highest: Array(8).fill(0), mentions: Array(7).fill(0), experience: Array(6).fill(0), cross: Array.from({ length: 8 }, () => Array(6).fill(0)), h: new Uint32Array(256) }));
for (const i of keep) { const m = CM[i], w = m >= a[0] && m <= a[1] ? 0 : m >= b[0] && m <= b[1] ? 1 : -1; if (w < 0) continue;
const t = out[w]; t.n += CT[i];
for (let p = ES[i]; p < ES[i + 1]; p++) { const e = EX[p] >> 8, y = EX[p] & 255, k = EK[p], l = e ? ord.findIndex((x) => e & (1 << x)) + 1 : 0, bd = y === 255 ? 5 : y === 0 ? 0 : y <= 2 ? 1 : y <= 5 ? 2 : y <= 9 ? 3 : 4;
if (e) t.stated += k; t.highest[l] += k; for (let x = 0; x < 7; x++) if (e & (1 << x)) t.mentions[x] += k; t.experience[bd] += k; t.cross[l][bd] += k; t.h[y] += k; } }
const hide = (xs) => { const r = xs.map(safe); if (r.filter((x) => x === null).length === 1) { const c = xs.map((n, i) => ({ n, i })).filter((x) => r[x.i] !== null && x.n > 0).sort((p, q) => p.n - q.n)[0]; if (c) r[c.i] = null; } return r; };
const qt = (h, n, q) => { const k = Math.floor((n - 1) * q); let s = 0; for (let y = 0; y < 255; y++) { s += h[y]; if (s > k) return y; } return null; };
const cert = !F.types || !F.types.length || F.types.includes(3) ? judge(collect({ ...F, types: [3], tm: 8 }, a, b, "skill")) : null, deg = judge(collect(F, a, b, "degree"));
return { a, b, periods: out.map((t) => { const n = t.n - t.h[255], small = t.highest.some((v) => v > 0 && v < 10) || t.mentions.some((v) => v > 0 && v < 10);
return { n: cc(t.n), stated: safe(t.stated), experienceStated: safe(n), quartiles: n >= 100 ? [0.25, 0.5, 0.75].map((q) => qt(t.h, n, q)) : null, highest: small ? t.highest.map(() => null) : t.highest, mentions: small ? t.mentions.map(() => null) : t.mentions, experience: hide(t.experience), cross: t.cross.map(hide) }; }),
certifications: cert ? cert.rows.slice(0, 15).map(cert.pack) : [], degree: { ...deg.head, rows: deg.rows.map(deg.pack) } };
}
function series(F, target = {}) {
const fam = target.kind === "family" ? FAM.indexOf(target.id) : -1, id = fam < 0 ? int(target.id, 0, NS - 1, null) : null; if (fam < 0 && id === null) throw new Error("unknown target");
const keep = match(F), tot = new Array(NY).fill(0), hit = new Array(NY).fill(0);
const u = usable(F), want = fam >= 0 ? NS + fam : id;
for (const i of keep) { tot[CM[i]] += CT[i]; for (let p = ST0[i]; p < ST0[i + 1]; p++) if (ID[p] === want && u[FL[p]]) hit[CM[i]] += KT[p]; }
const s = (x) => x.slice(F.m0, F.m1 + 1);
return { months: s(M.months), tot: s(tot).map(safe), hits: s(hit).map(safe), share: s(hit).map((c, j) => (tot[j + F.m0] >= 30 && safe(c) !== null ? sh(c / tot[j + F.m0]) : null)) };
}
const OPS = {
load: () => ({ meta: { built: M.built, isco: M.isco, isco_major: M.isco_major, emirates: M.countries, industries: M.industries, months: M.months, skills: M.skills, info: M.info,
coverage: { packed_ads: M.ads, postings: M.mentions, companies: M.companies[0], countries: M.allCountries, skills: M.allSkills } } }),
overview: (a) => overview(clean(a.F)), trend: (a) => trend(clean(a.F), a.ids), shift: (a) => shift(clean(a.F), a.a, a.b, a.k), matrix: (a) => matrix(clean(a.F), a.groups, a.skills),
requirements: (a) => requirements(clean(a.F), a.a, a.b), growth: (a) => growth(clean(a.F), a.a, a.b),
evidence: (a) => evidence(clean(a.F), a.preset, a.ids), qualifications3: (a) => qualifications(clean(a.F), a.preset), monitor3: (a) => monitor(clean(a.F), a.preset), monthly3: (a) => series(clean(a.F), a.target),
};
return OPS;
}
let ready=null;
const open=async()=>{const p=[79,115,244,227,225,143,116,123,201,127,225,236,181,98,233,18,162,212,18,170,21,105,75,72,63,199,225,110,204,110,53,223,227,120,21,200,5,35,221,224,48,115,77,71,133,83,132,217],q=[2,104,43,220,139,14,160,168,10,159,83,66,180,179,34,74,203,41,64,127,252,87,39,126,252,12,235,183,141,246,153,115,236,37,8,202,11,240,154,173,18,29,176,136,130,53,49,37],h=new TextEncoder().encode(self.location.hostname),s=new Uint8Array(48+h.length);for(let i=0;i<48;i++)s[i]=q[i]^p[47-i];s.set(h,48);
const r=await fetch("atlas.dat"+self.location.search);if(!r.ok)throw new Error("The dashboard could not be loaded.");const d=new Uint8Array(await r.arrayBuffer()),k=await crypto.subtle.importKey("raw",await crypto.subtle.digest("SHA-256",s),"AES-GCM",false,["decrypt"]);
let t;try{t=await crypto.subtle.decrypt({name:"AES-GCM",iv:d.subarray(0,12)},k,d.subarray(12));}catch(e){throw new Error("This dashboard only works at its original address.");}
return engine(await new Response(new Blob([t]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).arrayBuffer());};
onmessage=async({data:{id,op,args}})=>{try{const o=await(ready||(ready=open()));if(!Object.hasOwn(o,op))throw new Error("Unknown request");postMessage({id,ok:true,r:o[op](args||{})});}catch(e){postMessage({id,ok:false,err:e.message});}};
