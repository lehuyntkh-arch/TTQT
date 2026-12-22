// AI1 (người rà, luồng xuất 3 bước): dựng lời nhắc từ khung tham chiếu bộ hồ sơ mẫu (SW-KM), Findings chuyên viên đã quyết và nội dung file (Doc_File).
// Vòng 2 kèm kết quả vòng trước (đã sửa, bị từ chối, ghi chú đã nêu) để AI1 kiểm lại và không nêu lại ghi chú cũ.
// Phụ lục: bỏ sheet nội bộ (Thong_Tin_Chung, "… (nội bộ)", AI_Sua). Ô/đoạn khóa (số, công thức) có dấu # để AI biết chỉ được đọc.
const cb = $('Chuan_Bi').first().json, d = $input.first().json, vong = $runIndex + 1;
const loai = cb.loai || (d.kieu === 'xlsx' ? 'PL' : 'BC'), TEN = { PL: 'phụ lục (Excel)', BC: 'báo cáo thẩm tra (Word)', QD: 'dự thảo quyết định phê duyệt quyết toán (Word)' };
const BO_SHEET = /^(Thong_Tin_Chung|AI_Sua)$|nội bộ|noi bo/i, TOI_DA_O = 300, TOI_DA_ND = 150000;
const ct = function (s, n) { s = String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n) + '…' : s; };
let nd = '';
if (d.kieu === 'xlsx') {
  const sh = {}, thu = [];
  (d.o || []).forEach(function (e) {
    const k = e.ma.lastIndexOf('!'), ten = e.ma.slice(0, k), ref = e.ma.slice(k + 1), r = +ref.replace(/^[A-Z]+/, '');
    if (BO_SHEET.test(ten)) return;
    if (!sh[ten]) { sh[ten] = {}; thu.push(ten); }
    (sh[ten][r] = sh[ten][r] || []).push(ref.replace(/\d+$/, '') + (e.khoa ? '#' : '') + '=' + ct(e.chu, TOI_DA_O));
  });
  nd = thu.map(function (t) { return '### Sheet "' + t + '"\n' + Object.keys(sh[t]).map(Number).sort(function (a, b) { return a - b; }).map(function (r) { return 'r' + r + ': ' + sh[t][r].join(' | '); }).join('\n'); }).join('\n\n');
} else {
  nd = (d.o || []).map(function (e) { return e.ma + (e.khoa ? '#' : '') + (e.bang ? ' [bảng]' : '') + ': ' + ct(e.chu, TOI_DA_O * 3); }).join('\n');
}
if (nd.length > TOI_DA_ND) nd = nd.slice(0, TOI_DA_ND) + '\n… (file dài, phần sau không gửi)';
// Findings đã quyết của hồ sơ: Chấp nhận phải phản ánh trong file, Bỏ qua không được đưa vào
const fd = $('Doc_Findings').all().map(function (i) { return i.json; }).filter(function (r) { return r && String(r.dossier_id || '').trim() === cb.dossier_id && /^(Chấp nhận|Bỏ qua)$/.test(String(r.status || '').trim()); });
const dsFd = fd.map(function (r) { return '- [' + r.status + '] ' + r.rule_id + ' (' + (r.severity || '') + '): ' + ct(r.message, 350) + (String(r.gia_tri_thay_the || '').trim() ? ' | số chuyên viên điền: ' + r.gia_tri_thay_the : '') + (String(r.reviewer_note || r.y_kien_cv || '').trim() ? ' | ý kiến chuyên viên: ' + ct(r.reviewer_note || r.y_kien_cv, 200) : ''); }).join('\n');
const khung = String((cb.khung_all || {})[loai] || '').trim();
// Vòng trước (các lần chạy Ap_Sua đã có)
const truoc = [];
for (let r = 0; r < $runIndex; r++) { try { const a = $('Ap_Sua').first(0, r).json; truoc.push(a); } catch (e) { break; } }
const dong = function (x, kq) { return '- ' + x.ma + ': «' + ct(x.cu, 150) + '» → «' + ct(x.moi, 150) + '» (' + kq + ')'; };
const phanTruoc = truoc.length ? ['', 'KẾT QUẢ CÁC VÒNG TRƯỚC (kiểm các chỗ đã sửa có đúng không; KHÔNG nêu lại các ghi chú đã có):',
  truoc.map(function (a) { return (a.da_sua || []).map(function (x) { return dong(x, 'đã sửa'); }).concat((a.tu_choi || []).map(function (x) { return dong(x, 'không sửa: ' + x.ly_do_tu_choi); })).concat((a.ghi_chu || []).map(function (g) { return '- ' + g.ma + ': ghi chú đã nêu: ' + ct(g.noi_dung, 200); })).join('\n'); }).join('\n')].join('\n') : '';
