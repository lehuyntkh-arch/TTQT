// File chủ đầu tư nộp lại trong Ho_So/Cap_Nhat. moi: mọi file đọc được (pdf, docx, xlsx, xls); can_doc: file chưa có trong Exact_Store
// (chạy lại WF-U sau khi lỗi giữa chừng thì không đọc lại file đã đọc). File .doc, thư mục con, file khác: chỉ báo, không xử lý.
const t = $('Tim_Thu_Muc').first().json;
const did = t.dossier_id;
const ds = [], canh = [];
if (!t.cap_nhat_id) {
  return [{ json: { dossier_id: did, moi: [], can_doc: [], thong_bao: 'Chua co thu muc Cap_Nhat ngay duoi Ho_So. Tao thu muc Ho_So/Cap_Nhat, bo cac file chu dau tu nop lai vao do roi chay lai WF-U.' } }];
}
const r = $('Liet_Ke_Cap_Nhat').first().json || {};
if (r.error) { throw new Error('Khong liet ke duoc thu muc Cap_Nhat: ' + String(r.error.message || r.error)); }
if (r.nextPageToken) { canh.push('Cap_Nhat co hon 1000 muc, moi lay 1000 muc dau'); }
(r.files || []).forEach(function (f) {
  const ten = String(f.name || '');
  if (f.mimeType === 'application/vnd.google-apps.folder') { canh.push('Bo qua thu muc con ' + ten + ' (bo file thang vao Cap_Nhat)'); return; }
  if (/\.doc$/i.test(ten)) { canh.push('Bo qua ' + ten + ': luu lai thanh .docx hoac .pdf'); return; }
  if (!/\.(pdf|docx|xlsx|xls)$/i.test(ten)) { canh.push('Bo qua ' + ten + ': khong phai pdf, docx, xlsx'); return; }
  ds.push({ id: f.id, name: ten, parent: t.cap_nhat_id });
});
const da = {};
$('Doc_Exact_Truoc').all().forEach(function (i) { const j = i.json || {}; if (String(j.dossier_id === undefined ? '' : j.dossier_id).trim() === did && j.ref_id) { da[String(j.ref_id).trim().slice(-6)] = true; } });
const canDoc = ds.filter(function (f) { return !da[String(f.id).slice(-6)]; });
const tb = ds.length ? '' : 'Thu muc Ho_So/Cap_Nhat khong co file pdf, docx, xlsx nao' + (canh.length ? ' (' + canh.join('; ') + ')' : '') + '.';
return [{ json: { dossier_id: did, moi: ds, can_doc: canDoc, canh: canh, thong_bao: tb } }];
