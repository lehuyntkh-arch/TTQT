// WF-C2_Xuat_Bao_Cao (bước 4 luồng xuất 3 bước, người dùng chốt 17/12/2026): báo cáo lập CHỈ theo phụ lục chuyên viên đã hoàn chỉnh.
// Gộp hai cách chạy: form (Form_Nhap: dossier_id, link phụ lục tùy chọn) hoặc workflow khác gọi (Tu_WF_Goi: dossier_id, file_id).
// Có link/ID thì dùng đúng file đó (vẫn kiểm dấu hồ sơ); không có thì WF tự tìm (Lap_Tim_Goc → … → Chon_Phu_Luc).
const j = $input.first().json;
const did = String(j.dossier_id || '').trim();
if (!did) throw new Error('Chua co dossier_id');
const link = String(j.file_id || j.link_phu_luc || '').trim();
const id = (link.match(/\/d\/([\w-]{20,})/) || link.match(/[?&]id=([\w-]{20,})/) || link.match(/^([\w-]{20,})$/) || [])[1] || '';
if (link && !id) throw new Error('Khong doc duoc ID file Google Drive tu: ' + link);
return [{ json: { dossier_id: did, file_id: id } }];
