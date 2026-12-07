// Tách ảnh trang scan (JPEG /DCTDecode, cỡ trang) trong đoạn byte vừa tải, ghép PDF nhỏ cho Gemini.
// Việc tim/quet: lấy ảnh có từ điển bắt đầu trong [tu, den) (đoạn tải dư THUA byte để ảnh cuối không bị cắt), ghi vị trí byte từng trang (o, e) và kích thước.
// Việc boc/hd: lấy đúng các trang đã biết vị trí. PDF không phải ảnh scan mà nhỏ (tải trọn file): gửi nguyên file, Gemini đọc theo số trang.
const S = JSON.parse(JSON.stringify($('Lay_Viec').first().json));
const job = S._job;
const MAX_TRANG = 25;
const it = $input.first();
if (!it.binary || !it.binary.data) {
  S._kq = { trang_thai: 'bo', loi: 'khong tai duoc doan file: ' + String((it.json && it.json.error && (it.json.error.message || it.json.error)) || '?').slice(0, 150) };
  return [{ json: S }];
}
const buf = await this.helpers.getBinaryDataBuffer(0, 'data');
const b0 = Number(job.b0) || 0;
const doc1 = function (dau) {
  // đọc ảnh có từ khóa /Image ở vị trí dau (trong buf); trả {o,e,w,h,c,jpg} hoặc null
  const tu0 = Math.max(0, buf.lastIndexOf(' obj', dau, 'latin1'));
  const st = buf.indexOf('stream', dau, 'latin1'); if (st < 0) return { cat: true };
  const tu = buf.slice(tu0, st).toString('latin1');
  if (!/\/Subtype\s*\/Image/.test(tu) || !/DCTDecode/.test(tu) || /JPXDecode|FlateDecode/.test(tu)) return null;
  const w = +((tu.match(/\/Width\s+(\d+)/) || [])[1] || 0), h = +((tu.match(/\/Height\s+(\d+)/) || [])[1] || 0);
  if (w * h < 1000000) return null;
  let s0 = st + 6; if (buf[s0] === 0x0D) s0++; if (buf[s0] === 0x0A) s0++;
  const e = buf.indexOf('endstream', s0, 'latin1'); if (e < 0) return { cat: true };
  let k = e; while (k > s0 + 2 && !(buf[k - 2] === 0xFF && buf[k - 1] === 0xD9)) k--;
  if (k <= s0 + 2 || buf[s0] !== 0xFF || buf[s0 + 1] !== 0xD8) return null;
  const jpg = buf.slice(s0, k);
  let nc = 3;
  for (let q = 2; q < jpg.length - 10;) {
    if (jpg[q] !== 0xFF) { q++; continue; }
    const mk = jpg[q + 1];
    if (mk >= 0xC0 && mk <= 0xCF && mk !== 0xC4 && mk !== 0xC8 && mk !== 0xCC) { nc = jpg[q + 9]; break; }
    if (mk === 0xD8 || mk === 0x01 || (mk >= 0xD0 && mk <= 0xD7)) { q += 2; continue; }
    q += 2 + jpg.readUInt16BE(q + 2);
  }
  return { o: b0 + s0, e: b0 + k, w: w, h: h, c: nc, jpg: jpg, ketThuc: e };
};
const ghepPDF = function (anh) {
  const B = function (s) { return Buffer.from(s, 'latin1'); };
  const phan = [], vt = []; let len = 0;
  const them = function (b) { phan.push(b); len += b.length; };
  them(B('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n'));
  const obj = function (n, body, stream) { vt[n] = len; them(B(n + ' 0 obj\n' + body + (stream ? '\nstream\n' : '\nendobj\n'))); if (stream) { them(stream); them(B('\nendstream\nendobj\n')); } };
  obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
  obj(2, '<< /Type /Pages /Kids [' + anh.map(function (a, j) { return (3 + j * 3) + ' 0 R'; }).join(' ') + '] /Count ' + anh.length + ' >>');
  anh.forEach(function (a, j) {
    const np = 3 + j * 3, ni = np + 1, nn = np + 2;
    const W = Math.round(a.w * 72 / 300 * 100) / 100, H = Math.round(a.h * 72 / 300 * 100) / 100;
    const nd = 'q ' + W + ' 0 0 ' + H + ' 0 0 cm /Im0 Do Q';
    const cs = a.c === 1 ? '/DeviceGray' : (a.c === 4 ? '/DeviceCMYK' : '/DeviceRGB');
    obj(np, '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + W + ' ' + H + '] /Resources << /XObject << /Im0 ' + ni + ' 0 R >> >> /Contents ' + nn + ' 0 R >>');
    obj(ni, '<< /Type /XObject /Subtype /Image /Width ' + a.w + ' /Height ' + a.h + ' /ColorSpace ' + cs + ' /BitsPerComponent 8 /Filter /DCTDecode' + (a.c === 4 ? ' /Decode [1 0 1 0 1 0 1 0]' : '') + ' /Length ' + a.jpg.length + ' >>', a.jpg);
    obj(nn, '<< /Length ' + nd.length + ' >>', B(nd));
  });
  const soDT = 3 + anh.length * 3, xref = len;
  let x = 'xref\n0 ' + soDT + '\n0000000000 65535 f \n';
  for (let n = 1; n < soDT; n++) x += String(vt[n]).padStart(10, '0') + ' 00000 n \n';
  them(B(x + 'trailer\n<< /Size ' + soDT + ' /Root 1 0 R >>\nstartxref\n' + xref + '\n%%EOF\n'));
  return Buffer.concat(phan);
};
let anh = [];
if (job.loai === 'tim' || job.loai === 'quet') {
  const tu = Number(job.tu) - b0, den = Number(job.den) - b0;
  let p = tu, catCuoi = 0;
  while (true) {
    const i = buf.indexOf('/Image', p, 'latin1'); if (i < 0 || i >= den) break;
    p = i + 6;
    const a = doc1(i);
    if (!a) continue;
    if (a.cat) { catCuoi++; break; }
    p = a.ketThuc;
    if (job.loai === 'tim' && anh.length >= MAX_TRANG) { S._tiep = b0 + i; break; }
    anh.push(a);
  }
  if (catCuoi) S._loi_trang = 'anh trang cuoi cua cua so ' + job.tu + ' bi cat (anh > ' + Math.round((job.b1 - job.den) / 1048576) + ' MB)';
  if (!anh.length && Number(job.tu) === 0) {
    // không thấy ảnh trang scan ở đầu file
    if (Number(job.b1) >= Number(job.size) - 1) {
      S._nguyen = true; S._trang = [];
      if (job.loai === 'quet') { S._kq = { trang_thai: 'ok', khong_goi: true }; return [{ json: S }]; }
      const bin = await this.helpers.prepareBinaryData(buf, String(job.ten || 'file.pdf'), 'application/pdf');
      S._can_gemini = true; return [{ json: S, binary: { data: bin } }];
    }
    S._kq = { trang_thai: 'bo', loi: 'khong phai PDF anh scan JPEG va lon hon ' + Math.round(Number(job.b1) / 1048576) + ' MB: can tach trang thu cong' };
    S._bo_file = true; return [{ json: S }];
  }
  S._trang = anh.map(function (a) { return { o: a.o, e: a.e, w: a.w, h: a.h, c: a.c }; });
  if (job.loai === 'quet' || !anh.length) { S._kq = { trang_thai: 'ok', khong_goi: true }; return [{ json: S }]; }
} else if (job.nguyen) {
  const bin = await this.helpers.prepareBinaryData(buf, String(job.ten || 'file.pdf'), 'application/pdf');
  S._can_gemini = true; return [{ json: S, binary: { data: bin } }];
} else {
  anh = (job.trang || []).map(function (pg) { return { o: pg.o, e: pg.e, w: pg.w, h: pg.h, c: pg.c, jpg: buf.slice(pg.o - b0, pg.e - b0) }; }).filter(function (a) { return a.jpg.length > 100 && a.jpg[0] === 0xFF && a.jpg[1] === 0xD8; });
  if (!anh.length) { S._kq = { trang_thai: 'bo', loi: 'khong lay duoc anh cac trang da xac dinh' }; return [{ json: S }]; }
}
const pdf = ghepPDF(anh);
const bin = await this.helpers.prepareBinaryData(pdf, 'trang.pdf', 'application/pdf');
S._can_gemini = true; S._so_trang_pdf = anh.length;
return [{ json: S, binary: { data: bin } }];
