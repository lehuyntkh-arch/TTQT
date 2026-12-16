// Khóa miễn phí trước (người dùng chốt 16/12/2026): Gemini_Boc_Tach_Free có nội dung thì dùng luôn (_free_kq ok).
// Hạn mức theo phút hoặc quá tải, lần đầu: Cho_Free_Tach chờ CHO_FREE_GIAY giây (Config, mặc định 60) rồi gọi lại khóa miễn phí (_free_kq cho).
// Hết hạn mức ngày, mô hình không có ở gói miễn phí, lỗi khác, hoặc đã chờ một lần: Gemini_Boc_Tach (khóa trả phí) đọc với cùng đầu vào (_free_kq tra_phi).
const j = $input.first().json || {};
const c = (j.candidates && j.candidates[0]) ? j.candidates[0] : {};
const coNoiDung = !j.error && ((typeof j.text === 'string' && j.text.length > 0) || (c.content && Array.isArray(c.content.parts) && c.content.parts.length > 0));
if (coNoiDung) { return [{ json: Object.assign({}, j, { _nhanh: 'mien_phi', _free_kq: 'ok' }) }]; }
const loi = j.error ? (typeof j.error === 'string' ? j.error : JSON.stringify(j.error)) : 'khong tra ve noi dung' + (c.finishReason ? ' (' + c.finishReason + ')' : '');
const ngay = /per\s*day|perday|daily|requests_?per_?day|RPD/i.test(loi);
const khongCo = /limit:\s*0\b|not found|not supported|unsupported/i.test(loi);
const phut = /429|resource.?exhausted|too many requests|quota|rate.?limit|per\s*minute|perminute/i.test(loi);
const tam = /50[023]|overloaded|unavailable|internal error|timed? ?out|ECONNRESET|socket hang up|deadline/i.test(loi);
let daCho = false; try { daCho = $('Cho_Free_Tach').isExecuted === true; } catch (e) { }
const cho = (phut || tam) && !ngay && !khongCo && !daCho;
const goc = ($('Ghep_PDF_Trang_Dau').isExecuted ? $('Ghep_PDF_Trang_Dau') : $('Tai_File')).first();
return [{ json: Object.assign({}, goc.json || {}, { _free_kq: cho ? 'cho' : 'tra_phi', _free_loi: loi.replace(/\s+/g, ' ').slice(0, 300) }), binary: goc.binary }];
