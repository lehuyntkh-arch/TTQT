// Đọc dấu hồ sơ từng file (thuộc tính ẩn TTQT_ma_ho_so; phụ lục không có thì dòng ma_ho_so sheet Thong_Tin_Chung, như WF-C3 Chon_Ho_So) rồi chia việc:
// - hồ sơ có báo cáo .docx mới: gọi WF-C3 (dự thảo quyết định) với báo cáo mới nhất + phụ lục mới nhất cùng lượt (không có thì WF-C3 tự tìm);
//   phụ lục cùng lượt đi kèm, không gọi WF-C2 (báo cáo đã hoàn chỉnh, lập lại sẽ đè);
// - hồ sơ chỉ có phụ lục .xlsx mới: gọi WF-C2 (báo cáo theo phụ lục hoàn chỉnh) với phụ lục mới nhất;
// - file không đọc được dấu: ghi Run_Log trang_thai can_xem (WF-E gom thành lỗi mềm), không gọi gì.
// Tối đa 3 lần gọi WF-C2/WF-C3 mỗi lượt; hồ sơ còn lại để lượt sau (chưa ghi Run_Log nên vẫn được chọn lại).
const PizZip = require('pizzip');
const TOI_DA = 3;
const goc = $('Chon_File').all().map(function (i) { return i.json; });
const items = $input.all();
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
const viec = [], hs = {}, thuTu = [];
for (let i = 0; i < items.length; i++) {
  const it = items[i], f = Object.assign({}, goc[i] || {}, it.json && it.json.id ? { id: it.json.id } : {});
  if (!f.khoa) continue;
  let d = null, loi = '';
  if (!it.binary || !it.binary.data) loi = 'không tải được';
  else { try { d = docDau(new PizZip(await this.helpers.getBinaryDataBuffer(i, 'data')), f.loai === 'PL'); } catch (e) { loi = 'không mở được (' + String(e.message || e).slice(0, 80) + ')'; } }
  const ma = d ? (d.dau || d.ma) : '';
  if (!ma) { viec.push({ viec: 'ghi', dossier_id: '', khoa: [f.khoa], ten: f.name, ghi_chu: loi || 'không có dấu hồ sơ TTQT_ma_ho_so (file không lập từ bản WF-C1/WF-C2 xuất); chạy WF-C2/WF-C3 bằng form, dán link file' }); continue; }
  if (!hs[ma]) { hs[ma] = { BC: [], PL: [] }; thuTu.push(ma); }
  hs[ma][f.loai].push(f);
}
let goi = 0;
thuTu.forEach(function (ma) {
  if (goi >= TOI_DA) return;
  const h = hs[ma], bc = h.BC[h.BC.length - 1], pl = h.PL[h.PL.length - 1];
  const khoa = h.BC.concat(h.PL).map(function (x) { return x.khoa; });
  const ten = h.BC.concat(h.PL).map(function (x) { return x.name; }).join(', ');
  goi++;
  if (bc) viec.push({ viec: 'C3', dossier_id: ma, bc_file_id: bc.id, pl_file_id: pl ? pl.id : '', khoa: khoa, ten: ten,
    ghi_chu: 'gọi WF-C3: báo cáo ' + bc.name + (pl ? ', phụ lục ' + pl.name : ', phụ lục WF-C3 tự tìm') + (h.BC.length + h.PL.length > (pl ? 2 : 1) ? ' (bản cũ hơn cùng lượt bỏ qua)' : '') });
  else viec.push({ viec: 'C2', dossier_id: ma, file_id: pl.id, khoa: khoa, ten: ten,
    ghi_chu: 'gọi WF-C2: phụ lục ' + pl.name + (h.PL.length > 1 ? ' (bản cũ hơn cùng lượt bỏ qua)' : '') });
});
return viec.map(function (v) { return { json: v }; });
