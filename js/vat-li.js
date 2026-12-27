/* Mô hình vật lí của cân xoắn Coulomb. Mọi đại lượng tính theo hệ SI, góc theo radian.
 *
 *   theta : góc giữa quả cầu cố định và quả cầu trên thanh ngang (nhìn từ trên xuống)
 *   alpha : góc đã vặn núm trên đỉnh, theo chiều đẩy hai quả cầu lại gần nhau
 *   Góc xoắn của dây:      phi = theta + alpha
 *   Khoảng cách hai tâm:   r = 2 L sin(theta/2)
 *   Momen của lực điện:    F L cos(theta/2)
 *   Cân bằng:              F L cos(theta/2) = C |phi|
 */
(function (root) {
  const KE = 8.9875e9;      // N.m²/C²
  const L = 0.10;           // cánh tay đòn, m
  const C = 1.425e-4;       // hằng số xoắn, N.m/rad
  const A = 0.005;          // bán kính quả cầu, m
  const W0 = 2 * Math.PI / 2.5; // tần số dao động xoắn riêng (rút ngắn so với thực tế)
  const DAMP = 2 * 0.85 * W0;
  const THETA_MIN = 2 * Math.asin(A / L); // hai quả cầu chạm nhau
  const RAD = Math.PI / 180;

  const khoangCach = th => 2 * L * Math.abs(Math.sin(th / 2));
  const lucCoulomb = (q1, q2, eps, r) => KE * Math.abs(q1 * q2) / (eps * r * r);
  // Độ lớn lực suy ra từ số đọc góc, không dùng định luật Coulomb
  const lucTuGoc = (theta, alpha) => C * Math.abs(theta + alpha) / (L * Math.cos(theta / 2));

  class CanXoan {
    constructor() {
      this.q1 = 20e-9; this.q2 = 20e-9; this.eps = 1;
      this.tichDien = false;
      this.alpha = 0; this.alphaDich = 0;
      this.theta = THETA_MIN; this.omega = 0;
    }
    giaToc() {
      let m = -C * (this.theta + this.alpha);
      if (this.tichDien) {
        const r = khoangCach(this.theta);
        m += KE * this.q1 * this.q2 / (this.eps * r * r) * L * Math.cos(this.theta / 2);
      }
      return m * W0 * W0 / C;
    }
    buoc(dt) {
      const n = Math.max(1, Math.ceil(dt / 0.0015)), h = dt / n;
      for (let i = 0; i < n; i++) {
        const d = this.alphaDich - this.alpha, vmax = 240 * RAD * h;
        this.alpha += Math.max(-vmax, Math.min(vmax, d));
        this.omega = (this.omega + this.giaToc() * h) / (1 + DAMP * h);
        this.theta += this.omega * h;
        const max = 2 * Math.PI - THETA_MIN;
        if (this.theta < THETA_MIN) { this.theta = THETA_MIN; this.omega = 0; }
        if (this.theta > max) { this.theta = max; this.omega = 0; }
      }
    }
    get chamNhau() { return this.theta < THETA_MIN + 1e-6 || this.theta > 2 * Math.PI - THETA_MIN - 1e-6; }
    get canBang() {
      return this.alpha === this.alphaDich && Math.abs(this.omega) < 0.15 * RAD &&
        (this.chamNhau || Math.abs(this.giaToc()) < 0.6 * RAD);
    }
    get r() { return khoangCach(this.theta); }
    get F() { return this.tichDien ? lucCoulomb(this.q1, this.q2, this.eps, this.r) : 0; }
  }

  // Hệ số góc đường thẳng qua gốc toạ độ, phương pháp bình phương tối thiểu
  function hoiQuyQuaGoc(pts) {
    let xy = 0, xx = 0;
    for (const [x, y] of pts) { xy += x * y; xx += x * x; }
    return xx ? xy / xx : 0;
  }

  const api = { KE, L, C, A, RAD, THETA_MIN, CanXoan, khoangCach, lucCoulomb, lucTuGoc, hoiQuyQuaGoc };
  if (typeof module !== 'undefined') module.exports = api; else root.VatLi = api;
})(this);
