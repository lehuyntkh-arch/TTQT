const truoc = typeof $prevNode !== "undefined" && $prevNode.name === "Gemini_Tra_Phi" ? $("Lay_Lai_Tra_Phi").last() : $("Chon_Bac").first();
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
// Hết quota thì giữ nguyên model và đầu vào. Không tự chuyển sang trả phí.
const giayCho = function (loi, lan) {
  if (/limit["']?\s*:\s*["']?0\b|invalid.api.key|api.key.not.valid|unauthenticated|permission.denied|not found|not supported|unsupported|\b(401|403|404)\b/i.test(loi))
    throw new Error('Gemini: kiểm tra khóa, quyền, model hoặc hạn mức bằng 0. Không gọi trả phí.');
  const ngay = /per\s*day|daily|requests_?per_?day|\bRPD\b/i.test(loi);
  if (!ngay && !/\b(429|500|502|503|504)\b|resource.?exhausted|too many requests|quota|rate.?limit|overloaded|unavailable|timed? ?out|ECONNRESET|socket hang up|deadline/i.test(loi))
    throw new Error('Gemini: kết quả trống hoặc lỗi không thể tự thử lại. Kiểm tra đầu vào. Không gọi trả phí.');
  const delay = loi.match(/(?:retryDelay|retry in|retry-after)["':\s]+(\d+(?:\.\d+)?)\s*(ms|s)?/i);
  const wait = delay ? Math.ceil(Number(delay[1]) / (delay[2]==='ms'?1000:1)) : 0;
  // Quota ngày Gemini đặt lại lúc nửa đêm giờ Pacific, có chuyển giờ mùa hè.
  if (ngay) {
    const zone = new Intl.DateTimeFormat('en-US',{timeZone:'America/Los_Angeles',day:'2-digit'});
    const now = Date.now(), day = zone.format(now);
    let min = 1;
    while (min < 1501 && zone.format(now+min*60000) === day) min++;
    return Math.max(wait, min*60+60);
  }
  return Math.max(wait, 70 * 2 ** Math.min(5,lan));
};
if (bac === "tp") throw new Error("Gemini trả phí không thành công. Đã tính một lượt, không tự gọi lại.");
S._cho_giay = giayCho(loi, job.bac.cho || 0);
job.bac.cho = (job.bac.cho || 0) + 1;
S._kq = {trang_thai:'cho'};
return [{ json:S, binary:truoc.binary }];
