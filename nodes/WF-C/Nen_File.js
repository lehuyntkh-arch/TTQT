// Nén lại file xuất (.docx, .xlsx) bằng pizzip DEFLATE (image ttqt-n8n, 05/12/2026): Soan_File, Dung_Phu_Luc đóng gói không nén nên file lớn gấp ~10 lần.
// Mở lại được mới thay; lỗi thì giữ nguyên file của Dung_Phu_Luc và ghi thêm cảnh báo.
// Đ13 (20/12/2026): đếm chỗ trống [CẦN BỔ SUNG] / [ĐIỀN TAY] / [CẦN KIỂM TRA] trong chữ của file (bỏ thẻ XML) → json.dem_cho; Tao_Run_Log ghi vào Run_Log.
const MAU_CHO = { cbs: /\[CẦN BỔ SUNG/g, dt: /\[ĐIỀN TAY/g, ckt: /\[CẦN KIỂM TRA/g };
function demCho(z) {
  const d = { cbs: 0, dt: 0, ckt: 0 };
  Object.keys(z.files).forEach(function (t) {
    if (!/^(word|xl)\/.*\.xml$/.test(t) || z.files[t].dir) return;
    const chu = z.file(t).asText().replace(/<[^>]+>/g, '').normalize('NFC');
    Object.keys(MAU_CHO).forEach(function (k) { d[k] += (chu.match(MAU_CHO[k]) || []).length; });
  });
  return d;
}
const PizZip = require('pizzip');
const items = $input.all(), out = [];
for (let i = 0; i < items.length; i++) {
  const it = items[i];
  if (!it.binary || !it.binary.data) { out.push(it); continue; }
  try {
    const z = new PizZip(await this.helpers.getBinaryDataBuffer(i, 'data'));
    if (!z.file('[Content_Types].xml')) throw new Error('thieu [Content_Types].xml');
    let dem = null;
    try { dem = demCho(z); } catch (e) { dem = null; }
    const moi = z.generate({ type: 'nodebuffer', compression: 'DEFLATE', compressionOptions: { level: 6 } });
    new PizZip(moi);
    const b = await this.helpers.prepareBinaryData(moi, it.binary.data.fileName || String(it.json.ten_file || ''), it.binary.data.mimeType);
    out.push({ json: dem ? Object.assign({}, it.json, { dem_cho: dem }) : it.json, binary: { data: b }, pairedItem: { item: i } });
  } catch (e) {
    const j = Object.assign({}, it.json);
    j.canh_bao = [j.canh_bao, 'Nen_File: khong nen duoc ' + (j.ten_file || '') + ' (' + String(e.message || e).slice(0, 120) + '), giu file goc'].filter(Boolean).join(' | ');
    out.push({ json: j, binary: it.binary, pairedItem: { item: i } });
  }
}
return out;