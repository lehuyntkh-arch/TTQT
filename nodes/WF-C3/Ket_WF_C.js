// Kết quả WF-C che_do quyet_dinh (dòng Run_Log WF-C đã ghi): tên dự thảo quyết định "DuThao_QD_… .docx [ID Drive]", nhóm cho SW-KM/SW-KT
// (WF-C ghi cấp phê duyệt đầu ghi_chu: UBND = nhóm A, B → Nhom_B; STC = nhóm C). WF-C lỗi (Goi_WF_C onError tiếp tục) thì ghi lý do.
const r = $input.all().map(function (i) { return i.json || {}; });
const loi = r.map(function (x) { const e = x.error; return e ? String(typeof e === 'object' ? (e.message || JSON.stringify(e)) : e) : ''; }).filter(Boolean).join(' | ');
const gc = r.map(function (x) { return x.ghi_chu || ''; }).filter(Boolean).join(' | ');
const file = (gc.match(/DuThao_QD_[^\s|;\[]+\.docx(?: \[[^\]]+\])?/) || [''])[0];
const id = (file.match(/\[([^\]]+)\]/) || [])[1] || '';
return [{ json: { trang_thai: loi || !file ? 'loi' : 'xong', file_quyet_dinh: file, file_id: id, nhom: /^\s*UBND/.test(gc) ? 'B' : 'C',
  ghi_chu: loi ? ('WF-C lỗi: ' + loi).slice(0, 500) : (file ? gc : 'WF-C không trả file quyết định: ' + gc).slice(0, 600) } }];
