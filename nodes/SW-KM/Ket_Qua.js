// Kết quả trả cho nơi gọi (SW-KT): trang_thai khong_co_mau | co_san | da_tom | loi, khung {PL, BC, QD} (chuỗi; loại không có thì không có khóa).
// Ba đường tới đây: không có thư mục nhóm (Co_Thu_Muc sai), khung có sẵn hoặc không có file (Can_Tom sai), vừa tóm xong (Ghi_Run_Log).
const da = function (ten) { try { return $(ten).isExecuted; } catch (e) { return false; } };
const yc = $('Form_Ma').first().json;
if (!da('Kiem_Khung')) {
  const tm = $('Chon_Thu_Muc').first().json;
  return [{ json: { nhom_mau: yc.nhom_mau, trang_thai: 'khong_co_mau', khung: {}, dau_bo_mau: '', ghi_chu: tm.ghi_chu } }];
}
const k = $('Kiem_Khung').first().json;
if (!da('Doc_Khung_AI')) {
  return [{ json: { nhom_mau: k.nhom_mau, trang_thai: k.trang_thai, khung: k.khung || {}, dau_bo_mau: k.dau_bo_mau, ghi_chu: [k.ghi_chu, k.bo_qua ? 'bo qua: ' + k.bo_qua : ''].filter(Boolean).join(' | ') } }];
}
const d = $('Doc_Khung_AI').first().json, khung = {};
(d.rows || []).forEach(function (r) { if (r.khung) khung[r.loai] = r.khung; });
return [{ json: { nhom_mau: k.nhom_mau, trang_thai: d.so_dong ? 'da_tom' : 'loi', khung: d.so_dong ? khung : {}, dau_bo_mau: k.dau_bo_mau, ghi_chu: d.log.ghi_chu } }];
