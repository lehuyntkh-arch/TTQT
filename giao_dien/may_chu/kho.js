// Kho dữ liệu của máy chủ giao diện: file JSON trong TTQT_DU_LIEU (volume Docker). Ghi ra file tạm rồi đổi tên để mất điện không hỏng file.
// Chỉ giữ tài khoản, phiên, quyết định đang soạn, nhật ký, cấu hình kết nối. Hồ sơ gốc vẫn ở TTQT_BoNho.
const fs = require('fs'), path = require('path');

module.exports = function taoKho(goc) {
  fs.mkdirSync(path.join(goc, 'quyet'), { recursive: true, mode: 0o700 });
  const nho = {};
  const tep = function (ten) { return path.join(goc, ten + '.json'); };
  const doc = function (ten, macDinh) {
    if (!(ten in nho)) {
      try { nho[ten] = JSON.parse(fs.readFileSync(tep(ten), 'utf8')); }
      catch (e) { if (e.code !== 'ENOENT') throw new Error('File dữ liệu hỏng: ' + ten + '.json (' + e.message + '). Khôi phục từ bản sao lưu.'); nho[ten] = macDinh; }
    }
    return nho[ten];
  };
  const ghi = function (ten, v) {
    nho[ten] = v;
    const t = tep(ten) + '.tam', fd = fs.openSync(t, 'w', 0o600);
    try { fs.writeSync(fd, JSON.stringify(v)); fs.fsyncSync(fd); } finally { fs.closeSync(fd); }
    fs.renameSync(t, tep(ten));
  };
  const NK = path.join(goc, 'nhat_ky.jsonl');
  const nhatKy = function (o) { fs.appendFileSync(NK, JSON.stringify(Object.assign({ luc: Date.now() }, o)) + '\n', { mode: 0o600 }); };
  const docNhatKy = function (loc, toiDa) {
    let s = ''; try { s = fs.readFileSync(NK, 'utf8'); } catch (e) { return []; }
    const ra = [], d = s.split('\n');
    for (let i = d.length - 1; i >= 0 && ra.length < toiDa; i--) { if (!d[i]) continue; try { const o = JSON.parse(d[i]); if (!loc || loc(o)) ra.push(o); } catch (e) { /* dòng ghi dở khi mất điện */ } }
    return ra;
  };
  // mã hồ sơ thành tên file an toàn
  const tenHS = function (did) { return 'quyet/' + Buffer.from(String(did)).toString('base64url'); };
  return { doc: doc, ghi: ghi, nhatKy: nhatKy, docNhatKy: docNhatKy, tenHS: tenHS };
};
