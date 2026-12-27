/* Điều khiển thí nghiệm, ba chế độ xem, bảng số liệu và đồ thị. */
(function () {
  const $ = id => document.getElementById(id), { RAD, KE } = VatLi;
  const so = (x, n = 1) => x.toLocaleString('vi-VN', { minimumFractionDigits: n, maximumFractionDigits: n }).replace('-', '−');
  const cx = new VatLi.CanXoan(), hien = { luc: true, r: true, nhan: true };
  let henBao;
  function bao(chu, nut, viec) {
    const b = $('bao'); b.textContent = chu;
    if (nut) { const n = document.createElement('button'); n.textContent = nut; n.onclick = () => { viec(); b.classList.remove('hien'); }; b.append(n); }
    b.classList.add('hien'); clearTimeout(henBao); henBao = setTimeout(() => b.classList.remove('hien'), nut ? 8000 : 5000);
  }
  if (!window.THREE) { $('goiY').textContent = 'Không tải được thư viện 3D. Hãy kết nối Internet rồi tải lại trang.'; return; }

  /* ---------- Cảnh 3D ---------- */
  const san = $('san'), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(35, 1, 0.01, 20);
  const ren = new THREE.WebGLRenderer({ canvas: $('canh'), antialias: true, alpha: true });
  ren.setPixelRatio(Math.min(devicePixelRatio, 2)); ren.setClearColor(0, 0);
  ren.shadowMap.enabled = true; ren.shadowMap.type = THREE.PCFSoftShadowMap;
  ren.toneMapping = THREE.ACESFilmicToneMapping; ren.toneMappingExposure = 1.05; ren.xr.enabled = true;
  { // ánh sáng phòng để kim loại có phản chiếu
    const p = new THREE.Scene(); p.background = new THREE.Color('#b9b2bd');
    const den = (x, y, z, w, h, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(i, i, i * 0.95), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); p.add(m); };
    den(0, 5, 0, 5, 5, 6); den(5, 2, 2, 2, 4, 5); den(-5, 1.5, 1, 1.5, 4, 3); den(0, -4, 0, 9, 9, 0.25);
    const g = new THREE.PMREMGenerator(ren); scene.environment = g.fromScene(p, 0.03).texture; g.dispose();
  }
  const neo = new THREE.Group(), xoay = new THREE.Group(); // neo: vị trí trong thế giới; xoay: dựng đứng và tỉ lệ
  neo.add(xoay); scene.add(neo);
  const mh = MoHinh.tao(THREE); xoay.add(mh.goc);
  const mt = new THREE.DirectionalLight('#fff', 2); mt.position.set(0.3, 0.9, 0.45); mt.castShadow = true;
  mt.shadow.mapSize.set(1024, 1024); Object.assign(mt.shadow.camera, { left: -.4, right: .4, top: .5, bottom: -.4, near: .1, far: 2.5 }); mt.shadow.bias = -0.0005; mt.shadow.radius = 4;
  xoay.add(mt, mt.target);
  const bong = new THREE.Mesh(new THREE.CircleGeometry(0.6, 64), new THREE.ShadowMaterial({ opacity: 0.28 })); bong.rotation.x = -Math.PI / 2; bong.receiveShadow = true; xoay.add(bong);
  const ban = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.02, 96), new THREE.MeshStandardMaterial({ color: '#b98d6b', roughness: 0.75 })); ban.position.y = -0.0115; ban.receiveShadow = true; xoay.add(ban);
  const dich = new THREE.Mesh(new THREE.RingGeometry(0.06, 0.075, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#d64fe8' })); dich.matrixAutoUpdate = false; dich.visible = false; scene.add(dich);

  let cheDo = '3d', tiLe = 1;
  const quy = { a: 0.35, b: 0.42, d: 1.05 }; // góc quay, góc nâng, khoảng cách
  function datCam() {
    const w = san.clientWidth, h = san.clientHeight, dx = quy.d * Math.max(1, 0.85 * h / w);
    cam.fov = 35; cam.aspect = w / h; cam.near = 0.01; cam.far = 20;
    cam.position.set(Math.sin(quy.a) * Math.cos(quy.b) * dx, 0.2 + Math.sin(quy.b) * dx, Math.cos(quy.a) * Math.cos(quy.b) * dx);
    cam.lookAt(0, 0.215, 0); cam.updateProjectionMatrix();
  }
  function co() {
    if (ren.xr.isPresenting) return;
    const w = san.clientWidth, h = san.clientHeight; if (!w || !h) return;
    ren.setSize(w, h, false); if (cheDo === '3d') datCam(); else if (cheDo === 'the') camVideo();
  }
  const quanSat = new ResizeObserver(co); quanSat.observe(san);

  function datTiLe(t) { tiLe = Math.max(0.2, Math.min(3, t)); xoay.scale.setScalar(tiLe); }
  function phong(k) { if (cheDo === '3d') { quy.d = Math.max(0.35, Math.min(2.2, quy.d / k)); datCam(); } else datTiLe(tiLe * k); }

  // Kéo để xoay cảnh, kéo trên núm đồng để vặn, chụm hai ngón để phóng
  const tro = new Map(), tia = new THREE.Raycaster(); let vanNum = null, chum = 0;
  $('canh').addEventListener('pointerdown', e => {
    $('canh').setPointerCapture(e.pointerId); tro.set(e.pointerId, [e.clientX, e.clientY]);
    if (tro.size === 2) { vanNum = null; const [a, b] = [...tro.values()]; chum = Math.hypot(a[0] - b[0], a[1] - b[1]); return; }
    const r = san.getBoundingClientRect();
    tia.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), cam);
    if (neo.visible && tia.intersectObject(mh.vungNum).length) vanNum = { x: e.clientX, a: +$('alpha').value };
  });
  $('canh').addEventListener('pointermove', e => {
    const p = tro.get(e.pointerId); if (!p) return;
    const dx = e.clientX - p[0], dy = e.clientY - p[1]; tro.set(e.pointerId, [e.clientX, e.clientY]);
    if (tro.size === 2) { const [a, b] = [...tro.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (chum) phong(d / chum); chum = d; }
    else if (vanNum) datAlpha(vanNum.a - (e.clientX - vanNum.x));
    else if (cheDo === '3d') { quy.a -= dx * 0.008; quy.b = Math.max(0.03, Math.min(1.53, quy.b + dy * 0.006)); datCam(); }
  });
  for (const t of ['pointerup', 'pointercancel']) $('canh').addEventListener(t, e => { tro.delete(e.pointerId); vanNum = null; chum = 0; });
  $('canh').addEventListener('wheel', e => { e.preventDefault(); phong(Math.exp(-e.deltaY * 0.001)); }, { passive: false });
  $('to').onclick = () => phong(1.2); $('nho').onclick = () => phong(1 / 1.2);
  $('gap').onclick = () => { const g = $('app').classList.toggle('gap'); $('gap').textContent = g ? 'Hiện bảng' : 'Ẩn bảng'; $('gap').setAttribute('aria-expanded', !g); };

  /* ---------- AR thẻ marker ---------- */
  const video = $('video'), CANH_THE = 0.1; let luong = null, bo = null, cvx = null, thayLuc = 0, coThe = false, dung = false, khung = -1, luot = 0;
  let dsCam = [], camSo = -1;
  const tieuCu = (w, h) => 0.85 * Math.max(w, h);
  function camVideo() {
    const vw = video.videoWidth, vh = video.videoHeight; if (!vw) return;
    const w = san.clientWidth, h = san.clientHeight, s = Math.max(w / vw, h / vh);
    cam.fov = 2 * Math.atan(h / (2 * s * tieuCu(vw, vh))) / RAD; cam.aspect = w / h; cam.position.set(0, 0, 0); cam.quaternion.identity(); cam.updateProjectionMatrix();
  }
  function tatCam() { luong && luong.getTracks().forEach(t => t.stop()); luong = null; video.srcObject = null; }
  async function moCam(id) {
    const n = ++luot; tatCam();
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw { name: 'KhongAnToan' };
    const l = await navigator.mediaDevices.getUserMedia({ audio: false, video: { width: { ideal: 1280 }, height: { ideal: 960 }, ...(id ? { deviceId: { exact: id } } : { facingMode: { ideal: 'environment' } }) } });
    if (n !== luot || cheDo !== 'the') { l.getTracks().forEach(t => t.stop()); return; }
    luong = l; video.srcObject = l; await video.play(); camVideo();
    dsCam = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'videoinput');
    camSo = dsCam.findIndex(d => d.deviceId === l.getVideoTracks()[0].getSettings().deviceId);
    $('doiCam').hidden = dsCam.length < 2;
  }
  $('doiCam').onclick = () => { camSo = (camSo + 1) % dsCam.length; coThe = false; moCam(dsCam[camSo].deviceId).catch(loiCam); };
  function loiCam(e) {
    const c = { NotAllowedError: 'Trình duyệt chưa được phép dùng camera. Hãy cấp quyền ở biểu tượng cạnh thanh địa chỉ.', NotFoundError: 'Không tìm thấy camera trên máy này.', NotReadableError: 'Camera đang được ứng dụng khác sử dụng.', KhongAnToan: 'Trình duyệt chỉ cho dùng camera khi trang mở bằng địa chỉ https://' };
    chuyen('3d'); bao(c[e.name] || 'Không mở được camera (' + (e.name || e) + ').');
  }
  $('xoayThe').onclick = () => { dung = !dung; $('xoayThe').textContent = dung ? 'Đặt nằm mô hình' : 'Dựng đứng mô hình'; huongThe(); };
  // Thẻ nằm trên bàn: trục đứng của mô hình trùng pháp tuyến thẻ. Thẻ cầm đứng: trùng cạnh dọc của thẻ
  function huongThe() { xoay.rotation.x = dung ? 0 : Math.PI / 2; xoay.position.set(0, dung ? -0.1 : 0, 0); }

  const vM = new THREE.Matrix4(), vP = new THREE.Vector3(), vQ = new THREE.Quaternion(), vS = new THREE.Vector3();
  function doThe(now) {
    const vw = video.videoWidth, vh = video.videoHeight; if (!vw || video.readyState < 2) return;
    if (video.currentTime !== khung) {
      khung = video.currentTime;
      const k = 480 / Math.max(vw, vh), w = Math.round(vw * k), h = Math.round(vh * k);
      if (!bo || bo.w !== w || bo.h !== h) { const c = document.createElement('canvas'); c.width = w; c.height = h; cvx = c.getContext('2d', { willReadFrequently: true }); bo = new Marker.BoNhanDang(w, h); camVideo(); }
      cvx.drawImage(video, 0, 0, w, h);
      const kq = bo.tim(cvx.getImageData(0, 0, w, h).data, tieuCu(w, h), CANH_THE);
      if (kq) {
        const { R, t } = kq; // đổi từ hệ y xuống, z ra trước sang hệ của three.js
        vM.set(R[0][0], R[1][0], R[2][0], t[0], -R[0][1], -R[1][1], -R[2][1], -t[1], -R[0][2], -R[1][2], -R[2][2], -t[2], 0, 0, 0, 1);
        vM.decompose(vP, vQ, vS);
        const lech = vP.distanceTo(neo.position) / t[2], goc = vQ.angleTo(neo.quaternion);
        const a = !coThe || lech > 0.3 ? 1 : Math.min(1, 0.25 + lech * 12 + goc * 1.5);
        neo.position.lerp(vP, a); neo.quaternion.slerp(vQ, a); coThe = true; thayLuc = now;
      }
    }
    if (now - thayLuc > 600) coThe = false;
    neo.visible = coThe; $('goiY').textContent = coThe ? '' : 'Đưa trọn thẻ marker vào khung hình, đủ sáng và không bị che viền trắng';
  }

  /* ---------- AR mặt bàn (WebXR) ---------- */
  let phien = null, nguon = null, daDat = false;
  async function moXR() {
    if (!navigator.xr || !(await navigator.xr.isSessionSupported('immersive-ar').catch(() => false))) {
      bao(isSecureContext ? 'Máy này không hỗ trợ AR mặt bàn (cần Android có ARCore và Chrome). Hãy dùng AR thẻ marker.' : 'AR mặt bàn cần trang mở bằng địa chỉ https://'); return;
    }
    let s;
    try { s = await navigator.xr.requestSession('immersive-ar', { requiredFeatures: ['hit-test'], optionalFeatures: ['dom-overlay'], domOverlay: { root: $('app') } }); }
    catch (e) { bao('Không mở được AR mặt bàn. Hãy cập nhật ứng dụng Google Play Services for AR.'); return; }
    chuyen('ban'); phien = s; daDat = false; neo.visible = false; document.body.classList.add('xr');
    s.addEventListener('end', () => { phien = nguon = null; dich.visible = false; document.body.classList.remove('xr'); if (cheDo === 'ban') chuyen('3d'); });
    s.addEventListener('select', () => {
      if (daDat || !dich.visible) return;
      neo.position.setFromMatrixPosition(dich.matrix); const c = ren.xr.getCamera().position;
      neo.rotation.set(0, Math.atan2(c.x - neo.position.x, c.z - neo.position.z), 0); neo.visible = daDat = true; dich.visible = false;
    });
    try {
      ren.xr.setReferenceSpaceType('local'); await ren.xr.setSession(s);
      nguon = await s.requestHitTestSource({ space: await s.requestReferenceSpace('viewer') });
    } catch (e) { s.end(); bao('Không khởi động được AR mặt bàn trên máy này.'); }
  }
  for (const e of [document.querySelector('header'), $('bang'), $('nutAR'), $('bao')]) e.addEventListener('beforexrselect', ev => ev.preventDefault());
  $('datLai').onclick = () => { daDat = false; neo.visible = false; };
  $('thoatAR').onclick = () => chuyen('3d');

  /* ---------- Chuyển chế độ ---------- */
  function chuyen(m) {
    if (cheDo === 'the' && m !== 'the') { luot++; tatCam(); }
    cheDo = m; if (m !== 'ban' && phien) phien.end();
    document.querySelectorAll('#cheDo button').forEach(b => b.setAttribute('aria-pressed', b.dataset.m === m));
    document.body.classList.toggle('cam', m === 'the');
    ban.visible = m === '3d'; $('goiY').textContent = '';
    $('xoayThe').hidden = m !== 'the'; if (m !== 'the') $('doiCam').hidden = true; $('datLai').hidden = m !== 'ban'; $('thoatAR').hidden = m === '3d';
    neo.position.set(0, 0, 0); neo.quaternion.identity(); xoay.rotation.x = 0; xoay.position.set(0, 0, 0); neo.visible = m === '3d'; coThe = false;
    datTiLe(m === 'the' ? 0.35 : 1); if (m === '3d') co(); if (m === 'the') huongThe();
  }
  document.querySelectorAll('#cheDo button').forEach(b => b.onclick = () => {
    const m = b.dataset.m; if (m === cheDo) return;
    if (m === 'ban') moXR(); else { chuyen(m); if (m === 'the') { $('goiY').textContent = 'Đang mở camera…'; moCam().catch(loiCam); } }
  });

  /* ---------- Điều khiển ---------- */
  const nC = q => (q > 0 ? '+' : '') + so(q, 0) + ' nC';
  function datAlpha(a) { a = Math.max(-150, Math.min(720, Math.round(a))); $('alpha').value = a; cx.alphaDich = a * RAD; $('va').textContent = so(a, 0) + '°'; }
  let hutCu = false;
  function doiDien() {
    const a = +$('q1').value, b = +$('q2').value; cx.q1 = a * 1e-9; cx.q2 = b * 1e-9;
    $('vq1').textContent = nC(a); $('vq2').textContent = nC(b);
    $('vq1').style.color = a > 0 ? MoHinh.MAU.duong : MoHinh.MAU.am; $('vq2').style.color = b > 0 ? MoHinh.MAU.duong : MoHinh.MAU.am;
    const hut = a * b < 0;
    if (hut && !hutCu) { tich(false); datAlpha(-90); bao('Hai điện tích trái dấu sẽ hút nhau. Núm đã được vặn −90° để tách hai quả cầu. Chờ thanh đứng yên rồi tích điện.'); }
    if (!hut && hutCu) { tich(false); datAlpha(0); }
    hutCu = hut;
  }
  function tich(on) { cx.tichDien = on; $('tich').textContent = on ? 'Khử điện hai quả cầu' : 'Tích điện cho hai quả cầu'; }
  $('q1').oninput = $('q2').oninput = doiDien;
  $('alpha').oninput = e => datAlpha(+e.target.value);
  $('buocAlpha').onclick = e => e.target.dataset.d && datAlpha(+$('alpha').value + +e.target.dataset.d);
  $('moc').onclick = e => { if (!e.target.dataset.a) return; if (hutCu) { bao('Bộ số liệu của Coulomb dùng cho hai điện tích cùng dấu.'); return; } datAlpha(+e.target.dataset.a); };
  $('tich').onclick = () => tich(!cx.tichDien);
  $('eps').onchange = e => cx.eps = +e.target.value;
  $('hLuc').onchange = e => hien.luc = e.target.checked; $('hR').onchange = e => hien.r = e.target.checked; $('hNhan').onchange = e => hien.nhan = e.target.checked;
  document.querySelectorAll('#the button').forEach(b => b.onclick = () => {
    document.querySelectorAll('#the button').forEach(x => { x.setAttribute('aria-selected', x === b); $('t-' + x.dataset.t).hidden = x !== b; });
    if (b.dataset.t === 'dt') veDoThi();
  });

  /* ---------- Số liệu ---------- */
  const KHOA = 'can-xoan-coulomb'; let ds = [];
  try { ds = JSON.parse(localStorage.getItem(KHOA)) || []; } catch (e) { }
  const luu = () => { try { localStorage.setItem(KHOA, JSON.stringify(ds)); } catch (e) { } };
  const tinh = d => ({ r: VatLi.khoangCach(d.theta * RAD), F: VatLi.lucTuGoc(d.theta * RAD, d.alpha * RAD) });
  $('ghi').onclick = () => {
    if (!cx.tichDien || !cx.q1 || !cx.q2) return bao('Hãy chọn q₁, q₂ khác 0 và tích điện trước khi đo.');
    if (cx.chamNhau) return bao('Hai quả cầu đang chạm nhau nên không đo được lực. Hãy khử điện và vặn lại núm.');
    if (!cx.canBang) return bao('Thanh ngang chưa đứng yên. Chờ cân bằng rồi ghi.');
    const sai = $('saiSo').checked, th = cx.theta / RAD;
    const theta = sai ? Math.round((th + (Math.random() - 0.5) * 0.5) * 2) / 2 : Math.round(th * 100) / 100;
    ds.push({ q1: +$('q1').value, q2: +$('q2').value, eps: cx.eps, alpha: Math.round(cx.alpha / RAD), theta, xong: !$('tuTinh').checked });
    luu(); veBang(); bao(`Đã ghi lần đo ${ds.length}: θ = ${so(theta, sai ? 1 : 2)}°, α = ${so(ds[ds.length - 1].alpha, 0)}°`);
  };
  function veBang() {
    const tb = $('bangSo').tBodies[0]; tb.textContent = ''; $('trong').hidden = ds.length > 0; $('csv').disabled = $('xoa').disabled = !ds.length;
    ds.forEach((d, i) => {
      const { r, F } = tinh(d), tr = tb.insertRow();
      const o = [i + 1, `${so(d.q1, 0)} | ${so(d.q2, 0)}${d.eps > 1 ? ' (ε ' + so(d.eps) + ')' : ''}`, so(d.alpha, 0) + '°', so(d.theta) + '°', so(r * 100, 2)];
      for (const x of o) tr.insertCell().textContent = x;
      const c = tr.insertCell();
      if (d.xong) c.textContent = so(F * 1e3, 2);
      else {
        const n = document.createElement('input'); n.type = 'text'; n.inputMode = 'decimal'; n.placeholder = 'F = ?'; n.setAttribute('aria-label', 'Lực F lần đo ' + (i + 1) + ', đơn vị mN');
        n.onchange = () => {
          const v = parseFloat(n.value.replace(',', '.')); if (isNaN(v)) return;
          if (Math.abs(v / (F * 1e3) - 1) <= 0.05) { d.xong = true; luu(); veBang(); bao('Đúng. F = ' + so(F * 1e3, 2) + ' mN'); }
          else { n.classList.add('sai'); bao('Chưa đúng. Kiểm tra đổi góc ra radian, L ra mét và đơn vị mN = 10⁻³ N.'); }
        }; c.append(n);
      }
      const x = document.createElement('button'); x.textContent = '×'; x.setAttribute('aria-label', 'Xoá lần đo ' + (i + 1));
      x.onclick = () => { const cu = ds.slice(); ds.splice(i, 1); luu(); veBang(); bao('Đã xoá một lần đo.', 'Hoàn tác', () => { ds = cu; luu(); veBang(); }); };
      tr.insertCell().append(x);
    });
    if (!$('t-dt').hidden) veDoThi();
  }
  $('xoa').onclick = () => { const cu = ds; ds = []; luu(); veBang(); bao('Đã xoá toàn bộ số liệu.', 'Hoàn tác', () => { ds = cu; luu(); veBang(); }); };
  $('csv').onclick = () => {
    const f = (x, n) => x.toFixed(n).replace('.', ',');
    const t = '\ufeffLần;q1 (nC);q2 (nC);epsilon;alpha (độ);theta (độ);r (cm);F (mN)\r\n' + ds.map((d, i) => { const { r, F } = tinh(d); return [i + 1, d.q1, d.q2, f(d.eps, 1), d.alpha, f(d.theta, 1), f(r * 100, 2), d.xong ? f(F * 1e3, 3) : ''].join(';'); }).join('\r\n');
    const a = document.createElement('a'), u = URL.createObjectURL(new Blob([t], { type: 'text/csv' })); a.href = u; a.download = 'so-lieu-can-xoan.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(u), 1000);
  };

  /* ---------- Đồ thị ---------- */
  let loai = 'r2';
  $('loai').onclick = e => { if (!e.target.dataset.g) return; loai = e.target.dataset.g; document.querySelectorAll('#loai button').forEach(b => b.setAttribute('aria-pressed', b === e.target)); veDoThi(); };
  function veDoThi() {
    const svg = $('do'), W = svg.clientWidth, H = 290; if (!W) return;
    const co = ds.filter(d => d.xong).map(d => ({ ...d, ...tinh(d) })), cuoi = co[co.length - 1]; let P = [], nx = '';
    const tich = d => Math.abs(d.q1 * d.q2);
    if (loai === 'r' || loai === 'r2') P = co.filter(d => tich(d) === tich(cuoi) && d.eps === cuoi.eps).map(d => [loai === 'r' ? d.r * 100 : 1 / (d.r * d.r), d.F * 1e3]);
    else if (loai === 'q') P = co.filter(d => d.eps === cuoi.eps && Math.abs(d.r / cuoi.r - 1) < 0.06).map(d => [tich(d), d.F * 1e3]);
    else P = co.map(d => [tich(d) * 1e-18 / (d.eps * d.r * d.r) * 1e13, d.F * 1e3]);
    const nhan = { r: 'r (cm)', r2: '1/r² (1/m²)', q: '|q₁q₂| (nC²)', k: '|q₁q₂|/(εr²) (10⁻¹³ C²/m²)' }[loai];
    const nac = m => { const p = 10 ** Math.floor(Math.log10(m / 4)); return [1, 2, 5, 10].map(x => x * p).find(x => m / x <= 5); };
    const mx = Math.max(...P.map(p => p[0]), 1e-9) * 1.12, my = Math.max(...P.map(p => p[1]), 1e-9) * 1.15, coP = P.length > 0;
    const x0 = 46, y0 = H - 44, X = v => x0 + v / mx * (W - x0 - 14), Y = v => y0 - v / my * (y0 - 26);
    let s = '';
    if (coP) {
      const sx = nac(mx), sy = nac(my), sl = b => Math.max(0, -Math.floor(Math.log10(b) + 1e-9));
      for (let v = 0; v <= mx; v += sx) s += `<path d="M${X(v)} 26V${y0}" stroke="#ece8ef"/><text x="${X(v)}" y="${y0 + 17}" text-anchor="middle">${so(v, sl(sx))}</text>`;
      for (let v = sy; v <= my; v += sy) s += `<path d="M${x0} ${Y(v)}H${W - 14}" stroke="#ece8ef"/><text x="${x0 - 6}" y="${Y(v) + 4}" text-anchor="end">${so(v, sl(sy))}</text>`;
    }
    s += `<path d="M${x0} 20V${y0}H${W - 10}" fill="none" stroke="#1d1b22" stroke-width="1.5"/><text x="${x0 - 40}" y="13" font-weight="600">F (mN)</text><text x="${W - 12}" y="${H - 6}" text-anchor="end" font-weight="600">${nhan}</text>`;
    if (P.length > 1) {
      let d = '';
      if (loai === 'r') { const a = VatLi.hoiQuyQuaGoc(P.map(([r, F]) => [1 / (r * r), F])); for (let i = 0; i <= 80; i++) { const r = mx * (0.05 + 0.95 * i / 80), F = a / (r * r); if (F <= my) d += (d ? 'L' : 'M') + X(r) + ' ' + Y(F); } }
      else { const a = VatLi.hoiQuyQuaGoc(P), m = Math.min(mx, my / a); d = `M${X(0)} ${Y(0)}L${X(m)} ${Y(a * m)}`; }
      s += `<path d="${d}" fill="none" stroke="#7b2d8b" stroke-width="2.5"/>`;
    }
    s += P.map(p => `<circle cx="${X(p[0])}" cy="${Y(p[1])}" r="5.5" fill="#f08a00" stroke="#fff" stroke-width="1.5"/>`).join('');
    svg.innerHTML = s;
    const it = P.length < 2;
    if (!co.length) nx = 'Chưa có điểm nào. Hãy ghi số đo ở tab Thí nghiệm' + (ds.length ? ' và tính đúng F ở tab Số liệu.' : '.');
    else if (loai === 'r') nx = it ? 'Cần thêm lần đo với cùng điện tích và r khác.' : 'Đường cong nét liền là hàm F = A/r² khớp với các điểm đo. Khi r giảm, F tăng rất nhanh.';
    else if (loai === 'r2') nx = it ? 'Cần thêm lần đo với cùng điện tích và r khác.' : 'Các điểm nằm gần một đường thẳng qua gốc toạ độ: F tỉ lệ nghịch với r².';
    else if (loai === 'q') nx = it ? 'Cần các lần đo có điện tích khác nhau nhưng r gần bằng nhau (lệch dưới 6% so với lần đo cuối). Chỉnh α để đưa θ về giá trị cũ.' : 'Các điểm nằm gần một đường thẳng qua gốc toạ độ: F tỉ lệ thuận với |q₁q₂|.';
    if (loai !== 'k' || !co.length) $('nx').textContent = nx;
    else {
      const k = VatLi.hoiQuyQuaGoc(P) * 1e10, b = document.createElement('b'); b.textContent = `k = ${so(k / 1e9, 2)}·10⁹ N·m²/C²`;
      $('nx').replaceChildren(b, document.createElement('br'), `Tính từ ${P.length} lần đo, lệch ${so(Math.abs(k / KE - 1) * 100)}% so với giá trị 8,99·10⁹.` + (it ? ' Đo thêm để kết quả tin cậy hơn.' : ''));
    }
  }
  const qsDo = new ResizeObserver(() => $('t-dt').hidden || veDoThi()); qsDo.observe($('do'));

  /* ---------- Vòng lặp ---------- */
  let truoc = 0, phong2 = false; document.fonts && document.fonts.ready.then(() => phong2 = true);
  function chu(id, t) { if ($(id).textContent !== t) $(id).textContent = t; }
  ren.setAnimationLoop((now, frame) => {
    const dt = Math.min(0.05, (now - truoc) / 1000 || 0); truoc = now;
    cx.buoc(dt);
    if (cheDo === 'the') doThe(now);
    if (frame && phien) {
      if (!daDat && nguon) {
        const h = frame.getHitTestResults(nguon)[0], p = h && h.getPose(ren.xr.getReferenceSpace());
        dich.visible = !!p; if (p) dich.matrix.fromArray(p.transform.matrix);
      }
      chu('goiY', daDat ? '' : dich.visible ? 'Chạm vào màn hình để đặt cân tại vòng tròn' : 'Rê máy chậm quanh mặt bàn để tìm mặt phẳng');
    }
    mh.capNhat(cx, hien); ren.render(scene, cam);
    if (!$('t-tn').hidden) MoHinh.veKinhDoc($('kinh'), cx, hien, phong2);
    chu('oTheta', so(Math.round(cx.theta / RAD * 2) / 2) + '°'); chu('oAlpha', so(cx.alpha / RAD, 0) + '°'); chu('oR', so(cx.r * 100) + ' cm');
    const cb = cx.canBang;
    chu('tt', !cb ? 'Đang dao động…' : cx.chamNhau ? 'Hai quả cầu chạm nhau' : cx.tichDien ? 'Cân bằng, có thể đọc số' : 'Chưa tích điện'); $('tt').className = cb && cx.tichDien && !cx.chamNhau ? 'ok' : '';
  });
  doiDien(); datAlpha(0); veBang(); chuyen('3d');
  $('thoatAR').hidden = true;
})();
