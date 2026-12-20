// Gộp hai cách chạy SW-KT: form (Form_Nhap, chạy tay) hoặc workflow khác gọi (Tu_WF_Goi: WF-C1, sau này WF-C2, WF-C3) (luồng xuất 3 bước, chốt 17/12/2026).
// file: ID file Drive hoặc link; loai PL (phụ lục .xlsx), BC (báo cáo), QD (quyết định), trống thì .xlsx là PL; nhom A/B/C chọn bộ hồ sơ mẫu (SW-KM).
const j = $input.first().json || {};
const did = String(j.dossier_id || '').trim();
const f = String(j.file_id || j.file || '').trim(), m = f.match(/[-\w]{25,}/);
if (!did) throw new Error('Chua co dossier_id');
if (!m) throw new Error('Chua co file (ID hoac link Google Drive)');
const nhom = String(j.nhom || '').trim().toUpperCase().replace(/^NHOM[_\s]*/, '');
if (['A', 'B', 'C'].indexOf(nhom) < 0) throw new Error('nhom phai la A, B hoac C');
const loai = String(j.loai || '').trim().toUpperCase().replace('Đ', 'D');
return [{ json: { dossier_id: did, file_id: m[0], loai: ['PL', 'BC', 'QD'].indexOf(loai) >= 0 ? loai : '', nhom: nhom } }];
