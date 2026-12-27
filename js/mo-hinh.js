/* Mô hình 3D của cân xoắn, kích thước thật tính bằng mét, trục y hướng lên.
 * Quả cầu cố định nằm ở phía trước (+z), góc theta mở sang phải.
 */
(function () {
  const { L, A, RAD } = VatLi;
  const Y_THANH = 0.105, Y_NAP = 0.19, Y_DINH = 0.43;
  const MAU = { duong: '#d3263a', am: '#1f5fd0', trung: '#c9cdd2', luc: '#f08a00' };
  const mauDien = (q, on) => !on || !q ? MAU.trung : q > 0 ? MAU.duong : MAU.am;

  // Vẽ thang chia độ nhìn từ trên xuống. Dùng cho cả mặt đế 3D lẫn kính đọc 2D
  function thangDo(g, c, R, { chu, buocSo = 30, mau = '#1d1b22', dai = 0.07 }) {
    g.save(); g.translate(c, c); g.strokeStyle = g.fillStyle = mau;
    for (let d = 0; d < 360; d++) {
      const a = d * RAD, s = Math.sin(a), k = Math.cos(a);
      const l = d % 10 === 0 ? dai : d % 5 === 0 ? dai * 0.7 : dai * 0.42;
      g.lineWidth = R * (d % 10 === 0 ? 0.008 : 0.004);
      g.beginPath(); g.moveTo(s * R, k * R); g.lineTo(s * R * (1 - l), k * R * (1 - l)); g.stroke();
    }
    g.font = `600 ${chu}px "Be Vietnam Pro", "Segoe UI", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let d = 0; d < 360; d += buocSo) { const a = d * RAD, q = R * (1 - dai) - chu * 0.95; g.fillText(d + '°', Math.sin(a) * q, Math.cos(a) * q); }
    g.restore();
  }

  function tao(THREE) {
    const goc = new THREE.Group();
    const std = (color, metalness, roughness, o) => new THREE.MeshStandardMaterial({ color, metalness, roughness, ...o });
    const dong = std('#c8923e', 0.95, 0.28), go = std('#6e3a22', 0, 0.5), sua = std('#5b4326', 0, 0.45);
    const kinh = new THREE.MeshStandardMaterial({ color: '#dff0f2', transparent: true, opacity: 0.13, roughness: 0.05, metalness: 0.1, side: THREE.DoubleSide, depthWrite: false });
    const them = (geo, mat, x = 0, y = 0, z = 0, cha = goc, bong = true) => {
      const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = bong; m.receiveShadow = bong; cha.add(m); return m;
    };
    const tru = (r1, r2, h, n = 64, mo = false) => new THREE.CylinderGeometry(r1, r2, h, n, 1, mo);
    const vong = (r, d) => { const g = new THREE.TorusGeometry(r, d, 12, 96); g.rotateX(Math.PI / 2); return g; };

    // Đế gỗ và mặt chia độ
    them(tru(0.153, 0.16, 0.022, 96), go, 0, 0.011, 0);
    them(vong(0.153, 0.003), dong, 0, 0.021, 0);
    for (let i = 0; i < 3; i++) { const a = i * 2 * Math.PI / 3; them(tru(0.012, 0.014, 0.006, 24), dong, 0.142 * Math.sin(a), 0.002, 0.142 * Math.cos(a)); }
    const cv = document.createElement('canvas'); cv.width = cv.height = 1024;
    const g = cv.getContext('2d'); g.fillStyle = '#fbf7ee'; g.fillRect(0, 0, 1024, 1024);
    thangDo(g, 512, 500, { chu: 34, buocSo: 30 });
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    const mat = new THREE.CircleGeometry(0.134, 96); mat.rotateX(-Math.PI / 2);
    const matDo = them(mat, std('#d8d4cc', 0, 0.9, { map: tex, envMapIntensity: 0.45 }), 0, 0.0226, 0); matDo.castShadow = false;

    // Lồng kính
    const long = [
      them(tru(0.14, 0.14, Y_NAP - 0.022, 96, true), kinh, 0, (Y_NAP + 0.022) / 2, 0, goc, false),
      them(tru(0.14, 0.14, 0.004, 96), kinh, 0, Y_NAP, 0, goc, false),
      them(tru(0.013, 0.013, Y_DINH - Y_NAP - 0.02, 40, true), kinh, 0, (Y_DINH + Y_NAP) / 2, 0, goc, false)];
    long.forEach(m => m.renderOrder = 5);
    them(vong(0.14, 0.0022), dong, 0, Y_NAP, 0); them(vong(0.14, 0.0022), dong, 0, 0.025, 0);
    them(tru(0.016, 0.022, 0.014, 40, true), std('#c8923e', 0.95, 0.28, { side: THREE.DoubleSide }), 0, Y_NAP + 0.008, 0);

    // Đầu xoắn: vành chia độ cố định và núm vặn
    them(tru(0.034, 0.018, 0.014), dong, 0, Y_DINH - 0.008, 0);
    const cv2 = document.createElement('canvas'); cv2.width = cv2.height = 512;
    const g2 = cv2.getContext('2d'); g2.fillStyle = '#fbf7ee'; g2.fillRect(0, 0, 512, 512); thangDo(g2, 256, 250, { chu: 30, buocSo: 90, dai: 0.16 });
    const tex2 = new THREE.CanvasTexture(cv2); tex2.colorSpace = THREE.SRGBColorSpace;
    const mat2 = new THREE.CircleGeometry(0.034, 64); mat2.rotateX(-Math.PI / 2);
    them(mat2, std('#d8d4cc', 0, 0.9, { map: tex2, envMapIntensity: 0.45 }), 0, Y_DINH - 0.0005, 0);
    const num = new THREE.Group(); num.position.y = Y_DINH; goc.add(num);
    them(tru(0.015, 0.016, 0.016, 40), dong, 0, 0.009, 0, num);
    for (let i = 0; i < 20; i++) { const a = i * Math.PI / 10; them(new THREE.BoxGeometry(0.0016, 0.013, 0.0016), dong, 0.0158 * Math.sin(a), 0.009, 0.0158 * Math.cos(a), num); }
    them(new THREE.SphereGeometry(0.006, 24, 16), dong, 0, 0.02, 0, num);
    const kim = new THREE.ConeGeometry(0.0022, 0.016, 12); kim.rotateX(Math.PI / 2);
    them(kim, std('#d3263a', 0, 0.4), 0, 0.003, 0.024, num);
    const vungNum = them(tru(0.045, 0.045, 0.05, 16), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }), 0, 0.012, 0, num, false);

    // Dây treo: dải mảnh để thấy được độ xoắn
    const ND = 90, dayGeo = new THREE.BufferGeometry(), dayPos = new Float32Array((ND + 1) * 6), idx = [];
    for (let i = 0; i < ND; i++) idx.push(2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2);
    dayGeo.setAttribute('position', new THREE.BufferAttribute(dayPos, 3)); dayGeo.setIndex(idx);
    const day = new THREE.Mesh(dayGeo, new THREE.MeshStandardMaterial({ color: '#8d9299', metalness: 0.6, roughness: 0.35, side: THREE.DoubleSide }));
    day.frustumCulled = false; goc.add(day);

    // Thanh ngang
    const thanh = new THREE.Group(); thanh.position.y = Y_THANH; goc.add(thanh);
    const ong = tru(0.0014, 0.0014, L + 0.075, 12); ong.rotateX(Math.PI / 2);
    them(ong, sua, 0, 0, (L - 0.075) / 2, thanh);
    them(new THREE.SphereGeometry(0.0038, 20, 14), dong, 0, 0, 0, thanh);
    const doi = tru(0.012, 0.012, 0.0025, 40); doi.rotateX(Math.PI / 2);
    them(doi, sua, 0, 0, -0.076, thanh);
    const matCau = [std(MAU.trung, 0.35, 0.3), std(MAU.trung, 0.35, 0.3)];
    const q2 = them(new THREE.SphereGeometry(A, 32, 24), matCau[1], 0, 0, L, thanh);
    // Kim chỉ xuống mặt chia độ
    them(tru(0.0004, 0.0004, Y_THANH - 0.03, 6), std('#1d1b22', 0, 0.6), 0, -(Y_THANH - 0.03) / 2 - 0.002, L, thanh);

    // Quả cầu cố định và tay cầm cách điện
    const q1 = them(new THREE.SphereGeometry(A, 32, 24), matCau[0], 0, Y_THANH, L);
    them(tru(0.0016, 0.0016, Y_NAP - Y_THANH + 0.03, 12), std('#e2a640', 0, 0.3), 0, (Y_NAP + Y_THANH + 0.03) / 2 + A * 0.8, L);
    them(new THREE.SphereGeometry(0.007, 24, 16), go, 0, Y_NAP + 0.036, L);

    // Quầng sáng và nhãn điện tích
    function nhan() {
      const c = document.createElement('canvas'); c.width = 256; c.height = 128;
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true, toneMapped: false })); s.scale.set(0.05, 0.025, 1); s.renderOrder = 20;
      let cu = '';
      s.dat = (chu, mau) => {
        if (chu + mau === cu) return; cu = chu + mau;
        const g = c.getContext('2d'); g.clearRect(0, 0, 256, 128);
        g.fillStyle = mau; g.beginPath(); g.roundRect(20, 16, 216, 96, 48); g.fill();
        g.fillStyle = mau === MAU.trung ? '#1d1b22' : '#fff'; g.font = '700 58px "Be Vietnam Pro","Segoe UI",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(chu, 128, 67); t.needsUpdate = true;
      };
      goc.add(s); return s;
    }
    const n1 = nhan(), n2 = nhan();

    // Vectơ lực
    const matLuc = new THREE.MeshBasicMaterial({ color: MAU.luc, toneMapped: false });
    function muiTen() {
      const G = new THREE.Group(), th = tru(0.0016, 0.0016, 1, 12); th.translate(0, 0.5, 0);
      const c = new THREE.ConeGeometry(0.0045, 0.012, 20); c.translate(0, 0.006, 0);
      const a = new THREE.Mesh(th, matLuc), b = new THREE.Mesh(c, matLuc); G.add(a, b); goc.add(G);
      G.dai = l => { a.scale.y = l; b.position.y = l; }; return G;
    }
    const f1 = muiTen(), f2 = muiTen();
    const noi = new THREE.Mesh(tru(0.0006, 0.0006, 1, 8), new THREE.MeshBasicMaterial({ color: '#d3263a' })); goc.add(noi);

    const p1 = new THREE.Vector3(0, Y_THANH, L), p2 = new THREE.Vector3(), h = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
    function capNhat(cx, hien) {
      const phi0 = -cx.alpha;
      thanh.rotation.y = cx.theta; num.rotation.y = phi0;
      const y0 = Y_THANH + 0.003, y1 = Y_DINH;
      for (let i = 0; i <= ND; i++) {
        const u = i / ND, a = cx.theta + (phi0 - cx.theta) * u, x = 0.0011 * Math.cos(a), z = -0.0011 * Math.sin(a), y = y0 + (y1 - y0) * u;
        dayPos.set([x, y, z, -x, y, -z], i * 6);
      }
      dayGeo.attributes.position.needsUpdate = true; dayGeo.computeVertexNormals();
      p2.set(L * Math.sin(cx.theta), Y_THANH, L * Math.cos(cx.theta));
      const on = cx.tichDien;
      [[matCau[0], cx.q1], [matCau[1], cx.q2]].forEach(([m, q]) => { const c = mauDien(q, on); m.color.set(c); m.emissive.set(on && q ? c : '#000'); m.emissiveIntensity = 0.35; });
      const dau = (q, k) => on && q ? `q${k} ${q > 0 ? '+' : '−'}` : `q${k}`;
      n1.dat(dau(cx.q1, '₁'), mauDien(cx.q1, on)); n2.dat(dau(cx.q2, '₂'), mauDien(cx.q2, on));
      n1.visible = n2.visible = hien.nhan;
      h.copy(p2).sub(p1).normalize();
      n1.position.copy(p1).addScaledVector(h, -0.012); n1.position.y += 0.026;
      n2.position.copy(p2).addScaledVector(h, 0.012); n2.position.y += 0.026;
      const F = cx.F; f1.visible = f2.visible = hien.luc && F > 0;
      if (F > 0) {
        const l = Math.min(0.07, 0.03 * Math.sqrt(F / 1e-3)), s = cx.q1 * cx.q2 > 0 ? 1 : -1;
        for (const [f, p, d] of [[f1, p1, -s], [f2, p2, s]]) {
          const v = h.clone().multiplyScalar(d);
          f.quaternion.setFromUnitVectors(up, v); f.position.copy(p).addScaledVector(v, A); f.dai(l);
        }
      }
      noi.visible = hien.r; const d = p1.distanceTo(p2);
      noi.scale.y = d; noi.position.copy(p1).add(p2).multiplyScalar(0.5); noi.quaternion.setFromUnitVectors(up, h);
    }
    return { goc, capNhat, vungNum };
  }

  // Kính đọc: nhìn thẳng từ trên xuống
  let nen = null;
  function veKinhDoc(cv, cx, hien, chu) {
    const D = cv.width, c = D / 2, R = c * 0.97, g = cv.getContext('2d');
    if (!nen || nen.width !== D || nen.phong !== chu) {
      nen = document.createElement('canvas'); nen.width = nen.height = D; nen.phong = chu;
      const n = nen.getContext('2d'); n.fillStyle = '#fbf7ee'; n.beginPath(); n.arc(c, c, R, 0, 7); n.fill();
      thangDo(n, c, R, { chu: D * 0.036, dai: 0.06 });
    }
    g.clearRect(0, 0, D, D); g.drawImage(nen, 0, 0);
    const k = R * 0.72, P = (a, q = 1) => [c + Math.sin(a) * k * q, c + Math.cos(a) * k * q], px = D / 400;
    const doan = (a, b, w, m, dash = []) => { g.strokeStyle = m; g.lineWidth = w * px; g.setLineDash(dash.map(x => x * px)); g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); g.setLineDash([]); };
    g.lineCap = 'round';
    const p1 = P(0), p2 = P(cx.theta);
    // cung theta
    g.strokeStyle = '#7b2d8b'; g.lineWidth = 3 * px; g.beginPath(); g.arc(c, c, k * 0.42, Math.PI / 2, Math.PI / 2 - cx.theta, true); g.stroke();
    g.fillStyle = '#7b2d8b'; g.font = `700 ${17 * px}px "Be Vietnam Pro","Segoe UI",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    const m = P(cx.theta / 2, 0.55); g.fillText('θ', ...m);
    doan([c, c], p1, 1.5, '#8a8690', [5, 5]);
    if (hien.r) doan(p1, p2, 1.8, '#d3263a', [4, 4]);
    doan(P(cx.theta + Math.PI, 0.72), p2, 5, '#a8926a'); doan(P(cx.theta + Math.PI, 0.72), P(cx.theta + Math.PI, 0.8), 14, '#a8926a');
    doan(p2, P(cx.theta, 1.36), 1.4, '#1d1b22');
    g.fillStyle = '#c8923e'; g.beginPath(); g.arc(c, c, 8 * px, 0, 7); g.fill();
    const u = [p2[0] - p1[0], p2[1] - p1[1]], du = Math.hypot(...u) || 1; u[0] /= du; u[1] /= du;
    if (hien.luc && cx.F > 0) {
      const l = Math.min(70, 30 * Math.sqrt(cx.F / 1e-3)) * px, s = cx.q1 * cx.q2 > 0 ? 1 : -1;
      for (const [p, d] of [[p1, -s], [p2, s]]) {
        const e = [p[0] + u[0] * d * l, p[1] + u[1] * d * l]; doan(p, e, 4, MAU.luc);
        const a = Math.atan2(u[1] * d, u[0] * d); g.fillStyle = MAU.luc; g.beginPath(); g.moveTo(e[0] + Math.cos(a) * 11 * px, e[1] + Math.sin(a) * 11 * px);
        g.lineTo(e[0] + Math.cos(a + 2.2) * 8 * px, e[1] + Math.sin(a + 2.2) * 8 * px); g.lineTo(e[0] + Math.cos(a - 2.2) * 8 * px, e[1] + Math.sin(a - 2.2) * 8 * px); g.fill();
      }
    }
    for (const [p, q] of [[p1, cx.q1], [p2, cx.q2]]) {
      const on = cx.tichDien && q; g.fillStyle = mauDien(q, cx.tichDien); g.strokeStyle = '#1d1b22'; g.lineWidth = 1.2 * px;
      g.beginPath(); g.arc(p[0], p[1], 10.3 * px, 0, 7); g.fill(); g.stroke();
      if (on) { g.fillStyle = '#fff'; g.font = `700 ${17 * px}px sans-serif`; g.fillText(q > 0 ? '+' : '−', p[0], p[1] + px); }
    }
  }
  window.MoHinh = { tao, veKinhDoc, MAU };
})();
