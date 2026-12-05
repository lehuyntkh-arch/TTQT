// Tách ảnh JPEG trang 1 từ 8 MB đầu file PDF scan (ảnh trang scan lưu dạng DCTDecode).
// Không thấy ảnh thì đánh dấu để lấy ảnh xem trước của Google Drive.
const out = [];
const items = $input.all();
const goc = $('Tach_File_Lon').all();
for (let i = 0; i < items.length; i++) {
  const it = items[i];
  const pi = it.pairedItem && typeof it.pairedItem.item === 'number' ? it.pairedItem.item : i;
  const m = Object.assign({}, goc[pi].json);
  m.can_thumb = true; m.nguon_anh = '';
  try {
    if (it.binary && it.binary.data) {
      const buf = await this.helpers.getBinaryDataBuffer(i, 'data');
      const s = buf.indexOf(Buffer.from([0xFF, 0xD8, 0xFF]));
      if (s >= 0) {
        let e = buf.indexOf('endstream', s); if (e < 0) { e = buf.length; }
        let j = buf.slice(s, e);
        let k = j.length; while (k > 2 && !(j[k - 2] === 0xFF && j[k - 1] === 0xD9)) { k--; }
        if (k > 2) { j = j.slice(0, k); }
        if (j.length > 2000) {
          const bin = await this.helpers.prepareBinaryData(j, 'trang1.jpg', 'image/jpeg');
          m.can_thumb = false; m.nguon_anh = 'anh scan trang 1 trong file';
          out.push({ json: m, binary: { data: bin }, pairedItem: { item: pi } });
          continue;
        }
      }
    } else { m.loi_tai = String((it.json && it.json.error && (it.json.error.message || it.json.error)) || 'khong tai duoc doan dau file'); }
  } catch (e) { m.loi_tai = String(e.message || e); }
  out.push({ json: m, pairedItem: { item: pi } });
}
return out;
