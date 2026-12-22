// Trả kết quả ghi cho trang: dòng đã ghi, dòng có người sửa trước
const k = $('So_Truoc_Ghi').first().json;
return [{ json: { da_ghi: k.ghi.map(function (r) { return r.finding_id; }), xung_dot: k.xung_dot, bo: k.bo } }];
