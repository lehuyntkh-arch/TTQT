const j = $input.item.json || {};
const c = (j.candidates && j.candidates[0]) ? j.candidates[0] : {};
const coNoiDung = !j.error && ((typeof j.text === 'string' && j.text.length > 0) || (c.content && Array.isArray(c.content.parts) && c.content.parts.length > 0));
if (coNoiDung) { return { json: Object.assign({}, j, { _nhanh: 'mien_phi', _free_kq: 'ok' }) }; }
const loi = j.error ? (typeof j.error === 'string' ? j.error : JSON.stringify(j.error)) : 'khong tra ve noi dung' + (c.finishReason ? ' (' + c.finishReason + ')' : '');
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
const choGiay = giayCho(loi, typeof $runIndex === 'number' ? $runIndex : 0);
let goc = null;
try { goc = $('Tai_Anh_Drive').item; } catch (e) { goc = null; }
if (!goc || !goc.binary) { try { goc = $('Can_Anh_Drive').item; } catch (e) { } }
const ra = { json: Object.assign({}, (goc && goc.json) || {}, { _free_kq: 'cho', _cho_giay: choGiay, _free_loi: loi.replace(/\s+/g, ' ').slice(0, 300) }) };
if (goc && goc.binary) ra.binary = goc.binary;
return ra;
