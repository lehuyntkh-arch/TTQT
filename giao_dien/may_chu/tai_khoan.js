// Tài khoản, mật khẩu riêng từng người, phiên đăng nhập.
// Mật khẩu băm scrypt N=2^17, r=8, p=1 (mức OWASP), muối 16 byte riêng từng người; phiên và mã mời chỉ lưu bản băm SHA-256.
const crypto = require('crypto');
const N = 1 << 17, R = 8, P = 1, DAI = 32;
const PHUT = 60000, GIO = 60 * PHUT;
const NGHI = 8 * GIO, TOI_DA = 24 * GIO, HAN_MOI = 72 * GIO, KHOA = 15 * PHUT, SAI_TOI_DA = 5, SAI_TEN = 20;
const VAI = ['quan_tri', 'chuyen_vien', 'chi_xem'];
const bam = function (s) { return crypto.createHash('sha256').update(String(s)).digest('hex'); };
const loi = function (ma, tin) { const e = new Error(tin); e.ma = ma; return e; };

let hang = Promise.resolve(); // mỗi lần băm tốn khoảng 128 MB: chạy lần lượt để máy nhỏ không hết bộ nhớ
const scrypt = function (mk, muoi) {
  const viec = hang.then(function () { return new Promise(function (r, l) { crypto.scrypt(mk.normalize('NFKC'), muoi, DAI, { N: N, r: R, p: P, maxmem: 200 * 1024 * 1024 }, function (e, k) { e ? l(e) : r(k); }); }); });
  hang = viec.catch(function () {});
  return viec;
};

