// Chọn khóa và mô hình Gemini cho việc hiện tại (người dùng chốt 07/12/2026): khóa miễn phí mô hình rẻ (MODEL_RE) trước, hết hạn mức ngày thì khóa miễn phí mô hình mạnh (MODEL_MANH),
// hết nốt thì khóa trả phí. Hạn mức theo phút: đợi rồi gọi lại cùng bậc (Danh_Gia quyết định). Dựng lời nhắc theo loại việc.
const it = $input.first();
const S = JSON.parse(JSON.stringify(it.json || {}));
const job = S._job, cfg = S.cfg || {};
const BAC = [{ id: 'free_re', khoa: 'free', model: cfg.MODEL_RE }, { id: 'free_manh', khoa: 'free', model: cfg.MODEL_MANH }, { id: 'tp', khoa: 'paid', model: job.loai === 'tim' ? cfg.MODEL_RE : cfg.MODEL_MANH }];
const bac = BAC.filter(function (b) { return !S.het[b.id] && !job.bac.bo[b.id]; })[0];
if (!bac) { S._khoa = 'bo'; S._kq = { trang_thai: 'bo', loi: 'het moi bac khoa/mo hinh: ' + (job.bac.ly_do || '') }; return [{ json: S }]; }
S._bac = bac.id; S._khoa = bac.khoa; S._model = bac.model;
const n = S._so_trang_pdf || (job.trang ? job.trang.length : 0);
const ROWS = 'Mỗi phần tử rows là MỘT MẢNG 14 phần tử: [stt, ma_hieu, ten, don_vi, kl, don_gia, thanh_tien, kl_truoc, kl_ky_nay, kl_luy_ke, tt_luy_ke, thay_doi, loai, nhom]. '
  + 'stt như bảng ghi (chuỗi); ma_hieu: mã hiệu đơn giá hoặc mã/model thiết bị; ten: nội dung công việc/tên thiết bị chép NGUYÊN VĂN đủ quy cách; don_vi như bảng ghi; '
  + 'loai: "nhom" (dòng tiêu đề nhóm, hạng mục, phần), "xl" (công tác xây dựng, lắp đặt, vận chuyển, thí nghiệm, chạy thử), "tb" (mua sắm, cung cấp thiết bị), "khac" (khoản theo tỷ lệ hoặc khoản chung: hạng mục chung, chi phí chung, lán trại, thuế GTGT, dự phòng, giảm giá), "tong" (dòng cộng, tổng cộng, làm tròn); '
  + 'nhom: tên dòng tiêu đề nhóm/hạng mục gần nhất phía trên (dòng nhóm thì nhóm cha hoặc null). '
  + 'QUY ƯỚC SỐ: tiền là số nguyên đồng không dấu phân cách (bảng ghi nghìn/triệu đồng thì quy đổi ra đồng); khối lượng là số JSON dấu chấm thập phân ("1.234,56" → 1234.56; "12,5" → 12.5); ô trống, gạch ngang → null; số âm ghi dấu trừ. '
  + 'Chép TOÀN BỘ các dòng của bảng trên các trang này, đúng thứ tự, kể cả dòng nhóm và dòng cộng; không tóm tắt, không gộp, không tự cộng, không bịa dòng. Trang ngang bị xoay thì xoay để đọc.';
