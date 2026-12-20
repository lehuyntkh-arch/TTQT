// Gộp các cách chạy: form (Form_Nhap_Ma, xuất đủ báo cáo, quyết định, phụ lục) hoặc workflow khác gọi qua Tu_WF_C1:
// WF-C1 che_do = 'phu_luc' (chỉ xuất phụ lục); WF-C2 che_do = 'bao_cao' (báo cáo theo phụ lục hoàn chỉnh pl_file_id; tham_quyen theo phụ lục);
// WF-C3 che_do = 'quyet_dinh' (dự thảo quyết định theo báo cáo hoàn chỉnh bc_file_id, dán sheet QĐ-… của pl_file_id).
// Giữ tên Form_Ma_Ho_So vì code phía sau đọc $('Form_Ma_Ho_So').
const j = $input.first().json;
return [{ json: { dossier_id: String(j.dossier_id || '').trim(), che_do: String(j.che_do || '').trim(), pl_file_id: String(j.pl_file_id || '').trim(), tham_quyen: String(j.tham_quyen || '').trim().toUpperCase(), bc_file_id: String(j.bc_file_id || '').trim() } }];
