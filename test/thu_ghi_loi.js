// Thử WF-E_Ghi_Loi (vòng học từ lỗi, rà soát kho Đợt 3) trên dữ liệu tự dựng, không gắn hồ sơ thật:
// dấu vân tay gộp cùng lỗi ở hồ sơ/file khác nhau, đếm lại khi quét (không cộng dồn), cộng thêm với Error Trigger/form,
// lỗi đã sửa tái phát thì mở lại, tóm tắt lỗi mở và chỉ số, cập nhật trạng thái có kiểm.
const fs = require('fs'), path = require('path');
const doc = function (f) { return fs.readFileSync(path.join(__dirname, '..', 'nodes', 'WF-E', f), 'utf8'); };
let loi = 0;
const kiem = function (dk, ten) { console.log((dk ? 'OK   ' : 'LỖI  ') + ten); if (!dk) loi++; };
const goi = function (a) { const x = (a || []).map(function (j) { return { json: j }; }); return { all: function () { return x; }, first: function () { return x[0] || { json: {} }; } }; };
const chay = function (f, m, vao) {
  return new Function('$', '$input','Date', doc(f))(function (n) { if (!(n in m)) throw new Error('chưa chạy ' + n); return goi(m[n]); }, goi(vao),class extends Date { static now() {return Date.parse('2026-12-24T00:00:00Z');} })
    .map(function (i) { return i.json; });
};

// Lịch quét: Run_Log, Review_Flags, Xuat_Tu_Dong, Findings
const runLog = [
  { thoi_diem: '2026-12-01T01:00:00Z', workflow: 'WF-X1', node: 'Doc_A (mien_phi)', dossier_id: 'TEST-A', trang_thai: 'loi', ghi_chu: 'TEST-A | Hop dong 12.pdf | Bad request 400 tại trang 3' },
  { thoi_diem: '2026-12-02T01:00:00Z', workflow: 'WF-X1', node: 'Doc_A', dossier_id: 'TEST-B', trang_thai: 'co_loi', ghi_chu: 'TEST-B | Phu luc 7.pdf | Bad request 400 tại trang 15' },
  { thoi_diem: '2026-12-02T02:00:00Z', workflow: 'WF-X1', node: 'Doc_A', dossier_id: 'TEST-B', trang_thai: 'xong', ghi_chu: 'ok' },
  { thoi_diem: '2026-12-02T03:00:00Z', workflow: 'WF-X2', node: 'Gemini_B', dossier_id: 'TEST-B', trang_thai: 'xong', ghi_chu: 'vòng 1 | khoa tra_phi, models/x' }
];
const rf = [{ dossier_id: 'TEST-A', loai_co: 'SUM_MISMATCH', muc_do: 'Cao', mo_ta: 'Tổng 1.000 khác 1.200' }, { dossier_id: 'TEST-B', loai_co: 'SUM_MISMATCH', muc_do: 'Cao', mo_ta: 'Tổng 5.000 khác 5.100' }, { dossier_id: 'TEST-A', loai_co: 'GHI_CHU', mo_ta: 'ghi chú' }];
const xtd = [{ dossier_id: 'TEST-A', trang_thai: 'loi', ghi_chu: 'WF-C lỗi: còn dòng Findings Mới', luc_xong: '2026-12-03T00:00:00Z' }, { dossier_id: 'TEST-B', trang_thai: 'xong' }];
const fd = [{ dossier_id: 'TEST-A', rule_id: 'R05', status: 'Bỏ qua', severity: 'Cao', message: 'Thanh toán thừa 2.000.000 đồng', y_kien_cv: 'đúng hợp đồng' }, { dossier_id: 'TEST-A', rule_id: 'R06', status: 'Chấp nhận', message: 'x' }];
const m = { Doc_Run_Log: runLog, Doc_Review_Flags: rf, Doc_Xuat_Tu_Dong: xtd, Doc_Findings: fd };
const ev = chay('Quet_Loi_Mem.js', m);
kiem(chay('Quet_Loi_Mem.js',{Doc_Run_Log:[{...runLog[0],thoi_diem:'2020-01-01 00:00:00'}]}).length===0,'Không quét lại nhật ký quá 90 ngày');
kiem(ev.length === 7, 'Quét lỗi mềm: 2 Run_Log lỗi, 1 tự chuyển khóa, 2 Review_Flags (bỏ GHI_CHU), 1 Xuat_Tu_Dong lỗi, 1 Findings Bỏ qua (có ' + ev.length + ')');
kiem(ev.every(function (e) { return e.che_do === 'dem_lai'; }), 'Quét: mọi sự kiện ở chế độ đếm lại');

