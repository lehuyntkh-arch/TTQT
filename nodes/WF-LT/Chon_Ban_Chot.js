// Chọn bản chuyên viên chốt của từng loại, theo DẤU HỒ SƠ (thuộc tính ẩn TTQT_ma_ho_so; phụ lục không có thì dòng ma_ho_so sheet Thong_Tin_Chung, như WF-C3 Chon_Ho_So):
// - phụ lục: .xlsx mang dấu đúng mã hồ sơ, mới nhất; báo cáo: .docx mang dấu đúng mã hồ sơ, sửa sau mốc báo cáo, mới nhất;
// - quyết định: dự thảo WF-C3 xuất không mang dấu (để WF-H không nhận nhầm là báo cáo) nên chọn .docx KHÔNG có dấu, sửa sau mốc quyết định,
//   nằm cùng thư mục với báo cáo đã chọn, mới nhất; không thấy thì chuyên viên dán link quyết định vào form.
// File chuyên viên chỉ định (link) được nhận, kể cả file không phải .xlsx/.docx (vd quyết định đã ký dạng PDF: chép vào lưu trữ, Doi_Chieu ghi lỗi đọc); dấu khác mã hồ sơ thì loại. Thiếu bản hệ thống tạo hay bản chốt của loại nào thì dừng, không xóa gì.
// Ra: mỗi file một item cho Doi_Chieu { dossier_id, loai, vai he_thong | hoan_chinh, ten, id } kèm binary; thiếu thì một item { thieu: true, ly_do }.
const PizZip = require('pizzip');
const k = $('Kiem_Xac_Nhan').first().json, t = $('Lap_Tim_Chot').first().json, did = k.dossier_id;
const items = $input.all();
const dx = function (s) { return String(s).replace(/&#x([0-9a-f]+);/gi, function (a, h) { return String.fromCodePoint(parseInt(h, 16)); }).replace(/&#(\d+);/g, function (a, d) { return String.fromCodePoint(+d); }).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&'); };
const chu = function (x) { let s = ''; const re = /<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g; let m; while ((m = re.exec(x))) s += dx(m[1]); return s; };
function docDau(z, laPL) {
  const c = z.file('docProps/custom.xml');
  const txt = c ? c.asText() : '';
  const m = txt ? txt.match(/name="TTQT_ma_ho_so"[^>]*>\s*<(?:[A-Za-z0-9_]+:)?lpwstr>([^<]*)</) : null;
  const ml = txt ? txt.match(/name="TTQT_loai_file"[^>]*>\s*<(?:[A-Za-z0-9_]+:)?lpwstr>([^<]*)</) : null;
  const kq = { dau: m ? dx(m[1]).trim() : '', loai_dau: ml ? dx(ml[1]).trim().toUpperCase() : '', ma: '' };
  if (!laPL) return kq;
  const ssF = z.file('xl/sharedStrings.xml'), ss = ssF ? (ssF.asText().match(/<si\b[\s\S]*?<\/si>/g) || []).map(chu) : [];
  z.file(/^xl\/worksheets\/[^/]+\.xml$/).forEach(function (f) {
    const x = f.asText(); if (x.indexOf('ma_ho_so') < 0 && !/<c\b[^>]*t="s"/.test(x)) return;
    (x.match(/<row\b[\s\S]*?<\/row>/g) || []).forEach(function (r) {
      const o = {};
      (r.match(/<c\b[^>]*?(?:\/>|>[\s\S]*?<\/c>)/g) || []).forEach(function (c) {
        const ref = (c.match(/\sr="([A-Z]+)\d+"/) || [])[1], tp = (c.match(/\st="([^"]+)"/) || [])[1], v = (c.match(/<v>([\s\S]*?)<\/v>/) || [])[1];
        if (!ref) return; o[ref] = tp === 's' ? (ss[+v] || '') : tp === 'inlineStr' ? chu(c) : dx(v || '');
      });
      if (String(o.B || '').trim() === 'ma_ho_so' && !kq.ma) kq.ma = String(o.E || o.D || '').trim();
    });
  });
  return kq;
}
const ds = [], xet = [];
for (let i = 0; i < items.length; i++) {
  const it = items[i], j = it.json || {};
  if (!j.id || !j.vai) continue;
  const f = { i: i, id: j.id, ten: (j.chi_dinh && it.binary && it.binary.data && it.binary.data.fileName) || j.name || j.id, loai: j.loai, vai: j.vai, sua: String(j.modifiedTime || ''), cha: j.parents || [], chi_dinh: !!j.chi_dinh, ma: '', loai_dau: '' };
  if (!it.binary || !it.binary.data) { xet.push(f.ten + ': không tải được'); continue; }
  if (f.vai === 'ung_vien') {
    try { const d = docDau(new PizZip(await this.helpers.getBinaryDataBuffer(i, 'data')), /\.xlsx$/i.test(String(j.name || '')) || f.loai === 'PL'); f.ma = d.dau || d.ma; f.loai_dau = d.loai_dau || ''; }
    catch (e) { if (!f.chi_dinh) { xet.push(f.ten + ': không mở được (' + String(e.message || e).slice(0, 80) + ')'); continue; } }
  }
  ds.push(f);
}
const moi = function (a, b) { return b.sua.localeCompare(a.sua); };
const chon = {}, ht = {};
ds.filter(function (f) { return f.vai === 'he_thong'; }).forEach(function (f) { ht[f.loai] = f; });
const uv = ds.filter(function (f) { return f.vai === 'ung_vien'; });
const lay = function (loai, dk) {
  const cd = uv.filter(function (f) { return f.loai === loai && f.chi_dinh; })[0];
  if (cd) { if (cd.ma && cd.ma !== did) { xet.push('file ' + loai + ' chỉ định mang dấu hồ sơ "' + cd.ma + '"'); return null; } return cd; }
  return uv.filter(dk).sort(moi)[0] || null;
};
chon.PL = lay('PL', function (f) { return f.loai === 'PL' && f.ma === did; });
chon.BC = lay('BC', function (f) { return f.loai === 'DOCX' && f.ma === did && f.loai_dau !== 'QD' && (!t.moc_bc || f.sua > t.moc_bc); });
const chaBC = chon.BC ? chon.BC.cha : [];
chon.QD = lay('QD', function (f) {
  if (f.loai !== 'DOCX' || (t.moc_qd && f.sua <= t.moc_qd)) return false;
  if (f.ma === did && f.loai_dau === 'QD') return true;
  return !f.ma && f.cha.some(function (p) { return chaBC.indexOf(p) >= 0; });
});
const TEN = { PL: 'phụ lục', BC: 'báo cáo', QD: 'quyết định' }, thieu = [];
['PL', 'BC', 'QD'].forEach(function (l) {
  if (!ht[l]) thieu.push('không thấy bản ' + TEN[l] + ' hệ thống xuất trong thư mục xuất');
  if (!chon[l]) thieu.push('không thấy bản ' + TEN[l] + ' chuyên viên chốt' + (l === 'QD' ? ' (dán link quyết định vào form)' : ' mang dấu hồ sơ ' + did));
});
if (thieu.length) return [{ json: { thieu: true, dossier_id: did, ly_do: 'Không lưu trữ, không xóa gì: ' + thieu.join('; ') + (xet.length ? ' (' + xet.join('; ') + ')' : '') } }];
const out = [];
['PL', 'BC', 'QD'].forEach(function (l) {
  [[ht[l], 'he_thong'], [chon[l], 'hoan_chinh']].forEach(function (p) {
    const f = p[0];
    out.push({ json: { dossier_id: did, loai: l, vai: p[1], ten: f.ten, id: f.id, modifiedTime: f.sua, cha: f.cha, ghi_chu: f.chi_dinh && !f.ma ? 'file chỉ định không có dấu hồ sơ' : '' }, binary: items[f.i].binary });
  });
});
return out;