module.exports = function taoTaiKhoan(kho, gio) {
  gio = gio || Date.now;
  const ds = function () { return kho.doc('nguoi_dung', []); };
  const luu = function () { kho.ghi('nguoi_dung', ds()); };
  const phien = function () { return kho.doc('phien', {}); };
  const chuanTen = function (t) { return String(t || '').trim().toLowerCase().normalize('NFC'); };
  const tim = function (ten) { const t = chuanTen(ten); return ds().find(function (u) { return u.ten === t; }); };
  const sai = new Map(); // khóa tạm nằm trong bộ nhớ: khởi động lại máy thì đếm lại
  const xet = function (k, toiDa) { const s = sai.get(k); if (s && s.het > gio() && s.so >= toiDa) throw loi(429, 'Sai quá nhiều lần. Thử lại sau ' + Math.ceil((s.het - gio()) / PHUT) + ' phút.'); };
  const danhSai = function (k) { const s = sai.get(k); sai.set(k, s && s.het > gio() ? { so: s.so + 1, het: gio() + KHOA } : { so: 1, het: gio() + KHOA }); if (sai.size > 5000) sai.delete(sai.keys().next().value); };
  const kiemMK = function (mk, u) {
    const s = String(mk || '');
    if (s.length < 10) throw loi(400, 'Mật khẩu cần ít nhất 10 ký tự.');
    if (s.length > 200) throw loi(400, 'Mật khẩu quá dài.');
    if ((u.ten.length > 3 && chuanTen(s).indexOf(u.ten) >= 0) || /^(.)\1+$/.test(s) || /^(0123456789|1234567890|matkhau|password|qwertyuiop)/i.test(s)) throw loi(400, 'Mật khẩu quá dễ đoán. Ghép vài từ không liên quan với nhau.');
    return s;
  };
  const datMK = async function (u, mk) { const m = crypto.randomBytes(16); u.muoi = m.toString('hex'); u.bam = (await scrypt(kiemMK(mk, u), m)).toString('hex'); u.moi = null; };
  const GIA = crypto.randomBytes(16); // tên không có thật vẫn băm một lần, thời gian trả lời như nhau
  const dungMK = async function (u, mk) {
    const k = await scrypt(String(mk || '').slice(0, 200), u && u.muoi ? Buffer.from(u.muoi, 'hex') : GIA);
    return !!(u && u.bam) && crypto.timingSafeEqual(k, Buffer.from(u.bam, 'hex'));
  };
  const congKhai = function (u) { return { ten: u.ten, ho_ten: u.ho_ten, vai: u.vai, khoa: !!u.khoa, cho_kich_hoat: !u.bam, han_moi: u.moi ? u.moi.het : null, lan_cuoi: u.lan_cuoi || null }; };
  const moPhien = function (u) {
    const ma = crypto.randomBytes(32).toString('base64url'), p = phien();
    Object.keys(p).forEach(function (k) { if (p[k].het < gio()) delete p[k]; });
    p[bam(ma)] = { ten: u.ten, tao: gio(), het: gio() + NGHI }; kho.ghi('phien', p);
    u.lan_cuoi = gio(); luu();
    return ma;
  };
  const dongHet = function (ten, tru) { const p = phien(); Object.keys(p).forEach(function (k) { if (p[k].ten === ten && k !== tru) delete p[k]; }); kho.ghi('phien', p); };
  const conQuanTri = function (tru) { return ds().some(function (u) { return u.vai === 'quan_tri' && !u.khoa && u.bam && u.ten !== tru; }); };
  const daCai = function () { return ds().some(function (u) { return u.vai === 'quan_tri'; }); };
  const maMoi = function (u) { const ma = crypto.randomBytes(9).toString('base64url').replace(/[-_]/g, 'x').slice(0, 12); u.moi = { bam: bam(ma), het: gio() + HAN_MOI }; return ma.replace(/(.{4})(?=.)/g, '$1-'); };
  const taoU = function (o) {
    const ten = chuanTen(o.ten), ho = String(o.ho_ten || '').trim().replace(/\s+/g, ' ');
    if (!/^[a-z0-9][a-z0-9._-]{1,30}$/.test(ten)) throw loi(400, 'Tên đăng nhập gồm 2 đến 31 chữ thường không dấu, số, dấu chấm, gạch.');
    if (!ho || ho.length > 60) throw loi(400, 'Ghi họ tên (tối đa 60 ký tự).');
    if (VAI.indexOf(o.vai) < 0) throw loi(400, 'Chọn vai trò.');
    if (tim(ten)) throw loi(409, 'Tên đăng nhập này đã có.');
    return { ten: ten, ho_ten: ho, vai: o.vai, tao: gio(), khoa: false };
  };

  return {
    VAI: VAI, congKhai: congKhai,
    chuaCo: function () { return !daCai(); },
    khoiTao: async function (o, maCai, ip) { // lần đầu mở trang: mã cài đặt do bộ cài in ra
      if (daCai()) throw loi(409, 'Hệ thống đã có quản trị.');
      xet('cai|' + ip, SAI_TOI_DA);
      if (!maCai || bam(String(o.ma || '').trim()) !== bam(maCai)) { danhSai('cai|' + ip); throw loi(403, 'Mã cài đặt chưa đúng. Xem mã ở cửa sổ cài đặt hoặc file cai_dat/.env, dòng TTQT_MA_CAI_DAT.'); }
      const u = taoU({ ten: o.ten, ho_ten: o.ho_ten, vai: 'quan_tri' }); await datMK(u, o.mat_khau);
      if (daCai()) throw loi(409, 'Hệ thống đã có quản trị.');
      ds().push(u); return { u: u, ma: moPhien(u) };
    },
    dangNhap: async function (ten, mk, ip) {
      const t = chuanTen(ten), k1 = 'dn|' + t + '|' + ip, k2 = 'dn|' + t; xet(k1, SAI_TOI_DA); xet(k2, SAI_TEN);
      danhSai(k1); danhSai(k2); // đếm trước khi băm để nhiều yêu cầu gửi cùng lúc không lách được
      const u = tim(t), dung = await dungMK(u, mk);
      if (!dung || u.khoa) throw loi(401, 'Tên đăng nhập hoặc mật khẩu chưa đúng.');
      sai.delete(k1); sai.delete(k2);
      return { u: u, ma: moPhien(u) };
    },
    kichHoat: async function (ten, maMoiVao, mk, ip) {
      const k = 'kh|' + ip; xet(k, SAI_TOI_DA);
      const u = tim(ten), b = bam(String(maMoiVao || '').replace(/[-\s]/g, ''));
      if (!u || u.khoa || !u.moi || u.moi.het < gio() || u.moi.bam !== b) { danhSai(k); throw loi(403, 'Mã mời chưa đúng hoặc đã hết hạn. Xin quản trị mã mới.'); }
      kiemMK(mk, u); u.moi = null; await datMK(u, mk); dongHet(u.ten); luu();
      return { u: u, ma: moPhien(u) };
    },
    xemPhien: function (ma) {
      if (!ma) return null; const p = phien(), k = bam(ma), x = p[k]; if (!x) return null;
      const u = tim(x.ten), t = gio();
      if (!u || u.khoa || x.het < t || x.tao + TOI_DA < t) { delete p[k]; kho.ghi('phien', p); return null; }
      if (x.het - t < NGHI - 10 * PHUT) { x.het = t + NGHI; kho.ghi('phien', p); }
      return u;
    },
    dangXuat: function (ma) { const p = phien(); delete p[bam(ma || '')]; kho.ghi('phien', p); },
    doiMK: async function (u, cu, moi, ma, ip) {
      const k = 'dn|' + u.ten + '|' + ip; xet(k, SAI_TOI_DA); danhSai(k);
      if (!await dungMK(u, cu)) throw loi(403, 'Mật khẩu hiện tại chưa đúng.');
      sai.delete(k); await datMK(u, moi); luu(); dongHet(u.ten, bam(ma));
    },
    danhSach: function () { return ds().map(congKhai); },
    timTen: function (t) { const u = tim(t); return u && !u.khoa ? congKhai(u) : null; },
    them: function (o) { const u = taoU(o), ma = maMoi(u); ds().push(u); luu(); return { u: congKhai(u), ma_moi: ma }; },
    capLaiTaiMay: function (ten) { const u = tim(ten); u.bam = null; u.muoi = null; u.khoa = false; const ma = maMoi(u); dongHet(u.ten); luu(); return ma; },
    sua: function (ai, ten, o) {
      const u = tim(ten); if (!u) throw loi(404, 'Không có người dùng này.');
      const boQT = (o.vai && o.vai !== 'quan_tri') || o.khoa === true;
      if (u.vai === 'quan_tri' && boQT && !conQuanTri(u.ten)) throw loi(400, 'Phải còn ít nhất một quản trị.');
      if (o.vai) { if (VAI.indexOf(o.vai) < 0) throw loi(400, 'Vai trò không hợp lệ.'); u.vai = o.vai; }
      if (typeof o.khoa === 'boolean') { u.khoa = o.khoa; if (o.khoa) dongHet(u.ten); }
      let ma = null; // cấp lại mã mời: mật khẩu cũ bỏ, mọi phiên đóng
      if (o.cap_lai) { if (u.ten === ai.ten) throw loi(400, 'Đổi mật khẩu của chính mình ở mục Tài khoản.'); if (u.vai === 'quan_tri' && !conQuanTri(u.ten)) throw loi(400, 'Phải còn ít nhất một quản trị.'); u.bam = null; u.muoi = null; ma = maMoi(u); dongHet(u.ten); }
      luu(); return { u: congKhai(u), ma_moi: ma };
    }
  };
};
module.exports.loi = loi;
