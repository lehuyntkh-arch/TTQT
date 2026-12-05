// Gắn kết quả phân loại sheet (Chon_Sheet) vào kết quả đọc Excel trước Chuan_Hoa:
// data.kl_ds (bảng khối lượng HĐ/PL/nghiệm thu/quyết toán, WF-0 Dung_Khoi_Luong), data.phan_loai_sheet, data.mau04_goi.
// File chỉ có bảng khối lượng: doc_group KHOI_LUONG. Bảng chi phí lập riêng một gói: doc_group CHI_PHI_GOI, dòng ở rows_goi (không vào Raw_Chi_Phi_CDT).
const cs = $('Chon_Sheet').first().json;
const j = JSON.parse(JSON.stringify($input.first().json || {}));
j.flags = Array.isArray(j.flags) ? j.flags : [];
const klDs = Array.isArray(cs.kl_ds) ? cs.kl_ds : [];
if (j.loi === 'KHONG_CO_BANG_CHI_PHI') {
  j.loi = null;
  j.flags = j.flags.filter(function (f) { return f.loai !== 'MANUAL' || !/ban do cot/i.test(f.mo_ta || ''); });
}
if (!j.data && !j.loi) {
  j.data = { doc_group: klDs.length ? 'KHOI_LUONG' : 'KHAC', ten_mau: null, ghi_chu: klDs.length ? null : 'File Excel khong co bang chi phi, mau QTDA hay bang khoi luong dung duoc (xem phan_loai_sheet)', rows: [], danh_sach_mau: cs.danh_sach_mau || [], uncertain_fields: [], risk_hint: null };
}
if (j.data) {
  if (cs.chi_phi_goi && j.data.doc_group === 'CHI_PHI') {
    j.data.doc_group = 'CHI_PHI_GOI';
    j.data.rows_goi = j.data.rows || [];
    j.data.rows = [];
    // đối chiếu với Mẫu 01 (cả dự án) không áp cho bảng một gói
    j.flags = j.flags.filter(function (f) { return !/^Mau 01\/QTDA de nghi quyet toan/.test(f.mo_ta || ''); });
  }
  if (j.data.doc_group === 'KBNN_CONG_NO_TAI_SAN' && klDs.length && !j.data.mau_qtda) j.data.doc_group = 'KHOI_LUONG';
  if (klDs.length) j.data.kl_ds = klDs;
  j.data.phan_loai_sheet = cs.phan_loai_sheet || [];
  if ((cs.mau04_goi || []).length) j.data.mau04_goi = cs.mau04_goi;
  if (cs.du_an) j.data.du_an_excel = cs.du_an;
  if (!j.data.ten_sheet && klDs.length) j.data.ten_sheet = klDs.map(function (k) { return k.ten_sheet; }).join(', ');
}
(cs.canh_bao || []).forEach(function (f) { j.flags.push(f); });
if (klDs.length) j.flags.push({ loai: 'GHI_CHU', mo_ta: 'Bang khoi luong doc tu Excel: ' + klDs.map(function (k) { return k.ten_sheet + ' (' + k.loai_sheet + ', ' + k.rows.length + ' dong)'; }).join('; ') });
return [{ json: j }];
