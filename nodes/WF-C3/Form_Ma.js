// WF-C3_Xuat_Quyet_Dinh (bước 5 luồng xuất 3 bước, người dùng chốt 17/12/2026): dự thảo quyết định lập theo BÁO CÁO chuyên viên đã hoàn chỉnh
// (báo cáo hoàn chỉnh là nguồn cho quyết định), kèm sheet QĐ-… của phụ lục hoàn chỉnh.
// Gộp hai cách chạy: form (Form_Nhap: dossier_id, link báo cáo, link phụ lục, đều tùy chọn) hoặc workflow khác gọi (Tu_WF_Goi: dossier_id, bc_file_id, pl_file_id).
// Có link/ID thì dùng đúng file đó (vẫn kiểm dấu hồ sơ); không có thì WF tự tìm (Lap_Tim_Goc → … → Chon_Ho_So).
const j = $input.first().json;
const did = String(j.dossier_id || '').trim();
if (!did) throw new Error('Chua co dossier_id');
const lay = function (link, ten) {
  link = String(link || '').trim(); if (!link) return '';
  const id = (link.match(/\/d\/([\w-]{20,})/) || link.match(/[?&]id=([\w-]{20,})/) || link.match(/^([\w-]{20,})$/) || [])[1] || '';
  if (!id) throw new Error('Khong doc duoc ID file Google Drive (' + ten + ') tu: ' + link);
  return id;
};
return [{ json: { dossier_id: did, bc_id: lay(j.bc_file_id || j.link_bao_cao, 'bao cao'), pl_id: lay(j.pl_file_id || j.link_phu_luc, 'phu luc') } }];
