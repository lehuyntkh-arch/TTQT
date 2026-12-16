// Khóa miễn phí trước (người dùng chốt 16/12/2026): Gemini_Trang_Dau_Free có nội dung thì dùng luôn; lỗi (hết hạn mức, quá tải, mô hình không có ở gói miễn phí...)
// thì Gemini_Trang_Dau (khóa trả phí) đọc lại với cùng đầu vào. Khóa miễn phí đã tự thử lại 1 lần sau 5 giây.
const j = $input.item.json || {};
const c = (j.candidates && j.candidates[0]) ? j.candidates[0] : {};
const coNoiDung = !j.error && ((typeof j.text === 'string' && j.text.length > 0) || (c.content && Array.isArray(c.content.parts) && c.content.parts.length > 0));
if (coNoiDung) { return { json: Object.assign({}, j, { _nhanh: 'mien_phi', _free_kq: 'ok' }) }; }
const loi = j.error ? (typeof j.error === 'string' ? j.error : JSON.stringify(j.error)) : 'khong tra ve noi dung' + (c.finishReason ? ' (' + c.finishReason + ')' : '');
let goc = null;
try { goc = $('Tai_Anh_Drive').item; } catch (e) { goc = null; }
if (!goc || !goc.binary) { try { goc = $('Can_Anh_Drive').item; } catch (e) { } }
const ra = { json: Object.assign({}, (goc && goc.json) || {}, { _free_kq: 'tra_phi', _free_loi: loi.replace(/\s+/g, ' ').slice(0, 300) }) };
if (goc && goc.binary) ra.binary = goc.binary;
return ra;
