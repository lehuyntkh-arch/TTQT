// Trả danh sách file cho Gom_File sau khi chuyển định dạng: bỏ file .xls/.doc đã chuyển (hoặc đã có bản chuyển), thêm file mới; ghi kết quả vào cảnh báo quét (Run_Log)
const t = $('Tim_File_Cu').all().map(function (i) { return i.json; });
const st = t[0]._st;
const files = st.files.slice();
const canh = (st.canh || []).slice();
const bo = {};
const ten = function (f) { return (f.thu_muc || '') + '/' + String(f.name || '').toLowerCase(); };
const coTen = {}; files.forEach(function (f) { coTen[ten(f)] = true; });
files.forEach(function (f) {
  const m = String(f.name || '').match(/^(.*)\.(xls|doc)$/i);
  if (m && coTen[(f.thu_muc || '') + '/' + (m[1] + (m[2].toLowerCase() === 'xls' ? '.xlsx' : '.pdf')).toLowerCase()]) { bo[f.id] = true; }
});
let up = [];
try { up = $('Tai_Len_File_Moi').all(); } catch (e) { up = []; }
const ok = [], loi = [];
t.filter(function (x) { return x.id; }).forEach(function (x, k) {
  const u = up[k] && up[k].json;
  const duong = (x.thu_muc ? x.thu_muc + '/' : '') + x.name;
  if (u && u.id && !u.error) {
    bo[x.id] = true;
    files.push({ id: u.id, name: x.ten_moi, mimeType: x.kieu === 'xls' ? 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' : 'application/pdf', size: Number(u.size) || 0, md5: u.md5Checksum || '', thu_muc: x.thu_muc, goi: x.goi, parent: x.parent });
    ok.push(duong + ' -> ' + x.ten_moi);
  } else {
    loi.push(duong + (u && u.error ? ' (' + String(u.error.message || u.error).slice(0, 120) + ')' : ''));
  }
});
if (ok.length) { canh.push('DA TU CHUYEN DINH DANG ' + ok.length + ' file (file goc cat o Ho_So/_Ban_Goc_Cu): ' + ok.join('; ')); }
if (loi.length) { canh.push('KHONG TU CHUYEN DUOC ' + loi.length + ' file .xls/.doc, can mo va luu lai thu cong: ' + loi.join('; ')); }
const ra = Object.assign({}, st, { files: files.filter(function (f) { return !bo[f.id]; }), canh: canh });
return [{ json: ra }];
