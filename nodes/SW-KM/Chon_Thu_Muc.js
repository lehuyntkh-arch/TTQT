// Tìm thư mục con của Ho_So_Mau (HO_SO_MAU_FOLDER_ID) đúng tên nhóm (Nhom_B, Nhom_C; không phân biệt hoa thường, dấu cách/gạch dưới).
// Không có thư mục: folder_id rỗng, Co_Thu_Muc chuyển thẳng tới Ket_Qua (khong_co_mau).
const yc = $('Form_Ma').first().json;
const chuan = function (s) { return String(s || '').toLowerCase().replace(/[\s_-]+/g, ''); };
const tm = $input.all().map(function (i) { return i.json; }).filter(function (f) {
  return f && f.id && f.mimeType === 'application/vnd.google-apps.folder' && !f.trashed && chuan(f.name) === chuan(yc.nhom_mau);
});
return [{ json: Object.assign({}, yc, { folder_id: tm.length ? tm[0].id : '', ghi_chu: tm.length ? '' : 'khong thay thu muc ' + yc.nhom_mau + ' trong Ho_So_Mau (HO_SO_MAU_FOLDER_ID)' }) }];
