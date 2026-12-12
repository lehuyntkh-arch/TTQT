// Hàm dùng chung cho scripts/ và test/: quy tắc đặt tên file node và nhận prompt Gemini (một nơi duy nhất).
const path = require('path');
const GOC = path.join(__dirname, '..');
// Tên file của node: ký tự không phải chữ, số, _ . - thành _
const tenFile = function (n) { return String(n).replace(/[^\p{L}\p{N}_.-]/gu, '_'); };
// Prompt Gemini của node (text, options.systemMessage hoặc messages.values), chỉ lấy chuỗi > 200 ký tự, không phải biểu thức
const promptCua = function (p) {
  p = p || {};
  let txt = p.text || (p.options || {}).systemMessage;
  const msgs = ((p.messages || {}).values) || [];
  if (!txt && msgs.length) txt = msgs.map(function (m) { return String(m.content === undefined || m.content === null ? '' : m.content); }).join('\n\n---\n\n');
  return typeof txt === 'string' && txt.length > 200 && txt.indexOf('={{') !== 0 ? txt : null;
};
const tenWf = function (w) { return w.name.split('_')[0]; };
module.exports = { GOC: GOC, tenFile: tenFile, promptCua: promptCua, tenWf: tenWf };
