// Kết quả trả cho nơi gọi (WF-C1, sau này WF-C2/C3): dat, số vòng, số chỗ sửa/từ chối/ghi chú, token, tom_tat (một dòng cho Xuat_Tu_Dong).
// Ghi file lỗi (Cap_Nhat_File) thì báo trong tom_tat; file trên Drive giữ bản trước khi AI sửa.
const k = $('Ket_Thuc').first().json;
let tom = k.tom_tat;
try { if (k.co_doi && $('Cap_Nhat_File').isExecuted) { const c = $('Cap_Nhat_File').first().json; if (c.error) tom += ' | lỗi ghi Drive: ' + String(c.error.message || c.error).slice(0, 150) + ' (file giữ bản cũ)'; } } catch (e) { }
const r = Object.assign({}, k); delete r.log; r.tom_tat = tom; r.trang_thai = /lỗi/.test(tom) ? 'loi' : 'xong';
return [{ json: r }];
