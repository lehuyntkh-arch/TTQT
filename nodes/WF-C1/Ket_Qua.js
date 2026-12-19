// Kết quả WF-C (dòng Run_Log đã ghi) → một dòng tab Xuat_Tu_Dong của hồ sơ: trang_thai xong/loi, file phụ lục "tên [ID Drive]".
// WF-C lỗi (Goi_WF_C bật onError tiếp tục, vd còn dòng Findings "Mới") thì ghi loi kèm lý do: WF-R không tự gọi lại cùng dấu Findings.
// Bước sau của luồng xuất 3 bước: SW-KT (AI rà soát) nối vào đây.
const did = $('Form_Ma_Ho_So').first().json.dossier_id;
const r = $input.all().map(function (i) { return i.json || {}; });
const loi = r.map(function (x) { const e = x.error; return e ? String(typeof e === 'object' ? (e.message || JSON.stringify(e)) : e) : ''; }).filter(Boolean).join(' | ');
const gc = r.map(function (x) { return x.ghi_chu || ''; }).filter(Boolean).join(' | ');
const file = (gc.match(/PhuLuc_[^\s|;\[]+\.xlsx(?: \[[^\]]+\])?/) || [''])[0];
const id = (file.match(/\[([^\]]+)\]/) || [])[1] || '';
return [{ json: { dossier_id: did, trang_thai: loi || !file ? 'loi' : 'xong', luc_xong: new Date().toISOString(), file_phu_luc: file, file_id: id,
  ghi_chu: loi ? ('WF-C lỗi: ' + loi).slice(0, 500) : (file ? gc : 'WF-C không trả file phụ lục: ' + gc).slice(0, 500) } }];
