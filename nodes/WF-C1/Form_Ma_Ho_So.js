// Gộp hai cách chạy: form (Form_Nhap_Ma) hoặc WF-R gọi (Tu_WF_R). che_do = 'phu_luc': WF-C chỉ xuất phụ lục (luồng xuất 3 bước, chốt 17/12/2026).
const did = String($input.first().json.dossier_id || '').trim();
if (!did) throw new Error('Chua co dossier_id');
return [{ json: { dossier_id: did, che_do: 'phu_luc' } }];
