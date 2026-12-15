// Mảnh Exact_Store mới của file cũ thay một phần (đã bỏ khối được nộp lại)
const k = $('Lap_Ke_Hoach').first().json;
const ra = (k.manh_moi || []).map(function (m) { return { json: m }; });
return ra.length ? ra : [{ json: { _bo: true } }];
