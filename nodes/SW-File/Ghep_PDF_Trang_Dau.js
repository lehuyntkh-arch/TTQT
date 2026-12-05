// File PDF > 40 MB (người dùng chốt 02/12/2026): chỉ đọc N trang đầu. Đoạn đầu file (Tai_Doan_Dau_File) chứa ảnh scan từng trang
// (JPEG, /DCTDecode, nằm theo thứ tự trang). Tách N ảnh trang đầu rồi ghép thành một PDF mới nhỏ để Gemini bóc tách như file thường.
// Không tìm thấy ảnh JPEG cỡ trang (PDF chữ, nén khác): báo lỗi để chuyên viên tách trang thủ công.
const g = $('Gop_Config').first().json;
const N = Math.max(1, Number(g.trang_dau) || 20);
const buf = await this.helpers.getBinaryDataBuffer(0, 'data');
const B = function (s) { return Buffer.from(s, 'latin1'); };
const anh = [];
let p = 0;
while (anh.length < N) {
  const i = buf.indexOf('/Image', p, 'latin1'); if (i < 0) break;
  p = i + 6;
  // từ điển của đối tượng: từ 'obj' gần nhất phía trước đến từ khóa 'stream'
  const dau = Math.max(0, buf.lastIndexOf(' obj', i, 'latin1'));
  const st = buf.indexOf('stream', i, 'latin1'); if (st < 0) break;
  const tu = buf.slice(dau, st).toString('latin1');
  if (!/\/Subtype\s*\/Image/.test(tu) || !/DCTDecode/.test(tu) || /JPXDecode|FlateDecode/.test(tu)) continue;
  const w = +((tu.match(/\/Width\s+(\d+)/) || [])[1] || 0), h = +((tu.match(/\/Height\s+(\d+)/) || [])[1] || 0);
  let s0 = st + 6; if (buf[s0] === 0x0D) s0++; if (buf[s0] === 0x0A) s0++;
  const e = buf.indexOf('endstream', s0, 'latin1'); if (e < 0) break; // ảnh bị cắt ở cuối đoạn tải: dừng
  p = e;
  let k = e; while (k > s0 + 2 && !(buf[k - 2] === 0xFF && buf[k - 1] === 0xD9)) k--;
  if (k <= s0 + 2 || buf[s0] !== 0xFF || buf[s0 + 1] !== 0xD8) continue;
  if (w * h < 1000000) continue; // logo, ảnh nhỏ: không phải trang scan
  const jpg = buf.slice(s0, k);
  // số kênh màu theo marker SOF của JPEG
  let nc = 3;
  for (let q = 2; q < jpg.length - 10;) {
    if (jpg[q] !== 0xFF) { q++; continue; }
    const mk = jpg[q + 1];
    if (mk >= 0xC0 && mk <= 0xCF && mk !== 0xC4 && mk !== 0xC8 && mk !== 0xCC) { nc = jpg[q + 9]; break; }
    if (mk === 0xD8 || mk === 0x01 || (mk >= 0xD0 && mk <= 0xD7)) { q += 2; continue; }
    q += 2 + jpg.readUInt16BE(q + 2);
  }
  anh.push({ w: w, h: h, jpg: jpg, cs: nc === 1 ? '/DeviceGray' : (nc === 4 ? '/DeviceCMYK' : '/DeviceRGB'), cmyk: nc === 4 });
}
if (!anh.length) throw new Error('Khong tach duoc trang dau cua file lon ' + g.ten_file + ' (khong phai PDF anh scan JPEG): tach cac trang can thiet thanh file <= 40 MB dua vao Ho_So');
// Ghép PDF: 1 Catalog, 2 Pages, mỗi trang 3 đối tượng (Page, ảnh, nội dung). Kích thước trang theo 300 dpi.
const phan = [], vt = [];
let len = 0;
const them = function (b) { phan.push(b); len += b.length; };
them(B('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n'));
const obj = function (n, body, stream) { vt[n] = len; them(B(n + ' 0 obj\n' + body + (stream ? '\nstream\n' : '\nendobj\n'))); if (stream) { them(stream); them(B('\nendstream\nendobj\n')); } };
const kids = anh.map(function (a, j) { return (3 + j * 3) + ' 0 R'; }).join(' ');
obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
obj(2, '<< /Type /Pages /Kids [' + kids + '] /Count ' + anh.length + ' >>');
anh.forEach(function (a, j) {
  const np = 3 + j * 3, ni = np + 1, nn = np + 2;
  const W = Math.round(a.w * 72 / 300 * 100) / 100, H = Math.round(a.h * 72 / 300 * 100) / 100;
  const nd = 'q ' + W + ' 0 0 ' + H + ' 0 0 cm /Im0 Do Q';
  obj(np, '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + W + ' ' + H + '] /Resources << /XObject << /Im0 ' + ni + ' 0 R >> >> /Contents ' + nn + ' 0 R >>');
  obj(ni, '<< /Type /XObject /Subtype /Image /Width ' + a.w + ' /Height ' + a.h + ' /ColorSpace ' + a.cs + ' /BitsPerComponent 8 /Filter /DCTDecode' + (a.cmyk ? ' /Decode [1 0 1 0 1 0 1 0]' : '') + ' /Length ' + a.jpg.length + ' >>', a.jpg);
  obj(nn, '<< /Length ' + nd.length + ' >>', B(nd));
});
const soDT = 3 + anh.length * 3;
const xref = len;
let x = 'xref\n0 ' + soDT + '\n0000000000 65535 f \n';
for (let n = 1; n < soDT; n++) x += String(vt[n]).padStart(10, '0') + ' 00000 n \n';
x += 'trailer\n<< /Size ' + soDT + ' /Root 1 0 R >>\nstartxref\n' + xref + '\n%%EOF\n';
them(B(x));
const pdf = Buffer.concat(phan);
const bin = await this.helpers.prepareBinaryData(pdf, String(g.ten_file || 'trang_dau.pdf'), 'application/pdf');
return [{ json: Object.assign({}, g, { trang_doc: anh.length, trang_dau_bytes: buf.length, pdf_bytes: pdf.length }), binary: { data: bin } }];
