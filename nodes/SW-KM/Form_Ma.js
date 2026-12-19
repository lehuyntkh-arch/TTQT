// Gộp hai cách chạy: form (Form_Nhap, chạy tay để tóm/tóm lại khung) hoặc SW-KT gọi (Tu_SW_KT). Nhóm dự án A, B dùng bộ mẫu Ho_So_Mau/Nhom_B
// (báo cáo Tổ thẩm tra, UBND phê duyệt); nhóm C dùng Ho_So_Mau/Nhom_C (Sở Tài chính phê duyệt) (luồng xuất 3 bước, chốt 17/12/2026).
const j = $input.first().json || {};
const n = String(j.nhom || j.nhom_du_an || '').trim().toUpperCase().replace(/^NHOM[_\s]*/, '');
if (['A', 'B', 'C'].indexOf(n) < 0) throw new Error('nhom phai la A, B hoac C (nhan duoc: ' + String(j.nhom || '') + ')');
const lamLai = j.lam_lai === true || /^(co|có|true|1)$/i.test(String(j.lam_lai || '').trim());
// dossier_id (SW-KT gọi thì có) chỉ để ghi Run_Log; khung là của hệ thống (tab Khung_Tham_Chieu, dossier_id HE_THONG), WF-X không xóa.
return [{ json: { nhom: n, nhom_mau: n === 'C' ? 'Nhom_C' : 'Nhom_B', lam_lai: lamLai, dossier_id: String(j.dossier_id || '').trim() || 'HE_THONG' } }];
