// Gom mọi vòng (AI1 → AI2 → Ap_Sua, tối đa 2 vòng): token từng lần gọi Gemini, số chỗ sửa, từ chối, ghi chú, vấn đề còn tồn.
// co_doi: có vòng ghi được vào file (sửa hoặc ghi chú, không lỗi cấu trúc) → Cap_Nhat_File ghi đè đúng file đã xuất (giữ ID, tên).
// File cuối = file của vòng cuối (Ap_Sua giữ file cũ khi một vòng lỗi). Mỗi lần gọi Gemini một dòng Run_Log, thêm một dòng tổng.
const cb = $('Chuan_Bi').first().json, it = $input.first(), luc = new Date().toISOString();
// Mỗi lần đổi phiên bản bắt đầu lại từ vòng 1, bỏ kết quả cũ.
const truoc = $runIndex > 0 ? $('Ket_Thuc').first(0, $runIndex - 1).json.moc : {};
const moc = {};
const chay = function (ten) { const kq = []; const dau = truoc[ten] || 0; for (let r = dau; r < dau + 2; r++) { try { const a = $(ten).all(0, r); if (!a || !a.length) break; kq.push(a[0].json); } catch (e) { break; } } moc[ten] = dau + kq.length; return kq; };
const ai1 = chay('Doc_AI1'), ai2 = chay('Doc_AI2'), ap = chay('Ap_Sua');
const cong = function (ds, k) { return ds.reduce(function (s, x) { return s + (+((x[k] || {}).vao) || 0); }, 0); };
const congRa = function (ds, k) { return ds.reduce(function (s, x) { return s + (+((x[k] || {}).ra) || 0); }, 0); };
const tokVao = cong(ai1, 'tk') + cong(ai2, 'tk2'), tokRa = congRa(ai1, 'tk') + congRa(ai2, 'tk2');
const sum = function (k) { return ap.reduce(function (s, x) { return s + (+x[k] || 0); }, 0); };
const loiCT = ap.filter(function (x) { return (x.loi_cau_truc || []).length || x.loi; }).map(function (x) { return 'vòng ' + x.vong + ': ' + (x.loi || (x.loi_cau_truc || []).join('; ')); });
const co_doi = ap.some(function (x) { return x.da_ghi && !x.loi && !(x.loi_cau_truc || []).length; });
const cuoi = ai1[ai1.length - 1] || {}, dat = !!cuoi.dat && !cuoi.loi;
const ton = (cuoi.van_de_chu || []).length, loiAI = ai1.concat(ai2).map(function (x) { return x.loi || x.loi2; }).filter(Boolean);
const tom_tat = [
  'AI rà ' + ({ PL: 'phụ lục', BC: 'báo cáo', QD: 'quyết định' }[cb.loai] || cb.loai) + ' ' + ai1.length + ' vòng' + (dat ? ', đạt' : ', chưa đạt'),
  'sửa ' + sum('so_da_sua') + ' chỗ, từ chối ' + sum('so_tu_choi') + ', ghi chú ' + sum('so_ghi_chu') + (ton ? ', còn ' + ton + ' vấn đề chữ' : ''),
  'token ' + tokVao + '/' + tokRa, co_doi ? 'đã ghi vào file (sheet AI_Sua / danh sách cuối văn bản)' : 'file giữ nguyên',
  cb.khung_trang_thai && !/^(co_san|da_tom)$/.test(cb.khung_trang_thai) ? 'khung mẫu: ' + cb.khung_trang_thai : ''
].concat(loiAI.map(function (l) { return 'lỗi: ' + l; })).concat(loiCT.map(function (l) { return 'lỗi ghi file ' + l; })).filter(Boolean).join(' | ');
const log = [];
const dongLog = function (x, tk, node, ghi) { log.push({ thoi_diem: luc, workflow: 'SW-KT_Kiem_Tra_AI', node: node + (tk.khoa === 'mien_phi' ? '_Free' : ''), dossier_id: cb.dossier_id, trang_thai: ghi.loi ? 'loi' : 'xong', token_vao: tk.vao || 0, token_ra: tk.ra || 0, ghi_chu: ['vòng ' + x.vong, cb.loai, 'khoa ' + tk.khoa + ', ' + cb.model, tk.free_loi ? 'khoa mien phi: ' + tk.free_loi : '', ghi.ghi, ghi.loi].filter(Boolean).join(' | ') }); };
ai1.forEach(function (x) { dongLog(x, x.tk || {}, 'Gemini_AI1', { ghi: (x.dat ? 'đạt' : (x.van_de_chu || []).length + ' vấn đề chữ') + ', ' + (x.ghi_chu || []).length + ' ghi chú', loi: x.loi }); });
ai2.forEach(function (x) { dongLog(x, x.tk2 || {}, 'Gemini_AI2', { ghi: (x.sua || []).length + ' đề xuất sửa', loi: x.loi2 }); });
log.push({ thoi_diem: luc, workflow: 'SW-KT_Kiem_Tra_AI', node: 'Ket_Thuc', dossier_id: cb.dossier_id, trang_thai: loiAI.length || loiCT.length ? 'loi' : 'xong', token_vao: tokVao, token_ra: tokRa, ghi_chu: tom_tat + ' | file ' + cb.file_id });
return [{ json: { moc, lan_ra: $runIndex, dossier_id: cb.dossier_id, file_id: cb.file_id, loai: cb.loai, dat: dat, so_vong: ai1.length, so_da_sua: sum('so_da_sua'), so_tu_choi: sum('so_tu_choi'), so_ghi_chu: sum('so_ghi_chu'), con_ton: ton, token_vao: tokVao, token_ra: tokRa, co_doi: co_doi, tom_tat: tom_tat, log: log }, binary: it.binary }];
