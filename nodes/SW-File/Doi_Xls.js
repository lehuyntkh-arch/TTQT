// File .xls (Excel 97-2003) chuyển thành .xlsx trong bộ nhớ bằng thư viện xlsx (image ttqt-n8n, 05/12/2026) để Mau_Bang đọc như cũ; .xlsx đi thẳng.
// File Excel > 12 MB, hoặc có sheet > 30 MB chưa nén, không nạp vào bộ chạy Code (treo task runner trên máy 1 GB, 05/12/2026):
// gắn _qua_lon_mb, bỏ binary; Excel_Lon chuyển sang nhánh Google Sheets tạm (Tao_Sheets_Tam … Lay_File_Lon) để cắt bớt rồi đọc lại.
const XLSX = require('xlsx');
const MAX_EXCEL_BYTE = 12000000, MAX_SHEET_BYTE = 30000000;
// đọc kích thước chưa nén của từng sheet trong thư mục trung tâm của file zip (không giải nén)
const sheetLonNhat = function (buf) {
  let e = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 70000); i--) { if (buf.readUInt32LE(i) === 0x06054b50) { e = i; break; } }
  if (e < 0) return 0;
  let p = buf.readUInt32LE(e + 16), n = buf.readUInt16LE(e + 10), lon = 0;
  for (let k = 0; k < n && p + 46 <= buf.length; k++) {
    if (buf.readUInt32LE(p) !== 0x02014b50) break;
    const usize = buf.readUInt32LE(p + 24), ln = buf.readUInt16LE(p + 28), lx = buf.readUInt16LE(p + 30), lc = buf.readUInt16LE(p + 32);
    const ten = buf.toString('utf8', p + 46, p + 46 + ln);
    if (/^xl\/worksheets\/.*\.xml$/.test(ten) && usize > lon) lon = usize;
    p += 46 + ln + lx + lc;
  }
  return lon;
};
const ra = [];
for (let i = 0; i < $input.all().length; i++) {
  const it = $input.all()[i];
  const bin = it.binary && it.binary.data;
  if (!bin) { ra.push(it); continue; }
  if (Number(bin.bytes) > MAX_EXCEL_BYTE) { ra.push({ json: Object.assign({}, it.json, { _qua_lon_mb: Math.round(Number(bin.bytes) / 1e6) }), pairedItem: { item: i } }); continue; }
  const buf = await this.helpers.getBinaryDataBuffer(i, 'data');
  if (buf.length > 3 && buf[0] === 0x50 && buf[1] === 0x4b) {
    let lon = 0; try { lon = sheetLonNhat(buf); } catch (e) { lon = 0; }
    if (lon > MAX_SHEET_BYTE) { ra.push({ json: Object.assign({}, it.json, { _qua_lon_mb: Math.round(buf.length / 1e6), _sheet_lon_mb: Math.round(lon / 1e6) }), pairedItem: { item: i } }); continue; }
    ra.push(it); continue;
  }
  try {
    const wb = XLSX.read(buf, { type: 'buffer', cellDates: false, cellStyles: false });
    const moi = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx', bookSST: true, compression: true });
    const ten = String(bin.fileName || 'file.xls').replace(/\.xls$/i, '') + '.xlsx';
    const b = await this.helpers.prepareBinaryData(moi, ten, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    ra.push({ json: Object.assign({}, it.json, { _doi_tu_xls: true }), binary: { data: b }, pairedItem: { item: i } });
  } catch (e) {
    ra.push(it);
  }
}
return ra;
