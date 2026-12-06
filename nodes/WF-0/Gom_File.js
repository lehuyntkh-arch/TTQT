// Lọc file: định dạng, file tạm/nháp, trùng nội dung (md5) hoặc trùng tên + dung lượng.
// File <= 40 MB đi SW-File bóc tách đầy đủ; file > 40 MB và file có tên thuộc nhóm bỏ qua đi nhánh Tach_File_Lon (xem trang đầu).
const did = $('Gop_Config').first().json.dossier_id;
const st = $input.first().json;
const NGUONG = 40 * 1024 * 1024;
const BO_QUA_TEN = /bản vẽ|ban ve|biện pháp thi công|bien phap thi cong|bptc|thuyết minh (biện pháp|kỹ thuật|thiết kế)|thuyet minh (bien phap|ky thuat|thiet ke)|nhật ký|nhat ky|vật liệu|vat lieu|vldv|năng lực|nang luc|chứng chỉ|chung chi|cchn|atlđ|atld|an toàn lao động|nt cvxd|nghiệm thu công việc|nghiem thu cong viec|hoàn công|hoan cong/;
// Nhóm nhận ra chắc chắn từ tên file: không gọi Gemini (kể cả xem trang đầu), chỉ liệt kê vào Thong_Tin_Du_An.ho_so_liet_ke_json
// (người dùng chốt 05/12/2026: chứng từ thanh toán là nhóm 9 hồ sơ đầu vào, chỉ liệt kê, không đọc)
const BO_HAN = [
  ['chung_tu_thanh_toan', /hóa đơn|hoa don|giấy rút vốn|giay rut von|đề nghị thanh toán|de nghi thanh toan|đề nghị tạm ứng|de nghi tam ung|ủy nhiệm chi|uy nhiem chi|unc\b|bảo lãnh|bao lanh/],
  ['chung_tu_thanh_toan', /bảng xác định giá trị khối lượng|bang xac dinh gia tri khoi luong|xác nhận khối lượng|xac nhan khoi luong/],
  ['dau_thau', /thẩm định năng lực|tham dinh nang luc|thư mời|thu moi|mời (tham gia )?nộp hồ sơ|moi (tham gia )?nop ho so|hồ sơ dự thầu|ho so du thau|hồ sơ đề xuất|ho so de xuat|đánh giá hồ sơ|danh gia ho so|đánh giá hsdt|đánh giá hsdx|biên bản mở thầu|bien ban mo thau|biên bản họp|bien ban hop|đăng tải|dang tai|kiểm tra sự phù hợp năng lực/],
];
// Chứng từ thanh toán viết tắt (GĐNTT, GRV, CKC…), cam kết chi, phiếu kiểm tra hồ sơ, tạm ứng/hoàn ứng: chỉ liệt kê kể cả khi tên có chữ quyết toán (người dùng chốt 06/12/2026)
// Thêm DNTT/DNTN/ĐN TT, giấy ĐN, hóa đơn (kể cả viết sai hoa doan), thông báo thu phí (người dùng đồng ý 06/12/2026)
const CHUNG_TU = /(^|[^a-z0-9à-ỹđ])(g\s*đ\s*n|gdn|grv|ckc|đntt|dntt|dntn|đn\s*tt)|giấy đề nghị|giay de nghi|giấy đn|giay dn|hóa đơn|hoá đơn|hoa don|hoa doan|thông báo thu phí|thong bao thu phi|phie kiem tra|đề nghị thu hồi|de nghi thu hoi|tạm ứng|tam ung|hoàn ứng|hoan ung|cam kết chi|cam ket chi|phiếu kiểm tra|phieu kiem tra/;
// PL 03a/03c (bảng xác định giá trị khối lượng hoàn thành đề nghị thanh toán từng đợt): chỉ đọc bản quyết toán (tên file hoặc thư mục có chữ quyết toán)
const PL03 = /(^|[^a-z0-9])(pl|phụ lục|phu luc)?\s*0?3\s*[abc]([^a-z0-9]|$)/;
const boHan = function (ten, duong) {
  const t = String(ten || '').normalize('NFC').toLowerCase();
  if (CHUNG_TU.test(t)) return 'chung_tu_thanh_toan';
  if (PL03.test(t) && !/quyết toán|quyet toan/.test(String(duong || '').normalize('NFC').toLowerCase())) return 'chung_tu_thanh_toan';
  if (/quyết toán|quyet toan|thanh lý|thanh ly/.test(t)) return null;
  for (let i = 0; i < BO_HAN.length; i++) { if (BO_HAN[i][1].test(t)) return BO_HAN[i][0]; }
  return null;
};
// (người dùng chốt 28/11/2026 sau khi đo Run_Log: các nhóm này chiếm khoảng 30–40% lượt gọi Gemini)
// Biên bản thương thảo hợp đồng, thỏa thuận liên danh KHÔNG bỏ: là thành phần hồ sơ gói thầu phải liệt kê ở Phụ lục 01 (người dùng 28/11/2026)
const nhan = [], lon = [], bo = [], lietKe = [], daTen = {}, daMd5 = {}, daLam = [], conLai = [];
// Mỗi lần chạy chỉ xử lý tối đa LO file mới (bóc tách hoặc xem trang đầu) để máy chủ n8n 1 GB RAM không quá tải và Gemini hết hạn mức ngày chỉ hỏng một đợt; chạy lại WF-0 cùng mã hồ sơ để làm đợt tiếp (người dùng chốt 26/11/2026: 50 file; nâng 100 sau khi lên Tier 1)
const LO = 100;
// Chạy lại cùng mã hồ sơ: bỏ qua file đã bóc tách (có trong Exact_Store) hoặc đã phân loại trang đầu (Review_Flags FILE_LON)
const daBoc = {}, daCo = {};
try { $('Doc_Da_Boc').all().forEach(function (i) { const r = i.json || {}; if (String(r.dossier_id || '') === did && r.source_file) daBoc[String(r.source_file)] = true; }); } catch (e) { }
try { $('Doc_Da_Co').all().forEach(function (i) { const r = i.json || {}; if (String(r.dossier_id || '') === did && r.loai_co === 'FILE_LON' && r.ten_file) daCo[String(r.ten_file)] = true; }); } catch (e) { }
const ds = (st.files || []).slice().sort(function (a, b) { return ((a.thu_muc || '') + '/' + a.name).localeCompare((b.thu_muc || '') + '/' + b.name); });
ds.forEach(function (f) {
  const ten = String(f.name || '');
  const t = ten.toLowerCase();
  const duong = (f.thu_muc ? f.thu_muc + '/' : '') + ten;
  const duoi = (t.match(/\.([a-z0-9]+)$/) || [])[1] || '';
  let ly = '';
  if (f.mimeType === 'application/vnd.google-apps.shortcut') { ly = 'loi tat (shortcut): dua file goc vao Ho_So'; }
  else if (/^application\/vnd\.google-apps\./.test(String(f.mimeType || ''))) { ly = 'file Google Docs/Sheets: tai ve dang .docx/.xlsx roi dua vao Ho_So'; }
  else if (duoi === 'doc') { ly = 'dinh dang cu .doc: mo bang Word, luu lai thanh .docx roi chay lai'; }
  else if (['pdf', 'docx', 'xlsx', 'xls'].indexOf(duoi) < 0) { ly = 'khong ho tro dinh dang (' + (duoi || f.mimeType) + ')'; }
  else if (t.indexOf('~$') === 0) { ly = 'file tam'; }
  else if (/nh[aá]p|copy|bản sao|ban sao/.test(t)) { ly = 'ban nhap / ban sao'; }
  else if (f.md5 && daMd5[f.md5]) { ly = 'trung noi dung voi ' + daMd5[f.md5]; }
  else if (daTen[t + '|' + f.size]) { ly = 'trung ten va dung luong voi file da nhan'; }
  if (ly) { bo.push(duong + ': ' + ly); return; }
  const nhomBo = boHan(ten, duong);
  if (nhomBo) { lietKe.push({ nhom: nhomBo, duong: duong, file_id: f.id }); return; }
  if (f.md5) { daMd5[f.md5] = duong; }
  daTen[t + '|' + f.size] = true;
  const o = { dossier_id: did, package_id: f.goi || 'CHUNG', file_id: f.id, ten_file: ten, duong_dan: duong, dung_luong: f.size };
  o.lon = f.size > NGUONG;
  if (daBoc[ten] || daCo[ten]) { daLam.push(duong); return; }
  // File > 40 MB, hoặc PDF có tên thuộc nhóm không cần cho quyết toán: xem trang đầu trước, chỉ bóc tách nếu trang đầu cho thấy cần đọc
  const tenNFC = duong.normalize('NFC').toLowerCase();
  // Hợp đồng, phụ lục hợp đồng: luôn bóc tách đầy đủ, kể cả file > 40 MB (người dùng chốt 25/11/2026)
  const laHD = /hợp đồng|hop dong|phụ lục|phu luc|plhđ|plhd/.test(ten.normalize('NFC').toLowerCase()) && !BO_QUA_TEN.test(tenNFC);
  if (nhan.length + lon.length >= LO) { conLai.push(duong); return; }
  if (!laHD && (o.lon || (duoi === 'pdf' && BO_QUA_TEN.test(tenNFC)))) { lon.push(o); } else { nhan.push({ json: o }); }
});
// Không còn file mới (mọi file đã bóc ở lần chạy trước): vẫn chạy phần tổng hợp với dữ liệu đã có, để áp dụng code tổng hợp mới
if (nhan.length === 0 && (daLam.length || lon.length)) { nhan.push({ json: { dossier_id: did, _khong_co_file_moi: true } }); }
if (nhan.length === 0) { throw new Error('Khong co file pdf/docx/xlsx/xls <= 40 MB nao trong Ho_So. File lon: ' + lon.length + '. Bo qua: ' + bo.join('; ')); }
if (lietKe.length) { bo.push('CHI LIET KE, KHONG DOC: ' + lietKe.filter(function (f) { return f.nhom === 'chung_tu_thanh_toan'; }).length + ' file chung tu thanh toan, ' + lietKe.filter(function (f) { return f.nhom === 'dau_thau'; }).length + ' file dau thau noi bo (danh sach o Thong_Tin_Du_An.ho_so_liet_ke_json)'); }
nhan[0].json._bo_qua = bo;
nhan[0].json._liet_ke = lietKe;
nhan[0].json._file_lon = lon;
nhan[0].json._canh_quet = (st.canh || []).concat(conLai.length ? ['CON ' + conLai.length + ' FILE CHUA XU LY (moi lan chay toi da ' + LO + ' file) - chay lai WF-0 cung ma ho so de lam dot tiep'] : []);
nhan[0].json._con_lai = conLai.length;
nhan[0].json._tong_file = ds.length;
nhan[0].json._so_cap = st.depth;
nhan[0].json._da_lam = daLam;
return nhan;
