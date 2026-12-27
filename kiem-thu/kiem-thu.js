// Chạy: node kiem-thu/kiem-thu.js
const assert = require('assert');
const V = require('../js/vat-li.js'), M = require('../js/marker.js');
const deg = V.RAD;
function on(cx) { let t = 0; while (t < 60) { cx.buoc(1 / 60); t += 1 / 60; if (t > 1 && cx.canBang) return t; } throw Error('không cân bằng'); }

// 1. Lực suy ra từ góc phải khớp định luật Coulomb
for (const [q1, q2, eps, a] of [[20, 20, 1, 0], [20, 20, 1, 126], [20, 20, 1, 567], [50, 50, 1, 0], [50, 50, 1, 720], [10, 20, 1, 60], [5, 5, 1, 0], [-20, -20, 2.1, 90], [20, -20, 1, -90], [30, -20, 1, -120]]) {
  const c = new V.CanXoan(); Object.assign(c, { q1: q1 * 1e-9, q2: q2 * 1e-9, eps, alphaDich: a * deg, tichDien: true });
  if (q1 * q2 < 0) { c.alpha = a * deg; c.theta = -a * deg; }
  const t = on(c), F = V.lucTuGoc(c.theta, c.alpha), sai = F / c.F - 1;
  console.log(`q=${q1},${q2} eps=${eps} alpha=${a}: theta=${(c.theta / deg).toFixed(2)} r=${(c.r * 100).toFixed(2)}cm F=${(F * 1e3).toFixed(3)}mN sai=${(sai * 100).toFixed(2)}% ổn định sau ${t.toFixed(1)}s`);
  assert(!c.chamNhau); assert(Math.abs(sai) < 0.015);
}

// 2. Mẫu marker không được trùng với chính nó khi xoay
for (let k = 1; k < 4; k++) {
  let d = 0;
  for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { let y = r, x = c; for (let j = 0; j < k; j++) [y, x] = [x, 3 - y]; d += M.BITS[y * 4 + x] !== M.BITS[r * 4 + c]; }
  console.log('khoảng cách Hamming khi xoay', k * 90, '=', d); assert(d >= 3);
}

// 3. Dựng ảnh thẻ với tư thế biết trước rồi đo lại
const w = 480, h = 360, f = 0.85 * w, S = 0.1;
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
function ve(ax, ay, az, t, nhieu) {
  const mul = (A, B) => A.map(r => B[0].map((_, j) => r.reduce((s, x, k) => s + x * B[k][j], 0)));
  const [cx, sx, cy, sy, cz, sz] = [Math.cos(ax), Math.sin(ax), Math.cos(ay), Math.sin(ay), Math.cos(az), Math.sin(az)];
  let R = mul(mul([[1, 0, 0], [0, cx, -sx], [0, sx, cx]], [[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]]), [[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]]);
  R = mul([[1, 0, 0], [0, -1, 0], [0, 0, -1]], R); // mặt thẻ hướng về camera
  const s = S / 2, P = [[-s, s], [s, s], [s, -s], [-s, -s]].map(([X, Y]) => { const p = [0, 1, 2].map(i => R[i][0] * X + R[i][1] * Y + t[i]); return [w / 2 + f * p[0] / p[2], h / 2 + f * p[1] / p[2]]; });
  const Hi = M.homography(P, [[0, 0], [6, 0], [6, 6], [0, 6]]), px = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let v = 0;
    for (const dx of [-.25, .25]) for (const dy of [-.25, .25]) {
      const [u, q] = M.chieu(Hi, x + dx, y + dy); let c;
      if (u >= 0 && u < 6 && q >= 0 && q < 6) { const a = Math.floor(u) - 1, b = Math.floor(q) - 1; c = a >= 0 && a < 4 && b >= 0 && b < 4 && M.BITS[b * 4 + a] ? 215 : 35; }
      else if (u > -1 && u < 7 && q > -1 && q < 7) c = 215;
      else c = 120 + 25 * Math.sin(x / 9) * Math.cos(y / 13);
      v += c / 4;
    }
    v = v * (0.75 + 0.4 * x / w) + (rnd() - .5) * nhieu;
    px.set([v, v, v, 255], (y * w + x) * 4);
  }
  return { px, R };
}
const bo = new M.BoNhanDang(w, h);
let thay = 0, tong = 0, gocMax = 0, viTriMax = 0, ms = 0;
for (let i = 0; i < 120; i++) {
  const t = [(rnd() - .5) * .15, (rnd() - .5) * .1, .3 + rnd() * .45];
  const { px, R } = ve(-(rnd() * 65) * deg, (rnd() - .5) * 50 * deg, rnd() * 360 * deg, t, 16);
  const t0 = performance.now(), k = bo.tim(px, f, S); ms += performance.now() - t0; tong++;
  if (!k) continue; thay++;
  const tr = [0, 1, 2].reduce((s, c) => s + [0, 1, 2].reduce((q, r) => q + R[r][c] * k.R[c][r], 0), 0);
  const g = Math.acos(Math.min(1, (tr - 1) / 2)) / deg, d = Math.hypot(...t.map((x, j) => x - k.t[j])) / t[2] * 100;
  if (g > 15) console.log('  sai góc', g.toFixed(1), 'z', t[2].toFixed(2));
  gocMax = Math.max(gocMax, g); viTriMax = Math.max(viTriMax, d);
}
console.log(`marker: thấy ${thay}/${tong}, sai góc lớn nhất ${gocMax.toFixed(1)} độ, sai vị trí lớn nhất ${viTriMax.toFixed(1)}%, ${(ms / tong).toFixed(1)} ms/khung`);
assert(thay > tong * 0.9);
let gia = 0;
for (let i = 0; i < 40; i++) { const px = new Uint8ClampedArray(w * h * 4); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = ((x >> 5) ^ (y >> 5) ^ i) & 1 ? 200 : 40 + rnd() * 30; px.set([v, v, v, 255], (y * w + x) * 4); } if (bo.tim(px, f, S)) gia++; }
console.log('nhận nhầm:', gia); assert.equal(gia, 0);
console.log('ĐẠT');
