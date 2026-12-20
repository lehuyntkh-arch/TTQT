// Danh sách file cần tải: bản hệ thống tạo (vai he_thong, mỗi loại một file) và ứng viên bản chốt (vai ung_vien) ngoài thư mục xuất:
// .xlsx sửa sau mốc phụ lục (tối đa 6), .docx sửa sau mốc báo cáo hoặc quyết định (tối đa 10, mới nhất trước). Chuyên viên dán link thì chỉ xét file đó cho loại đó.
const k = $('Kiem_Xac_Nhan').first().json, t = $('Lap_Tim_Chot').first().json;
const all = $input.all().map(function (i) { return i.json || {}; }).filter(function (x) { return x.id && x.trashed !== true && !(x.parents || []).includes(k.xuat); });
const moi = function (a, b) { return String(b.modifiedTime || '').localeCompare(String(a.modifiedTime || '')); };
const out = [];
['PL', 'BC', 'QD'].forEach(function (l) { const h = t.he_thong[l]; if (h) out.push({ id: h.id, name: h.ten, loai: l, vai: 'he_thong' }); });
const chiDinh = { PL: k.pl_id, BC: k.bc_id, QD: k.qd_id };
Object.keys(chiDinh).forEach(function (l) { if (chiDinh[l]) out.push({ id: chiDinh[l], name: '(file chuyên viên chỉ định)', loai: l, vai: 'ung_vien', chi_dinh: true }); });
if (!k.pl_id) all.filter(function (x) { return /\.xlsx$/i.test(String(x.name || '')) && (!t.moc_pl || String(x.modifiedTime || '') > t.moc_pl); }).sort(moi).slice(0, 6)
  .forEach(function (x) { out.push({ id: x.id, name: x.name, modifiedTime: x.modifiedTime, parents: x.parents || [], loai: 'PL', vai: 'ung_vien' }); });
if (!k.bc_id || !k.qd_id) {
  const mocDoc = [t.moc_bc, t.moc_qd].filter(Boolean).sort()[0] || '';
  all.filter(function (x) { return /\.docx$/i.test(String(x.name || '')) && (!mocDoc || String(x.modifiedTime || '') > mocDoc); }).sort(moi).slice(0, 10)
    .forEach(function (x) { out.push({ id: x.id, name: x.name, modifiedTime: x.modifiedTime, parents: x.parents || [], loai: 'DOCX', vai: 'ung_vien' }); });
}
if (!out.length) return [{ json: { khong_co: true } }];
return out.map(function (x) { return { json: x }; });