const tiep = function (rows) {
  const r = (rows || []).filter(function (x) { return x && x[2]; });
  if (!r.length) return '';
  const cuoi = r[r.length - 1];
  const nh = r.slice().reverse().filter(function (x) { return x[12] === 'nhom'; })[0];
  return ' Phần trước đã chép đến dòng: stt "' + (cuoi[0] || '') + '", "' + String(cuoi[2]).slice(0, 120) + '"' + (cuoi[13] || nh ? ', thuộc nhóm "' + String(cuoi[13] || nh[2]).slice(0, 120) + '"' : '') + '. Chép TIẾP từ dòng sau dòng đó (không chép lại); dòng đầu trang chưa có tiêu đề nhóm thì nhom là nhóm đang dở nói trên.';
};
const pham = job.nguyen ? 'CHỈ đọc các trang ' + job.p_tu + ' đến ' + job.p_den + ' của tệp PDF (đánh số trang từ 1 theo thứ tự trong tệp), bỏ qua các trang khác. Trả thêm "so_trang": tổng số trang của tệp. ' : 'Tệp PDF gồm ' + n + ' trang ảnh scan (theo thứ tự). ';
if (job.loai === 'tim') {
  S._prompt = (job.nguyen ? 'Tệp PDF trích từ hồ sơ quyết toán dự án đầu tư xây dựng. Phân loại TỪNG trang của tệp (đánh số từ 1). ' : 'Tệp PDF gồm ' + n + ' trang ảnh scan, đánh số 1..' + n + ' theo thứ tự, trích từ hồ sơ quyết toán dự án đầu tư xây dựng. Phân loại TỪNG trang. ')
    + 'Xoay trang ngang nếu cần. Chỉ nhìn tiêu đề và bố cục trang, không chép nội dung. Trả về DUY NHẤT JSON {"trang":[{"p":số trang,"l":mã loại, ...}]} đủ mọi trang. Mã loại l: '
    + '"d" = trang có TIÊU ĐỀ văn bản là "BIÊN BẢN NGHIỆM THU KHỐI LƯỢNG HOÀN THÀNH" (kể cả có thêm chữ đợt, lần, giai đoạn, hạng mục, cuối cùng, quyết toán); '
    + '"p" = trang có tiêu đề bảng/phụ lục khối lượng ghi rõ là kèm theo biên bản nghiệm thu khối lượng hoàn thành; '
    + '"t" = trang tiếp theo của văn bản hoặc bảng ở trang trước, KHÔNG có tiêu đề văn bản mới (bảng khối lượng chạy tiếp, phần kết luận, chữ ký); '
    + '"k" = trang có tiêu đề văn bản khác, kể cả: biên bản nghiệm thu công việc xây dựng, nghiệm thu vật liệu/thiết bị đầu vào, nghiệm thu giai đoạn, nghiệm thu hoàn thành hạng mục/công trình đưa vào sử dụng, bảng xác định giá trị khối lượng công việc hoàn thành (Mẫu 03.a), bảng tổng hợp/quyết toán giá trị hợp đồng A-B (Mẫu 03.c), bảng diễn giải khối lượng, khối lượng phát sinh, đề nghị thanh toán, hóa đơn, tờ trình, tờ bìa, mục lục, bản vẽ, ảnh; trang trắng cũng là "k". '
    + 'Chỉ với trang "d" ghi thêm: "so" số biên bản, "ngay" ngày ký biên bản YYYY-MM-DD (không rõ thì null), "dot" đợt/lần như ghi, "hd" số hợp đồng được nêu, "goi" ký hiệu và tên gói thầu, "lk": true nếu bảng khối lượng của biên bản có cột lũy kế, "tv" tên nhà thầu/thành viên liên danh nếu dưới tiêu đề ghi "Phần công việc do ... thực hiện" (không có thì null), "qt": true nếu biên bản ghi là quyết toán, cuối cùng hoặc nghiệm thu toàn bộ khối lượng hoàn thành của hợp đồng.';
} else if (job.loai === 'boc') {
  const b = (S.bb || []).filter(function (x) { return x.key === job.key; })[0] || {};
  S._prompt = pham + 'Đây là phần ' + job.cua + '/' + (job.tong_cua || '?') + ' của BIÊN BẢN NGHIỆM THU KHỐI LƯỢNG HOÀN THÀNH' + (b.so ? ' số ' + b.so : '') + (b.ngay ? ' ngày ' + b.ngay : '') + (b.hd ? ', hợp đồng ' + b.hd : '') + (b.goi ? ', gói thầu ' + b.goi : '') + '. '
    + 'NHIỆM VỤ: chép bảng khối lượng nghiệm thu chi tiết của biên bản có trên các trang này. Không chép bảng của văn bản khác (Mẫu 03.a, 03.c, bảng diễn giải) nếu lẫn vào. ' + tiep((S.kq[job.key] || {}).rows)
    + ' TRẢ VỀ DUY NHẤT JSON {"so_hop_dong": số hợp đồng nếu thấy trên các trang này, "goi_thau": nếu thấy, "ngay": ngày biên bản YYYY-MM-DD nếu thấy, "dot": nếu thấy, "co_bang": true/false, "het_bang": true nếu bảng kết thúc trên các trang này, "tong_luy_ke_vnd": số tổng cộng giá trị lũy kế cuối bảng nếu thấy, "tong_hd_vnd": tổng giá trị theo hợp đồng cuối bảng nếu thấy, "rows": [...], "uncertain": ["chỗ đọc không chắc"]}. '
    + ROWS + ' Cột số của biên bản: kl = khối lượng THEO HỢP ĐỒNG/PHỤ LỤC HỢP ĐỒNG (cột hợp đồng, thiết kế, dự toán được duyệt; không có thì null); don_gia = đơn giá; thanh_tien = thành tiền theo hợp đồng nếu bảng có cột đó, không có thì thành tiền kỳ này; kl_truoc = lũy kế đến hết kỳ trước; kl_ky_nay = thực hiện kỳ này; kl_luy_ke = khối lượng LŨY KẾ ĐẾN HẾT KỲ NÀY (bảng chỉ có một cột khối lượng thực hiện/nghiệm thu thì chép vào kl_luy_ke); tt_luy_ke = thành tiền lũy kế đến hết kỳ này (bảng chỉ có một cột thành tiền thực hiện thì chép vào tt_luy_ke); thay_doi = null.';
} else {
  const h = S.hd[job.ref] || { kl: {} };
  const laPL = h.kl.loai === 'phu_luc_hop_dong';
  S._prompt = pham + 'Đây là phần ' + job.cua + (job.tong_cua ? '/' + job.tong_cua : '') + ' của ' + (laPL ? 'PHỤ LỤC HỢP ĐỒNG' + (h.kl.so_phu_luc ? ' số ' + h.kl.so_phu_luc : '') : 'HỢP ĐỒNG') + (h.kl.so_hop_dong ? ' (hợp đồng ' + h.kl.so_hop_dong + ')' : '') + ' của gói thầu thi công xây dựng/thiết bị. '
    + 'NHIỆM VỤ: chép BẢNG KHỐI LƯỢNG CHI TIẾT (bảng giá hợp đồng, bảng khối lượng và đơn giá, danh mục thiết bị) có trên các trang này; trang không có bảng khối lượng thì rows = []. Không chép điều khoản hợp đồng. ' + tiep(h.rows)
    + ' TRẢ VỀ DUY NHẤT JSON {"co_bang": true/false, "het_bang": true nếu bảng kết thúc trên các trang này, "tong_bang_vnd": số tổng cộng cuối bảng nếu thấy, "rows": [...], "uncertain": [...]}. '
    + ROWS + (laPL ? ' Cột số: kl = khối lượng SAU điều chỉnh; don_gia, thanh_tien sau điều chỉnh; thay_doi: "giu", "tang", "giam", "moi" (phát sinh mới), "bo" (không thực hiện) theo cột trước/sau điều chỉnh hoặc ghi chú, không rõ thì null; kl_truoc, kl_ky_nay, kl_luy_ke, tt_luy_ke = null.' : ' Cột số: kl = khối lượng hợp đồng; don_gia; thanh_tien; các cột kl_truoc, kl_ky_nay, kl_luy_ke, tt_luy_ke, thay_doi = null.');
}
return [{ json: S, binary: it.binary }];
