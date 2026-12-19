// Khóa miễn phí trước (người dùng chốt 16/12/2026): Gemini_Tom_Khung_Free có nội dung thì dùng luôn; lỗi (hết hạn mức, quá tải, mô hình không có ở gói miễn phí...)
// thì Gemini_Tom_Khung (khóa trả phí) tóm lại với cùng lời nhắc (Tom_Bo_Mau). Khóa miễn phí đã tự thử lại 1 lần sau 5 giây.
const j = $input.first().json || {};
const c = (j.candidates && j.candidates[0]) ? j.candidates[0] : {};
const coNoiDung = !j.error && c.finishReason !== 'MAX_TOKENS' && ((typeof j.text === 'string' && j.text.length > 0) || (c.content && Array.isArray(c.content.parts) && c.content.parts.length > 0));
if (coNoiDung) { return [{ json: Object.assign({}, j, { _nhanh: 'mien_phi', _free_kq: 'ok' }) }]; }
const loi = j.error ? (typeof j.error === 'string' ? j.error : JSON.stringify(j.error)) : 'khong tra ve noi dung' + (c.finishReason ? ' (' + c.finishReason + ')' : '');
return [{ json: Object.assign({}, $('Tom_Bo_Mau').first().json, { _free_kq: 'tra_phi', _free_loi: loi.replace(/\s+/g, ' ').slice(0, 300) }) }];
