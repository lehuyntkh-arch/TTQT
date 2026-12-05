// Khóa miễn phí trả nội dung thì dùng luôn; lỗi (hết hạn mức 429, quá tải, mô hình không có ở gói miễn phí...) thì chuyển sang khóa trả phí với cùng file
const j = $input.first().json || {};
const c = (j.candidates && j.candidates[0]) ? j.candidates[0] : {};
const coNoiDung = !j.error && ((typeof j.text === 'string' && j.text.length > 0) || (c.content && Array.isArray(c.content.parts) && c.content.parts.length > 0));
if (coNoiDung) { return [{ json: Object.assign({}, j, { _nhanh: 'mien_phi' }) }]; }
const ly = j.error ? String(j.error.message || j.error) : 'khong tra ve noi dung' + (c.finishReason ? ' (' + c.finishReason + ')' : '');
return [{ json: { _free_loi: ly.slice(0, 200) }, binary: ($('Ghep_PDF_Trang_Dau').isExecuted ? $('Ghep_PDF_Trang_Dau') : $('Tai_File')).first().binary }];
