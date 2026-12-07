// Đánh giá kết quả gọi Gemini: có nội dung → ok; lỗi hạn mức theo ngày → bỏ bậc này cho các việc sau rồi chọn bậc kế; hạn mức theo phút hoặc quá tải → đợi rồi gọi lại
// (đợi quá 3 lần ở khóa miễn phí thì coi như hết hạn mức ngày); lỗi khác (mô hình không có ở gói miễn phí, yêu cầu hỏng) → bậc kế cho riêng việc này.
const truoc = $('Chon_Bac').first();
const S = JSON.parse(JSON.stringify(truoc.json));
const job = S._job, bac = S._bac;
const j = $input.first().json || {};
const c = (j.candidates && j.candidates[0]) ? j.candidates[0] : {};
let text = '';
if (typeof j.text === 'string') text = j.text;
else if (c.content && Array.isArray(c.content.parts)) text = c.content.parts.map(function (p) { return p.text || ''; }).join('');
const u = j.usageMetadata || {};
const vao = u.promptTokenCount || 0, ra = (u.candidatesTokenCount || 0) + (u.thoughtsTokenCount || 0);
if (bac === 'tp') { S.tok.tp_vao += vao; S.tok.tp_ra += ra; } else { S.tok.free_vao += vao; S.tok.free_ra += ra; }
S.goi++;
if (!j.error && text) { S._kq = { trang_thai: 'ok', text: text, fr: c.finishReason || null, bac: bac }; return [{ json: S }]; }
const loi = j.error ? JSON.stringify(j.error).slice(0, 1500) : 'khong tra ve noi dung' + (c.finishReason ? ' (' + c.finishReason + ')' : '');
const ngay = /per\s*day|perday|daily|requests_?per_?day|RPD/i.test(loi);
const phut = /429|resource.?exhausted|too many requests|quota|rate.?limit|per\s*minute|perminute/i.test(loi);
const tam = /50[023]|overloaded|unavailable|internal error|timed? ?out|ECONNRESET|socket hang up|deadline/i.test(loi);
job.bac.lan++;
const ghi = function (s) { job.bac.ly_do = (bac + ': ' + s + ' | ' + loi.slice(0, 200)).slice(0, 400); };
if (ngay && bac !== 'tp') { S.het[bac] = true; ghi('het han muc ngay'); S.log.push('Khoa/mo hinh ' + bac + ' het han muc ngay, chuyen bac sau'); S._kq = { trang_thai: 'doi' }; }
else if ((phut || tam) && job.bac.cho < 3) { job.bac.cho++; ghi(phut ? 'han muc phut' : 'qua tai'); S._kq = { trang_thai: 'cho' }; S._cho_giay = S.cfg.CHO_GIAY || 60; }
else if (phut && bac !== 'tp') { S.het[bac] = true; job.bac.cho = 0; ghi('han muc lap lai, coi nhu het ngay'); S.log.push('Khoa/mo hinh ' + bac + ' bao han muc lien tuc, chuyen bac sau'); S._kq = { trang_thai: 'doi' }; }
else if (bac !== 'tp') { job.bac.bo[bac] = true; job.bac.cho = 0; ghi('loi khac'); S._kq = { trang_thai: 'doi' }; }
else { ghi('khoa tra phi loi'); S._kq = { trang_thai: 'bo', loi: job.bac.ly_do }; }
return [{ json: S, binary: truoc.binary }];
