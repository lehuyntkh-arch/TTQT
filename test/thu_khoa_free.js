// Thử các node Kiem_Free* của SW-File (khóa miễn phí trước, người dùng chốt 16/12/2026) với các kiểu trả lời Gemini thường gặp:
// D5: hết quota vẫn chờ miễn phí, lỗi cấu hình hoặc phản hồi rỗng phải báo.
const fs = require('fs'), path = require('path');
const thuMuc = path.join(__dirname, '..', 'nodes', 'SW-File');
const files = fs.readdirSync(thuMuc).filter(function (f) { return /^Kiem_Free.*\.js$/.test(f); });
const CA = [
  ['co noi dung', { candidates: [{ content: { parts: [{ text: '{}' }] } }] }, false, 'ok'],
  ['429 theo phut', { error: 'The service is receiving too many requests from you [429] quota GenerateRequestsPerMinutePerProjectPerModel-FreeTier' }, false, 'cho'],
  ['429 theo phut, da cho', { error: '429 Too Many Requests per minute' }, true, 'cho'],
  ['het han muc ngay', { error: { message: '429 RESOURCE_EXHAUSTED quota GenerateRequestsPerDayPerProjectPerModel-FreeTier' } }, false, 'cho'],
  ['mo hinh khong co o goi mien phi', { error: '429 quota exceeded, limit: 0, model gemini-x' }, false, 'loi'],
  ['qua tai 503', { error: 'The service is currently unavailable 503 overloaded' }, false, 'cho'],
  ['tra rong', { candidates: [{ finishReason: 'RECITATION' }] }, false, 'loi']
];
let sai = 0, so = 0;
files.forEach(function (f) {
  const code = fs.readFileSync(path.join(thuMuc, f), 'utf8');
  CA.forEach(function (c) {
    const $ = function (n) {
      if (/^Cho_Free/.test(n)) return { isExecuted: c[2] };
      if (n === 'Ghep_PDF_Trang_Dau') return { isExecuted: false };
      return { first: function () { return { json: { _kl_loai: 'hop_dong', sample_text: 'x' }, binary: { data: 'FILE' } }; } };
    };
    let r; try { r = new Function('$', '$input', code)($, { first: function () { return { json: c[1] }; } })[0]; }
    catch (e) {
      if (c[3] !== 'loi' || !/Không gọi trả phí/.test(e.message)) throw e;
      so++; return;
    }
    if (c[3] === 'cho' && !(r.json._cho_giay >= 70)) throw Error('Thiếu thời gian chờ');
    so++;
    const giuVao = c[3] === 'ok' || (r.binary && r.binary.data === 'FILE');
    if (r.json._free_kq !== c[3] || !giuVao) { sai++; console.log('SAI ' + f + ' / ' + c[0] + ': ' + r.json._free_kq + (giuVao ? '' : ' (mất file đầu vào)')); }
  });
});
console.log('Khóa miễn phí trước (' + files.length + ' node Kiem_Free): ' + (so - sai) + '/' + so + ' ca đúng');
process.exit(sai || files.length < 5 ? 1 : 0);