const g1 = chay('Gom_Loi.js', { Loi_Moi: ev }, []);
const theo = function (a, ng) { return a.filter(function (r) { return r.nguon === ng; }); };
kiem(theo(g1, 'run_log').length === 1 && theo(g1, 'run_log')[0].so_lan === 2, 'Cùng lỗi ở hai hồ sơ, hai file, số trang khác nhau gộp một dòng, so_lan 2');
kiem(theo(g1, 'run_log')[0].node === 'Doc_A', 'Tên node bỏ phần ghi chú trong ngoặc');
kiem(theo(g1, 'review_flag').length === 1 && theo(g1, 'review_flag')[0].so_lan === 2, 'Hai cờ SUM_MISMATCH khác số tiền gộp một dòng');
kiem(theo(g1, 'tu_xu_ly').length === 1 && theo(g1, 'tu_xu_ly')[0].trang_thai === 'tu_xu_ly', 'Chuyển khóa trả phí ghi trạng thái tu_xu_ly (chỉ để đếm)');
kiem(g1.filter(function (r) { return r.trang_thai === 'moi'; }).length === 4, 'Bốn dòng lỗi mới cần xem');
kiem(g1.every(function (r) { return r.dossier_id && r.khoa && r.mau.indexOf('test-') < 0 && !/\d/.test(r.mau); }), 'Mẫu thông điệp không còn mã hồ sơ, con số; mọi dòng có dossier_id');

// Quét lần hai cùng dữ liệu: không cộng dồn, không ghi gì
const cu = g1.map(function (r, i) { return Object.assign({ row_number: i + 2 }, r); });
kiem(chay('Gom_Loi.js', { Loi_Moi: ev }, cu).length === 0, 'Quét lại cùng dữ liệu: không có dòng thay đổi');
// Thêm một dòng Run_Log cùng lỗi
const ev2 = chay('Quet_Loi_Mem.js', Object.assign({}, m, { Doc_Run_Log: runLog.concat([{ thoi_diem: '2026-12-05T00:00:00Z', workflow: 'WF-X1', node: 'Doc_A', dossier_id: 'TEST-C', trang_thai: 'loi', ghi_chu: 'TEST-C | Bien ban 3.pdf | Bad request 400 tại trang 1' }]) }));
const g2 = chay('Gom_Loi.js', { Loi_Moi: ev2 }, cu);
kiem(g2.length === 1 && g2[0].so_lan === 3 && g2[0].dossier_id === 'TEST-C' && !('row_number' in g2[0]), 'Lỗi xuất hiện thêm: chỉ ghi dòng đó, so_lan 3, hồ sơ gần nhất');

