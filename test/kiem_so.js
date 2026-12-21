// Kiểm sổ điều phối docs/ke_hoach/ (người dùng chốt 20/12/2026, AGENTS.md mục "Sổ điều phối"):
// 1. Mỗi file kế hoạch (trừ README.md, _mau.md) có đủ các mục của mẫu _mau.md, "Trạng thái chung" hợp lệ
// 2. Bảng "Các bước": trạng thái thuộc danh sách; bước "xong" có Commit (mã commit, "cùng commit" hoặc "không cần");
//    bước "lỗi" ghi "đã khắc phục" hoặc "chưa khắc phục" ở Ghi chú
// 3. Bảng "Phiên làm việc" có ít nhất một dòng
// 4. README.md liệt kê mọi file kế hoạch, đúng trạng thái; việc "đã đóng" nằm ở mục "Đã đóng", việc khác ở "Đang mở"
// Chạy: node test/kiem_so.js [thư mục sổ] (mặc định docs/ke_hoach)
const fs = require('fs'), path = require('path');
const { GOC } = require('../scripts/chung');
const THU_MUC = process.argv[2] ? path.resolve(process.argv[2]) : path.join(GOC, 'docs', 'ke_hoach');
const MUC = ['## Thông tin chung', '## Quyết định đã chốt', '## Các bước', '## Phiên làm việc', '## Đang dở, không được làm tiếp khi chưa hỏi'];
const TT_CHUNG = ['đang mở', 'tạm dừng', 'đã đóng'];
const TT_BUOC = ['chưa làm', 'đang làm', 'xong', 'lỗi', 'chờ người dùng', 'bỏ'];
const loi = [];

function phan(s, tieuDe) { // nội dung một mục ## tới mục ## kế tiếp
  const i = s.indexOf(tieuDe + '\n'); if (i < 0) return '';
  const sau = s.slice(i + tieuDe.length + 1), j = sau.search(/^## /m);
  return j < 0 ? sau : sau.slice(0, j);
}
function bang(doan) { // các dòng bảng markdown đầu tiên trong đoạn: [{cột: giá trị}]
  const dong = doan.split('\n').filter(function (x) { return /^\|.*\|\s*$/.test(x.trim()); });
  if (dong.length < 2) return [];
  const o = function (x) { return x.trim().replace(/^\||\|$/g, '').split('|').map(function (c) { return c.trim(); }); };
  const cot = o(dong[0]);
  return dong.slice(2).map(function (x) { const v = o(x), r = {}; cot.forEach(function (c, k) { r[c] = v[k] === undefined ? '' : v[k]; }); return r; });
}

if (!fs.existsSync(THU_MUC)) { console.log('LỖI không có thư mục sổ ' + THU_MUC); process.exit(1); }
const tep = fs.readdirSync(THU_MUC).filter(function (f) { return /\.md$/.test(f) && f !== 'README.md' && f !== '_mau.md'; });
const ttTep = {};
tep.forEach(function (f) {
  const s = fs.readFileSync(path.join(THU_MUC, f), 'utf8'), ma = f.replace(/\.md$/, '');
  if (!/^[a-z0-9_]+$/.test(ma)) loi.push(f + ': tên file phải là mã việc chữ thường, số, gạch dưới');
  MUC.forEach(function (m) { if (s.indexOf(m + '\n') < 0) loi.push(f + ': thiếu mục "' + m.slice(3) + '"'); });
  const mTT = /^- Trạng thái chung:\s*(.+?)\s*$/m.exec(phan(s, '## Thông tin chung'));
  if (!mTT) loi.push(f + ': thiếu dòng "- Trạng thái chung:"');
  else if (TT_CHUNG.indexOf(mTT[1]) < 0) loi.push(f + ': Trạng thái chung "' + mTT[1] + '" không thuộc ' + TT_CHUNG.join(', '));
  else ttTep[ma] = mTT[1];
  const mMa = /^- Mã việc:\s*(.+?)\s*$/m.exec(phan(s, '## Thông tin chung'));
  if (!mMa || mMa[1] !== ma) loi.push(f + ': "- Mã việc:" phải đúng tên file (' + ma + ')');
  const buoc = bang(phan(s, '## Các bước'));
  if (!buoc.length) loi.push(f + ': bảng Các bước trống');
  ['Mã', 'Trạng thái', 'Commit', 'Ghi chú'].forEach(function (c) { if (buoc.length && !(c in buoc[0])) loi.push(f + ': bảng Các bước thiếu cột "' + c + '"'); });
  buoc.forEach(function (b) {
    const ten = f + ' bước ' + b['Mã'];
    if (TT_BUOC.indexOf(b['Trạng thái']) < 0) loi.push(ten + ': trạng thái "' + b['Trạng thái'] + '" không thuộc ' + TT_BUOC.join(', '));
    if (b['Trạng thái'] === 'xong' && !/^([0-9a-f]{7,40}([ ,]+[0-9a-f]{7,40})*|cùng commit|không cần)$/.test(b['Commit'])) loi.push(ten + ': bước xong phải có Commit (mã commit, "cùng commit" hoặc "không cần"), đang ghi "' + b['Commit'] + '"');
    if (b['Trạng thái'] === 'lỗi' && !/(đã|chưa) khắc phục/i.test(b['Ghi chú'])) loi.push(ten + ': bước lỗi phải ghi "đã khắc phục …" hoặc "chưa khắc phục …" ở Ghi chú');
  });
  if (!bang(phan(s, '## Phiên làm việc')).length) loi.push(f + ': bảng Phiên làm việc chưa có dòng nào');
});

const rmTep = path.join(THU_MUC, 'README.md');
if (!fs.existsSync(rmTep)) loi.push('thiếu README.md (bảng tổng)');
else {
  const rm = fs.readFileSync(rmTep, 'utf8');
  const mo = bang(phan(rm, '## Đang mở')), dong = bang(phan(rm, '## Đã đóng'));
  if (rm.indexOf('## Đang mở\n') < 0 || rm.indexOf('## Đã đóng\n') < 0) loi.push('README.md: cần hai mục "Đang mở" và "Đã đóng"');
  const trongRm = {};
  mo.concat(dong).forEach(function (r) { trongRm[r['Mã việc']] = r; });
  Object.keys(ttTep).forEach(function (ma) {
    const r = trongRm[ma];
    if (!r) { loi.push('README.md: thiếu việc ' + ma); return; }
    if (r['Trạng thái'] !== ttTep[ma]) loi.push('README.md: ' + ma + ' ghi "' + r['Trạng thái'] + '", file kế hoạch ghi "' + ttTep[ma] + '"');
    const oDong = dong.indexOf(r) >= 0;
    if (oDong !== (ttTep[ma] === 'đã đóng')) loi.push('README.md: ' + ma + (oDong ? ' chưa đóng mà nằm ở mục Đã đóng' : ' đã đóng mà còn ở mục Đang mở'));
  });
  mo.concat(dong).forEach(function (r) {
    const m = /\(([^)]+\.md)\)/.exec(r['File'] || '');
    if (!m) loi.push('README.md: việc ' + r['Mã việc'] + ' thiếu link file');
    else if (!fs.existsSync(path.join(THU_MUC, m[1]))) loi.push('README.md: việc ' + r['Mã việc'] + ' trỏ tới file không có ' + m[1]);
  });
}

loi.forEach(function (x) { console.log('LỖI ' + x); });
console.log('Kiểm sổ điều phối (' + tep.length + ' file kế hoạch): ' + (loi.length ? loi.length + ' lỗi' : 'không lỗi'));
process.exit(loi.length ? 1 : 0);
