// Chọn phụ lục hoàn chỉnh theo DẤU HỒ SƠ (người dùng chốt 17/12/2026): thuộc tính ẩn TTQT_ma_ho_so (docProps/custom.xml),
// không có thì dòng ma_ho_so sheet Thong_Tin_Chung. File mới nhất mang đúng mã hồ sơ được dùng; đọc thêm tham_quyen (cột E) để WF-C chọn mẫu.
const PizZip = require('pizzip');
const did = $('Form_Ma').first().json.dossier_id;
const items = $input.all(), xet = [];
const dx = function (t) { return String(t).replace(/&#x([0-9a-f]+);/gi, function (a, h) { return String.fromCodePoint(parseInt(h, 16)); }).replace(/&#(\d+);/g, function (a, d) { return String.fromCodePoint(+d); }).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&'); };
const chu = function (x) { let s = ''; const re = /<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g; let m; while ((m = re.exec(x))) s += dx(m[1]); return s; };
function docDau(z) {
  const c = z.file('docProps/custom.xml'), m = c ? c.asText().match(/name="TTQT_ma_ho_so"[^>]*>\s*<vt:lpwstr>([^<]*)</) : null;
  const kq = { dau: m ? dx(m[1]).trim() : '', ma: '', tq: '' };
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
  const it = items[i], j = it.json || {};
  if (!it.binary || !it.binary.data) { xet.push((j.name || j.id) + ': không tải được'); continue; }
  let d;
  try { d = docDau(new PizZip(await this.helpers.getBinaryDataBuffer(i, 'data'))); } catch (e) { xet.push((j.name || j.id) + ': không mở được (' + String(e.message || e).slice(0, 80) + ')'); continue; }
  const ma = d.dau || d.ma;
  if (ma !== did) { xet.push((j.name || j.id) + ': dấu hồ sơ "' + (ma || 'không có') + '"'); continue; }
  return [{ json: { dossier_id: did, pl_file_id: j.id, ten: j.name, sua_luc: j.modifiedTime || '', tham_quyen: d.tq === 'UBND' || d.tq === 'STC' ? d.tq : '', xet: xet.join('; ') } }];
}
const cd = $('Chon_Ung_Vien').first().json.chi_dinh;
return [{ json: { dossier_id: did, pl_file_id: '', ly_do: (cd ? 'File chỉ định không phải phụ lục của hồ sơ ' + did : 'Không có file nào mang dấu hồ sơ ' + did) + (xet.length ? ' (' + xet.join('; ') + ')' : ''), xet: xet.join('; ') } }];
