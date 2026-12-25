// Luồng xuất 3 bước (người dùng chốt 17/12/2026): tự gọi WF-C1 (xuất phụ lục) khi Findings của hồ sơ đã xử lý xong:
// (1) không còn dòng "Mới"/trống chưa có ý kiến (kể cả R15), không còn ý kiến chuyên viên AI chưa rà xong hoặc rà lỗi, R15 có ý kiến thì phải ghi 193 hoặc 254
//     (cùng điều kiện với WF-C Doc_Findings); không có dòng đang chờ đặt lại status (Kiem_Status);
// (2) file TTQT_BoNho đã không đổi trong 5 phút (chuyên viên sửa xong);
// (3), (4) Findings khác lần xuất trước và không có lần xuất đang chạy: Quyet_Xuat so với tab Xuat_Tu_Dong.
// Trả về mọi hồ sơ qua bước kiểm tra ban đầu kèm dấu Findings (dau_findings); không có thì [] (dừng nhánh).
const now = Date.now(), YEN = 5 * 60 * 1000;
const mt = Date.parse(String(($('Lay_Gio_File').first().json || {}).modifiedTime || '')) || 0;
if (!mt || now - mt < YEN) { return []; }
const fl = $('Doc_Findings_Nhanh').all().map(function (i) { return i.json || {}; }).filter(function (f) { return f.finding_id && String(f.dossier_id || '').trim(); });
const T = function (v) { return String(v === null || v === undefined ? '' : v).trim(); };
const laR15 = function (f) { return /\|R15\|/.test(String(f.finding_id)); };
const nhom = {};
fl.forEach(function (f) { const d = T(f.dossier_id); (nhom[d] = nhom[d] || []).push(f); });
// dấu Findings: nội dung chuyên viên quyết và nội dung phát hiện (đổi khi WF-B chạy lại ra số khác); băm 2 × 32 bit
const bam = function (s) { let a = 5381, b = 52711; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = ((a << 5) + a + c) | 0; b = ((b << 5) + b + c * 31) | 0; } return (a >>> 0).toString(16) + (b >>> 0).toString(16); };
const out = [];
Object.keys(nhom).sort().forEach(function (did) {
  const ds = nhom[did];
  const chuaXong = ds.some(function (f) {
    const y = T(f.y_kien_cv), s = T(f.status);
    if ((y && s !== 'Ý kiến riêng') || (!y && s === 'Ý kiến riêng')) return true; // Kiem_Status sắp đặt lại
    if (!y && (!s || s === 'Mới')) return true;
    if (laR15(f)) return !!y && !/193|254/.test(y);
    return !!y && T(f.ai_da_ra) !== y;
  });
  if (chuaXong) return;
  // Chỉ xếp hàng khi đã chọn đúng một nguồn cùng phiên bản WF-B.
  const bang = ds.filter(f => T(f.finding_id).startsWith(did + '|R09|bang-chi-phi|'));
  if (bang.length) {
    const phien = bang.map(f => T(f.finding_id).split('|')[3]);
    if (!/^v1-[a-z0-9]+-[a-z0-9]+$/.test(phien[0]) || new Set(phien).size !== 1 ||
        bang.filter(f => T(f.status) === 'Chấp nhận').length !== 1) return;
  }
  const chuoi = ds.map(function (f) { return [f.finding_id, f.status, f.y_kien_cv, f.gia_tri_thay_the, f.reviewer_note, f.ai_noi_dung_bc, f.message, f.amount_vnd].map(T).join('\u0001'); }).sort().join('\u0002');
  out.push({ json: { dossier_id: did, dau_findings: bam(chuoi) + '-' + ds.length } });
});
return out;
