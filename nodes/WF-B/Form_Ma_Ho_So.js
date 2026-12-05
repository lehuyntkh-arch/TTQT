// Gộp hai cách chạy: form (Form_Nhap_Ma) hoặc WF-0 gọi sau đợt cuối (Tu_WF0). Giữ tên Form_Ma_Ho_So vì code phía sau đọc $('Form_Ma_Ho_So').
return [{ json: { dossier_id: String($input.first().json.dossier_id || '').trim() } }];
