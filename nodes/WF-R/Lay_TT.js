// Gom cập nhật thông tin dự án (Thong_Tin_Du_An) theo ý kiến chuyên viên
const tt = [];
for (let r = 0; r < 50; r++) { let it = []; try { it = $('Doc_Tra_Loi').all(0, r); } catch (e) { break; } if (!it || !it.length) { break; } it.forEach(function (i) { (i.json._tt || []).forEach(function (t) { tt.push({ json: t }); }); }); }
return tt.length ? tt : [{ json: { _rong: true } }];
