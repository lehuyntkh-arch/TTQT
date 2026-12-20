// Trả kết quả cho nơi gọi (form, workflow khác): trạng thái, file quyết định, ghi chú như dòng Run_Log.
const r = $('Tao_Run_Log').first().json, c = (function () { try { return $('Ket_WF_C').first().json; } catch (e) { return {}; } })();
return [{ json: { dossier_id: r.dossier_id, trang_thai: r.trang_thai, file_quyet_dinh: c.file_quyet_dinh || '', file_id: c.file_id || '', ghi_chu: r.ghi_chu } }];
