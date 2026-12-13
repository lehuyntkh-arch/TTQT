// Sinh docs/muc_luc_ham.md: mục lục hàm của các node code lớn (> NGUONG byte), để AI mở đúng vài chục dòng thay vì đọc cả file.
// Mỗi node: các đoạn "// ----" (tiêu đề phần), hàm cấp ngoài cùng (dòng bắt đầu–kết thúc, chú thích ngay trên hàm),
// hàm con (thụt 2 ô, kể cả S.x = function) của hàm hay khối lệnh cấp ngoài cùng dài > 80 dòng; node có add('Rxx', …) thêm bảng "mã quy tắc → dòng".
// Dùng: node scripts/ban_do.js (sinh cùng docs/ban_do_node.md); require('./muc_luc_ham').noiDung() để test/kiem_cau_truc.js so.
const fs = require('fs'), path = require('path');
const { GOC } = require('./chung');
const FILE = path.join(GOC, 'docs', 'muc_luc_ham.md');
const NGUONG = 40000, DAI = 80;

const DINH_NGHIA = /^(\s*)(?:async\s+)?function\s+([A-Za-z_$][\w$]*)\s*\(|^(\s*)(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:async\s+)?(?:function\b|\([^)]*\)\s*=>|[A-Za-z_$][\w$]*\s*=>)|^(\s*)(S\.[A-Za-z_$][\w$]*)\s*=\s*(?:function\b|\()/;
const ngan = function (s, n) { s = String(s).replace(/\s+/g, ' ').replace(/\|/g, '\\|').trim(); return s.length > n ? s.slice(0, n - 1) + '…' : s; };

// Chú thích ngay trên dòng i (các dòng // liền nhau, cùng mức thụt), lấy câu đầu
const chuThich = function (dong, i) {
  const ra = []; let j = i - 1;
  while (j >= 0 && /^\s*\/\/(?!\s*----)/.test(dong[j])) { ra.unshift(dong[j].replace(/^\s*\/\/\s?/, '')); j--; }
  return ra.join(' ');
};
// Dòng kết thúc của định nghĩa ở mức thụt `thut`: dòng cuối trước dòng kế tiếp có mức thụt <= thut mà không phải dấu đóng
const ketThuc = function (dong, i, thut) {
  let cuoi = i;
  for (let j = i + 1; j < dong.length; j++) {
    const l = dong[j]; if (!l.trim()) continue;
    const t = l.match(/^\s*/)[0].length;
    if (t < thut || (t === thut && !/^\s*[}\])]/.test(l))) break;
    cuoi = j;
  }
  return cuoi;
};

const mucLucFile = function (rel) {
  const dong = fs.readFileSync(path.join(GOC, 'nodes', rel), 'utf8').split('\n');
  const ra = ['## ' + rel + ' (' + dong.length + ' dòng)', ''];
  let cha = null;
  dong.forEach(function (l, i) {
    const so = i + 1;
    if (/^\/\/ ----/.test(l)) { ra.push('', '**' + so + ' ' + ngan(l.replace(/^\/\/ -+\s*/, '').replace(/\s*-+\s*$/, ''), 160) + '**', ''); cha = null; return; }
    const m = l.match(DINH_NGHIA);
    if (!m) {
      // Khối lệnh cấp ngoài cùng dài (if (…) {, for, (function …) liệt kê như một hàm để thấy các hàm con bên trong
      if (/^[^\s/}\])]/.test(l) && /\{\s*$/.test(l)) {
        const cuoi = ketThuc(dong, i, 0);
        if (cuoi - i + 1 > DAI) { const ct = chuThich(dong, i); ra.push('- ' + so + '–' + (cuoi + 1) + ' khối `' + ngan(l.replace(/\s*\{\s*$/, ''), 70) + '`' + (ct ? ': ' + ngan(ct, 140) : '')); cha = { cuoi: cuoi }; }
      }
      return;
    }
    const thut = (m[1] || m[3] || m[5] || '').length, ten = m[2] || m[4] || m[6];
    if (thut === 0) {
      const cuoi = ketThuc(dong, i, 0), ct = chuThich(dong, i);
      ra.push('- ' + so + (cuoi > i ? '–' + (cuoi + 1) : '') + ' `' + ten + '`' + (ct ? ': ' + ngan(ct, 140) : ''));
      cha = cuoi - i + 1 > DAI ? { cuoi: cuoi } : null;
    } else if (thut === 2 && cha && i <= cha.cuoi) {
      const ct = chuThich(dong, i);
      ra.push('  - ' + so + ' `' + ten + '`' + (ct ? ': ' + ngan(ct, 120) : ''));
    }
  });
  // Mã quy tắc → dòng (node có add('Rxx', …))
  const qt = {}; dong.forEach(function (l, i) { const re = /\badd\(\s*'(R[A-Z0-9_]+)'/g; let m; while ((m = re.exec(l))) (qt[m[1]] = qt[m[1]] || []).push(i + 1); });
  const ma = Object.keys(qt).sort();
  if (ma.length) {
    ra.push('', '**Mã quy tắc → dòng gọi add()**', '', '| Mã | Dòng |', '| --- | --- |');
    ma.forEach(function (k) { ra.push('| ' + k + ' | ' + qt[k].filter(function (v, j, a) { return a.indexOf(v) === j; }).join(', ') + ' |'); });
  }
  ra.push('');
  return ra.join('\n');
};

const noiDung = function () {
  const ds = [];
  fs.readdirSync(path.join(GOC, 'nodes')).sort().forEach(function (wf) {
    fs.readdirSync(path.join(GOC, 'nodes', wf)).filter(function (f) { return /\.js$/.test(f); }).sort().forEach(function (f) {
      const rel = wf + '/' + f;
      if (fs.statSync(path.join(GOC, 'nodes', rel)).size > NGUONG) ds.push(rel);
    });
  });
  return ['# Mục lục hàm các node lớn (TỰ SINH: `npm run ban-do`, không sửa tay)', '',
    'Node code > ' + (NGUONG / 1000) + ' KB. Tìm hàm ở đây rồi đọc đúng khoảng dòng (Read offset/limit), không đọc cả file. ' +
    'Số dòng là của `nodes/<WF>/<Node>.js`; hàm con chỉ liệt kê cho hàm dài > ' + DAI + ' dòng. Chú thích lấy từ dòng `//` ngay trên hàm: viết chú thích một câu khi thêm hàm.', '']
    .concat(ds.map(mucLucFile)).join('\n');
};

module.exports = { noiDung: noiDung, FILE: FILE };
if (require.main === module) { fs.writeFileSync(FILE, noiDung()); console.log('Đã ghi ' + path.relative(GOC, FILE)); }
