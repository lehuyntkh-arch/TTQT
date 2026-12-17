// Gộp hai cách chạy: form (Form_Nhap_Ma, xuất đủ báo cáo, quyết định, phụ lục) hoặc WF-C1 gọi (Tu_WF_C1, che_do = 'phu_luc': chỉ xuất phụ lục).
// Giữ tên Form_Ma_Ho_So vì code phía sau đọc $('Form_Ma_Ho_So').
const j = $input.first().json;
return [{ json: { dossier_id: String(j.dossier_id || '').trim(), che_do: String(j.che_do || '').trim() } }];