const prompt = [
  'Bạn là chuyên viên Phòng Quản lý Đầu tư công, Sở Tài chính, rà soát ' + TEN[loai] + ' thẩm tra quyết toán vốn đầu tư dự án hoàn thành (Nghị định 193/2026/NĐ-CP, Thông tư 73/2026/TT-BTC) do hệ thống lập tự động. Đây là lượt rà thứ ' + vong + '.',
  'Căn cứ: (1) ' + (khung ? 'khung tham chiếu tóm từ bộ hồ sơ mẫu đã được lãnh đạo duyệt' : 'chưa có khung tham chiếu cho nhóm dự án này') + '; (2) các phát hiện (Findings) chuyên viên đã quyết: dòng "Chấp nhận" phải được phản ánh đúng trong file, dòng "Bỏ qua" không được đưa vào file; (3) nội dung file: mỗi ô/đoạn có mã (' + (d.kieu === 'xlsx' ? 'phụ lục: r<số dòng>: <cột>=<nội dung>, mã ô = Tên sheet!<cột><dòng>, ví dụ "BC-Công nợ!B12"' : 'văn bản: mã đoạn P<số>') + '); dấu # sau mã là ô/đoạn số, công thức hoặc trường tự động, chỉ được đọc.',
  'Tìm chỗ chưa hợp lý: chính tả, thuật ngữ, cách ghi tiêu đề, tên cột, câu chữ do hệ thống viết; nội dung trái với Findings đã quyết; ' + (khung ? 'thiếu hoặc thừa so với bố cục mẫu; ' : '') + 'mâu thuẫn giữa các ô/đoạn.' + (khung ? '' : ' Chưa có khung thì KHÔNG nhận xét bố cục, tên cột, câu mẫu, số hiệu mẫu biểu là sai mẫu.'),
  'Nội dung lấy từ hồ sơ (trích yếu, tên văn bản, cơ quan ban hành, tên gói thầu, nhà thầu, chủ đầu tư, địa danh) là dữ liệu gốc: KHÔNG dùng hiểu biết ngoài hồ sơ để đổi (tên cơ quan có thể đã đổi theo sắp xếp bộ máy); nghi sai thì chỉ nêu loại "ghi_chu".',
  'Mỗi dòng phụ lục có nhiều cột: mã ô phải đúng ô chứa chữ sai, không lấy mã của ô bên cạnh.',
  'Phân loại mỗi vấn đề:',
  '- "chu": sửa được bằng cách thay một phần chữ trong ĐÚNG ô/đoạn đó mà KHÔNG làm đổi, thêm, bớt bất kỳ chữ số nào (số tiền, ngày tháng, số hiệu văn bản, số thứ tự) và không thêm dòng, đoạn; bắt buộc có "sai" = đoạn chữ sai chép NGUYÊN VĂN từ ô/đoạn đó (hệ thống kiểm, không có trong ô thì bỏ) và "de_xuat" = chữ thay cho đúng đoạn sai đó;',
  '- "so": liên quan chữ số hoặc ô/đoạn có dấu #: chỉ nêu để chuyên viên tự sửa;',
  '- "ghi_chu": vấn đề ngoài Findings, cần thêm/bớt dòng, cột, đoạn, hoặc cần xem hồ sơ gốc: chỉ ghi chú.',
  'Chỉ nêu khi chắc chắn; không đề xuất đổi khi cách ghi hiện tại đã đúng mẫu; không bịa số liệu, văn bản. Tối đa 40 vấn đề, quan trọng trước. Mã phải là mã có trong nội dung file.',
  'Trả về DUY NHẤT một đối tượng JSON, không có chữ nào khác: {"dat": true|false, "nhan_xet": "một câu đánh giá chung", "van_de": [{"ma": "mã ô/đoạn", "loai": "chu|so|ghi_chu", "sai": "đoạn chữ sai (loại chu)", "mo_ta": "vấn đề", "de_xuat": "nên ghi thế nào"}]}. dat = true khi không còn vấn đề loại "chu".',
  phanTruoc,
  '', '=== KHUNG THAM CHIẾU (' + TEN[loai] + ') ===', khung || '(chưa có: chỉ rà chính tả, câu chữ, mâu thuẫn trong file và Findings; không rà theo hiểu biết riêng về mẫu biểu)',
  '', '=== FINDINGS ĐÃ QUYẾT (' + fd.length + ' dòng) ===', dsFd || '(không có)',
  '', '=== NỘI DUNG FILE ===', nd
].join('\n');
return [{ json: { vong: vong, loai: loai, kieu: d.kieu, model: cb.model, prompt: prompt, so_ky_tu: prompt.length, co_khung: !!khung, so_findings: fd.length, loi_doc: d.loi || '' } }];