// Error Trigger, form: cộng thêm
const ht = chay('Tu_Loi_HT.js', {}, [{ execution: { id: '9', url: 'https://n8n/x/9', lastNodeExecuted: 'Ghi_Sheet', error: { message: 'Quota exceeded 429 (row 1234)' } }, workflow: { name: 'WF-X3' } }]);
const g3 = chay('Gom_Loi.js', { Loi_Moi: ht }, []);
kiem(g3.length === 1 && g3[0].nguon === 'he_thong' && g3[0].node === 'Ghi_Sheet' && g3[0].so_lan === 1 && g3[0].dossier_id === 'CHUNG', 'Error Trigger: một dòng he_thong, node lỗi, dossier_id CHUNG');
const g4 = chay('Gom_Loi.js', { Loi_Moi: ht }, g3);
kiem(g4.length === 1 && g4[0].so_lan === 2, 'Error Trigger lặp lại: so_lan cộng thêm');
const fm = chay('Tu_Form.js', {}, [{ dossier_id: 'TEST-A', buoc: 'WF-C2 Báo cáo', loai: 'sai số', muc_do: 'Cao', mo_ta: 'Bảng 2 sai tổng 1.234 đồng', link_file: '' }]);
const g5 = chay('Gom_Loi.js', { Loi_Moi: fm }, []);
kiem(g5.length === 1 && g5[0].nguon === 'chuyen_vien' && g5[0].trang_thai === 'moi' && g5[0].dossier_id === 'TEST-A', 'Form Báo lỗi: một dòng chuyen_vien');
kiem(chay('Gom_Loi.js', { Loi_Moi: [] }, []).length === 0, 'Không có sự kiện: không ghi');
const kc = chay('Gom_Loi.js', { Loi_Moi: [{ nguon: 'he_thong', che_do: 'cong', workflow: 'W', node: 'N', thong_diep: 'key AIzaSyA1234567890abcdefghijklmnop lộ, gửi a.b@x.vn' }] }, []);
kiem(kc[0].thong_diep.indexOf('AIza') < 0 && kc[0].thong_diep.indexOf('@') < 0, 'Thông điệp che khóa API, email');

// Đã sửa rồi tái phát → mở lại
const daSua = g4.map(function (r) { return Object.assign({}, r, { trang_thai: 'da_sua', so_lan_luc_sua: 2, commit_sua: 'abc1234' }); });
const g6 = chay('Gom_Loi.js', { Loi_Moi: ht }, daSua);
kiem(g6[0].trang_thai === 'moi' && /tái phát/.test(g6[0].ghi_chu) && /abc1234/.test(g6[0].ghi_chu), 'Lỗi đã sửa xuất hiện lại: mở lại, ghi tái phát kèm commit');

// Tóm tắt (Lay_Loi_Mo)
const bang = g1.concat(g5, [{ khoa: '_x', trang_thai: 'moi' }]);
const tt = chay('Tom_Tat_Loi.js', {}, bang)[0];
kiem(tt.tom_tat.so_loi_mo === 5 && tt.loi_mo.length === 5, 'Tóm tắt: 5 lỗi mở (bỏ dòng khoa bắt đầu bằng _, bỏ tu_xu_ly)');
kiem(tt.loi_mo[0].so_lan >= tt.loi_mo[tt.loi_mo.length - 1].so_lan && /%$/.test(tt.tom_tat.ty_le_tu_xu_ly), 'Tóm tắt: xếp theo số lần, có tỷ lệ tự xử lý');

// Cập nhật trạng thái
const k0 = g1.filter(function (r) { return r.nguon === 'run_log'; })[0].khoa;
const fCN = function (d) { return { Form_Cap_Nhat_Loi: [{ du_lieu: JSON.stringify(d) }] }; };
const cn = chay('Cap_Nhat_Loi.js', fCN([{ khoa: k0, trang_thai: 'da_sua', commit_sua: 'def5678', ma_viec: 'xu_ly_loi_20261220', ghi_chu: 'sửa node Doc_A' }]), cu);
kiem(cn.length === 1 && cn[0].trang_thai === 'da_sua' && cn[0].so_lan_luc_sua === 2 && cn[0].ngay_sua && !('row_number' in cn[0]), 'Cập nhật da_sua: ghi ngày sửa, so_lan_luc_sua');
let nem = '';
try { chay('Cap_Nhat_Loi.js', fCN([{ khoa: 'khong-co', trang_thai: 'xong' }, { khoa: k0, trang_thai: 'da_sua' }]), cu); } catch (e) { nem = e.message; }
kiem(/không có khoa/.test(nem) && /không thuộc/.test(nem) && /commit_sua/.test(nem), 'Cập nhật sai (khoa lạ, trạng thái lạ, da_sua thiếu commit): dừng, không ghi');

console.log('Thử WF-E ghi lỗi: ' + (loi ? loi + ' lỗi' : 'không lỗi'));
process.exit(loi ? 1 : 0);
