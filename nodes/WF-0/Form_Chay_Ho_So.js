// Gộp hai cách chạy: form (Form_Nhap_Ma_HS, đợt 1) hoặc WF-0 tự gọi đợt tiếp (Tu_Dot_Truoc). Giữ tên Form_Chay_Ho_So vì Gop_Config đọc $('Form_Chay_Ho_So').
const j = $input.first().json || {};
return [{ json: { dossier_id: String(j.dossier_id || '').trim(), dot: Number(j.dot) > 0 ? Number(j.dot) : 1 } }];
