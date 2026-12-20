// Chọn báo cáo và phụ lục hoàn chỉnh theo DẤU HỒ SƠ (người dùng chốt 17/12/2026): thuộc tính ẩn TTQT_ma_ho_so (docProps/custom.xml,
// báo cáo WF-C2 xuất và phụ lục WF-C1 xuất đều mang); phụ lục không có thì dòng ma_ho_so sheet Thong_Tin_Chung.
// Mỗi loại lấy file mới nhất mang đúng mã hồ sơ. Báo cáo chuyên viên chỉ định mà không có dấu (lập lại file mới) vẫn nhận, ghi chú vào Run_Log;
// dấu khác mã hồ sơ thì loại. Đọc tham_quyen (cột E sheet Thong_Tin_Chung của phụ lục) để WF-C chọn mẫu quyết định.
const PizZip = require('pizzip');
const did = $('Form_Ma').first().json.dossier_id;
const items = $input.all(), xet = [], kq = {};
const dx = function (t) { return String(t).replace(/&#x([0-9a-f]+);/gi, function (a, h) { return String.fromCodePoint(parseInt(h, 16)); }).replace(/&#(\d+);/g, function (a, d) { return String.fromCodePoint(+d); }).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&'); };
const chu = function (x) { let s = ''; const re = /<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g; let m; while ((m = re.exec(x))) s += dx(m[1]); return s; };
function docDau(z, laPL) {
  const c = z.file('docProps/custom.xml'), m = c ? c.asText().match(/name="TTQT_ma_ho_so"[^>]*>\s*<vt:lpwstr>([^<]*)</) : null;
  const kq = { dau: m ? dx(m[1]).trim() : '', ma: '', tq: '' };
  if (!laPL) return kq;
  const ssF = z.file('xl/sharedStrings.xml'), ss = ssF ? (ssF.asText().match(/<si\b[\s\S]*?<\/si>/g) || []).map(chu) : [];
  z.file(/^xl\/worksheets\/[^/]+\.xml$/).forEach(function (f) {
    const x = f.asText(); if (x.indexOf('ma_ho_so') < 0 && !/<c\b[^>]*t="s"/.test(x)) return;
    (x.match(/<row\b[\s\S]*?<\/row>/g) || []).forEach(function (r) {
      const o = {};
      (r.match(/<c\b[^>]*?(?:\/>|>[\s\S]*?<\/c>)/g) || []).forEach(function (c) {
        const ref = (c.match(/\sr="([A-Z]+)\d+"/) || [])[1], t = (c.match(/\st="([^"]+)"/) || [])[1], v = (c.match(/<v>([\s\S]*?)<\/v>/) || [])[1];
        if (!ref) return; o[ref] = t === 's' ? (ss[+v] || '') : t === 'inlineStr' ? chu(c) : dx(v || '');
      });
      const k = String(o.B || '').trim();
      if (k === 'ma_ho_so' && !kq.ma) kq.ma = String(o.E || o.D || '').trim();
      if (k === 'tham_quyen' && !kq.tq) kq.tq = String(o.E || '').trim().toUpperCase();
    });
  });
  return kq;
}
for (let i = 0; i < items.length; i++) {
  const it = items[i], j = it.json || {}, loai = j.loai, ten = (loai === 'BC' ? 'báo cáo ' : 'phụ lục ') + (j.name || j.id);
  if (kq[loai]) continue;
  if (!it.binary || !it.binary.data) { xet.push(ten + ': không tải được'); continue; }
  let d;
  try { d = docDau(new PizZip(await this.helpers.getBinaryDataBuffer(i, 'data')), loai === 'PL'); } catch (e) { xet.push(ten + ': không mở được (' + String(e.message || e).slice(0, 80) + ')'); continue; }
  const ma = d.dau || d.ma;
  if (ma !== did && !(loai === 'BC' && j.chi_dinh && !ma)) { xet.push(ten + ': dấu hồ sơ "' + (ma || 'không có') + '"'); continue; }
  if (!ma) xet.push(ten + ': không có dấu hồ sơ, dùng vì chuyên viên chỉ định');
  kq[loai] = { id: j.id, ten: j.name, sua_luc: j.modifiedTime || '', tq: d.tq };
}
const bc = kq.BC || {}, pl = kq.PL || {};
const cd = $('Chon_Ung_Vien').all().map(function (i) { return i.json || {}; });
const thieu = [];
['BC', 'PL'].forEach(function (l) {
  if (kq[l]) return;
  const ten = l === 'BC' ? 'báo cáo' : 'phụ lục';
  thieu.push(cd.some(function (x) { return x.loai === l && x.chi_dinh; }) ? 'File ' + ten + ' chỉ định không phải của hồ sơ ' + did : 'Không có file ' + ten + ' nào mang dấu hồ sơ ' + did);
});
return [{ json: { dossier_id: did, bc_file_id: bc.id || '', pl_file_id: pl.id || '', ten_bc: bc.ten || '', ten_pl: pl.ten || '', sua_bc: bc.sua_luc || '', sua_pl: pl.sua_luc || '',
  tham_quyen: pl.tq === 'UBND' || pl.tq === 'STC' ? pl.tq : '', ly_do: thieu.length ? thieu.join('; ') + (xet.length ? ' (' + xet.join('; ') + ')' : '') : '', xet: xet.join('; ') } }];
