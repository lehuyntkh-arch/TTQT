// Mã hồ sơ: từ form (chạy tay) hoặc từ Kiem_Moi (lịch mỗi phút, tu_dong = true)
let j = $input.first().json || {}, tu = false;
try { const k = $('Kiem_Moi').first(); if (k && k.json && k.json.dossier_id) { j = k.json; tu = true; } } catch (e) { }
return [{ json: { dossier_id: String(j.dossier_id || '').trim(), tu_dong: tu } }];
