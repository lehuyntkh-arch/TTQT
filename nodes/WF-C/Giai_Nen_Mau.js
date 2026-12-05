// Giải nén file mẫu Word bằng pizzip (image ttqt-n8n, 05/12/2026) rồi đóng gói lại kiểu store (không nén):
// Soan_File chỉ còn đọc file không nén, không phải tự giải nén DEFLATE bằng code thuần JS. File lỗi thì báo rõ tên.
const PizZip = require('pizzip');
const items = $input.all(), out = [];
for (let i = 0; i < items.length; i++) {
  const it = items[i];
  if (!it.binary || !it.binary.data) { out.push(it); continue; }
  let buf;
  try { buf = new PizZip(await this.helpers.getBinaryDataBuffer(i, 'data')).generate({ type: 'nodebuffer', compression: 'STORE' }); }
  catch (e) { throw new Error('File mau khong mo duoc (' + (it.json.name || it.json.file_id || it.json.id) + '): ' + e.message + '. Kiem tra file .docx trong 03_Mau_bieu.'); }
  const b = await this.helpers.prepareBinaryData(buf, it.binary.data.fileName || 'mau.docx', it.binary.data.mimeType || 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
  out.push({ json: it.json, binary: { data: b }, pairedItem: { item: i } });
}
return out;
