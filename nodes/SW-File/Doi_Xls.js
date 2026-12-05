// File .xls (Excel 97-2003) chuyển thành .xlsx trong bộ nhớ bằng thư viện xlsx (image ttqt-n8n, 05/12/2026) để Mau_Bang đọc như cũ; .xlsx đi thẳng.
// File Excel > 12 MB (bảng khối lượng, không phải mẫu biểu QTDA) không nạp vào bộ chạy Code: đọc làm treo task runner trên máy 1 GB (05/12/2026). Bỏ binary, Mau_Bang báo lỗi để xem tay.
const XLSX = require('xlsx');
const MAX_EXCEL_BYTE = 12000000;
const ra = [];
for (let i = 0; i < $input.all().length; i++) {
  const it = $input.all()[i];
  const bin = it.binary && it.binary.data;
  if (!bin) { ra.push(it); continue; }
  if (Number(bin.bytes) > MAX_EXCEL_BYTE) { ra.push({ json: Object.assign({}, it.json, { _qua_lon_mb: Math.round(Number(bin.bytes) / 1e6) }), pairedItem: { item: i } }); continue; }
  const buf = await this.helpers.getBinaryDataBuffer(i, 'data');
  if (buf.length > 3 && buf[0] === 0x50 && buf[1] === 0x4b) { ra.push(it); continue; }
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
