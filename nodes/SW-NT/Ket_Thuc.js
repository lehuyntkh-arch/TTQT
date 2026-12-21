// Tổng kết SW-NT: ghi Exact_Store (TB- kết quả tìm trang để lần chạy sau không tìm lại; NT- bảng của biên bản nghiệm thu khối lượng hoàn thành cuối từng hợp đồng;
// KC- bảng khối lượng hợp đồng/phụ lục đọc lại theo cửa sổ thay bản bị cắt), Review_Flags, Run_Log. WF-0 Dung_Khoi_Luong dựng Nghiem_Thu chỉ từ NT-.
const S = $input.first().json || {};
const did = S.did;
const out = [];
const COT = ['stt', 'ma_hieu', 'ten', 'don_vi', 'kl', 'don_gia', 'thanh_tien', 'kl_truoc', 'kl_ky_nay', 'kl_luy_ke', 'tt_luy_ke', 'thay_doi', 'loai', 'nhom'];
const id6 = function (id) { return String(id || '').slice(-6); };
const ghi = function (ref, kieu, payload, src) {
  const s = JSON.stringify(payload), K = 45000, n = Math.ceil(s.length / K);
  let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 1000000007;
  for (let m = 0; m < n; m++) out.push({ json: { _dich: 'exact', dossier_id: did, ref_id: ref, store_type: kieu, chunk_no: m + 1, chunk_total: n, checksum: String(h), payload_json: s.slice(m * K, (m + 1) * K), source_file: src } });
};
// Cờ đã có ở Review_Flags (cùng file, loại cờ, mức độ; WF-0 truyền vào co_cu): không ghi lại mỗi lần chạy (người dùng chốt 21/12/2026)
let coCu = []; try { coCu = JSON.parse(String($('Nhan_Yeu_Cau').first().json.co_cu || '[]')); } catch (e) { coCu = []; }
const daCoCo = {}; (Array.isArray(coCu) ? coCu : []).forEach(function (k) { daCoCo[String(k)] = true; });
let soCoCu = 0;
const co = function (ref, loai, muc, mo, ten) { if (daCoCo[ref + '|' + loai + '|' + muc]) { soCoCu++; return; } out.push({ json: { _dich: 'flag', dossier_id: did, package_id: 'CHUNG', ref_id: ref, loai_co: loai, mo_ta: String(mo).slice(0, 45000), nguoi_xu_ly: '', trang_thai: 'mo', muc_do: muc, ten_file: ten || '', duong_dan: '', dung_luong_mb: '', loai_tai_lieu: 'bien ban nghiem thu khoi luong hoan thanh' } }); };
const LAU_DAI = /khong phai PDF anh scan/;
// 1. Kết quả tìm trang của từng file
Object.keys(S.tim || {}).forEach(function (fid) {
  const f = S.tim[fid];
  if (f.cache) return;
  const tamThoi = (f.loi || []).filter(function (x) { return !LAU_DAI.test(x); });
  if (tamThoi.length) { co('TB-' + id6(fid), 'NT_TIM_LOI', 'Trung bình', 'Chưa phân loại hết các trang của file khi tìm biên bản nghiệm thu khối lượng hoàn thành: ' + tamThoi.join('; ') + '. Chạy lại WF-0 cùng mã hồ sơ để tìm lại.', f.ten); return; }
  if ((f.loi || []).length) co('TB-' + id6(fid), 'NT_TIM_LOI', 'Trung bình', 'File không đọc được để tìm biên bản nghiệm thu khối lượng hoàn thành: ' + f.loi.join('; ') + '. Nếu file có biên bản, tách các trang biên bản thành file PDF riêng đưa vào Ho_So rồi chạy lại WF-0.', f.ten);
  ghi('TB-' + id6(fid), 'tim_bbnt', { tim_bbnt: { file_id: fid, ten: f.ten, duong_dan: f.duong_dan, size: f.size, nguyen: !!f.nguyen, trang: f.trang, loi: f.loi } }, f.ten);
});
// 2. Biên bản cuối đã bóc
const daGhi = [];
(S.bb || []).filter(function (b) { return (S.chon || []).indexOf(b.key) >= 0 && S.kq[b.key]; }).forEach(function (b) {
  const k = S.kq[b.key], m = k.meta || {};
  const ref = 'NT-' + id6(b.file_id) + '-p' + b.tu_trang;
  if (!k.rows.length) { co(ref, 'NT_BOC_LOI', 'Cao', 'Đã tìm thấy biên bản nghiệm thu khối lượng hoàn thành (file ' + b.ten + ', trang ' + b.tu_trang + '-' + (b.tu_trang + b.so_trang - 1) + ') nhưng chưa bóc được dòng nào của bảng' + (k.loi.length ? ': ' + k.loi.join('; ') : '') + '. Chạy lại WF-0 cùng mã hồ sơ.', b.ten); return; }
  const tong = m.tong_luy_ke_vnd !== undefined && m.tong_luy_ke_vnd !== null ? Number(String(m.tong_luy_ke_vnd).replace(/[^0-9-]/g, '')) || null : null;
  const kl = { loai: 'nghiem_thu', nguon: 'bbnt_klht', loai_goi: null, so_hop_dong: b.hd || m.so_hop_dong || null, so_bien_ban: b.so, thanh_vien: b.tv || null, quyet_toan: !!b.qt, dot: b.dot || m.dot || null, ngay: b.ngay || m.ngay || null, goi_thau: b.goi || m.goi_thau || null,
    trang_bang: b.tu_trang + '-' + (b.tu_trang + b.so_trang - 1), tong_bang_vnd: tong, cat: !!k.cat || k.loi.length > 0, cot: COT, rows: k.rows };
  ghi(ref, 'bbnt_klht', { bbnt: { key: b.key, file_id: b.file_id, tu_trang: b.tu_trang, so_trang: b.so_trang }, kl_ds: [kl] }, b.ten);
  daGhi.push(ref + ' (' + b.ten + ' trang ' + kl.trang_bang + ', ' + k.rows.length + ' dong' + (kl.ngay ? ', ngay ' + kl.ngay : '') + ')');
  // Biên bản được chọn không kèm trang bảng, hoặc bóc ra ít dòng hơn số trang bảng: báo để chuyên viên kiểm (người dùng chốt 13/12/2026)
  if (!b.so_bang) co(ref, 'NT_KHONG_BANG', 'Trung bình', 'Biên bản nghiệm thu khối lượng hoàn thành được chọn (file ' + b.ten + ', trang ' + kl.trang_bang + ') không thấy trang bảng khối lượng kèm theo và không có biên bản nào khác của cùng hợp đồng' + (b.tv ? ', cùng thành viên' : '') + ' kèm bảng; Nghiem_Thu chỉ có ' + k.rows.length + ' dòng từ biên bản này. Kiểm tra hồ sơ: nếu bảng khối lượng nằm ở file khác, đưa file đó vào Ho_So rồi chạy lại WF-0.', b.ten);
  else if (k.rows.length < b.so_bang) co(ref, 'NT_IT_DONG', 'Trung bình', 'Biên bản nghiệm thu khối lượng hoàn thành (file ' + b.ten + ', trang ' + kl.trang_bang + ') có ' + b.so_bang + ' trang bảng khối lượng nhưng chỉ bóc được ' + k.rows.length + ' dòng. Đối chiếu Nghiem_Thu với bản scan, hoặc xóa dòng Exact_Store ' + ref + ' (WF-X chi_ref_id) rồi chạy lại WF-0.', b.ten);
  if (k.loi.length || k.cat) co(ref, 'NT_BOC_LOI', 'Trung bình', 'Bảng biên bản nghiệm thu khối lượng hoàn thành (file ' + b.ten + ', trang ' + kl.trang_bang + ') bóc chưa trọn: ' + k.loi.join('; ') + '. Đối chiếu Nghiem_Thu với bản scan, hoặc xóa dòng Exact_Store ' + ref + ' (WF-X chi_ref_id) rồi chạy lại WF-0.', b.ten);
  if (tong !== null) {
    let s = 0; k.rows.forEach(function (r) { if (r[12] === 'xl' || r[12] === 'tb' || r[12] === 'khac') s += r[10] || 0; });
    if (s && s !== tong) co(ref, 'SUM_MISMATCH', 'Trung bình', 'Biên bản nghiệm thu khối lượng hoàn thành (' + b.ten + ' trang ' + kl.trang_bang + '): cộng thành tiền lũy kế các dòng ' + s + ' khác tổng bảng ghi ' + tong + ', lệch ' + (s - tong) + '. Kiểm tra dòng đọc thiếu/sai trong Nghiem_Thu.', b.ten);
  }
  (k.chua_ro || []).slice(0, 10).forEach(function (x) { co(ref, 'MISSING_FIELD', 'Thấp', 'Bảng biên bản nghiệm thu khối lượng hoàn thành chưa đọc rõ: ' + x, b.ten); });
});
if (!(S.bb || []).length) co('NT-KHONG', 'NT_KHONG_THAY', 'Cao', 'Không tìm thấy biên bản nghiệm thu khối lượng hoàn thành trong ' + (S.ung_vien || 0) + ' file hồ sơ quyết toán/thanh toán/nghiệm thu khối lượng. Tab Nghiem_Thu sẽ trống, WF-B báo finding R13 mức Cao. Kiểm tra hồ sơ giấy; nếu có biên bản, scan thành file PDF riêng đưa vào Ho_So rồi chạy lại WF-0.', '');
// 3. Bảng hợp đồng/phụ lục đọc lại theo cửa sổ trang
const hdGhi = [];
Object.keys(S.hd || {}).forEach(function (ref) {
  const h = S.hd[ref];
  if (!h.rows.length) { co('KC-' + id6(h.file_id), 'KL_CAT', 'Trung bình', 'Bảng khối lượng ' + (h.kl.loai === 'phu_luc_hop_dong' ? 'phụ lục' : 'hợp đồng') + ' bị cắt (' + ref + ') và đọc lại theo cửa sổ trang chưa được' + (h.loi.length ? ': ' + h.loi.join('; ') : '') + '.', h.ten); return; }
  const kl = Object.assign({}, h.kl, { nguon: 'cua_so', rows: h.rows, cat: !!h.cat || h.loi.length > 0, tong_bang_vnd: h.tong_bang_vnd !== undefined ? h.tong_bang_vnd : h.kl.tong_bang_vnd, cot: COT });
  ghi('KC-' + id6(h.file_id), 'kl_cua_so', { thay_ref: ref, kl: kl }, h.ten);
  hdGhi.push(ref + ' -> KC-' + id6(h.file_id) + ' (' + h.rows.length + ' dong' + (kl.cat ? ', con loi: ' + h.loi.join('; ').slice(0, 200) : '') + ')');
});
const t = S.tok || {};
out.push({ json: { _dich: 'log', thoi_diem: new Date().toISOString(), workflow: 'SW-NT_Bien_Ban_KLHT', node: 'Ket_Thuc', dossier_id: did, trang_thai: soCoCu || out.some(function (i) { return i.json._dich === 'flag'; }) ? 'co_loi' : 'xong',
  token_vao: (t.free_vao || 0) + (t.tp_vao || 0), token_ra: (t.free_ra || 0) + (t.tp_ra || 0),
  ghi_chu: (S.log.join('. ') + '. Goi Gemini ' + (S.goi || 0) + ' lan; khoa mien phi ' + (t.free_vao || 0) + '/' + (t.free_ra || 0) + ' token, tra phi ' + (t.tp_vao || 0) + '/' + (t.tp_ra || 0) + ' token' + (Object.keys(S.het || {}).length ? '; het han muc: ' + Object.keys(S.het).join(', ') : '')
    + '. Bien ban da boc: ' + (daGhi.join('; ') || 'khong') + '. Bang HD/PL doc lai: ' + (hdGhi.join('; ') || 'khong') + '.' + (soCoCu ? ' ' + soCoCu + ' co Review_Flags da ghi o lan chay truoc, khong ghi lai.' : '')).slice(0, 45000) } });
return out;