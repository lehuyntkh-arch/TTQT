// Tự chạy mỗi phút: hồ sơ có dòng Findings với ý kiến mới (y_kien_cv khác ai_da_ra, không phải dòng AI lỗi) và file TTQT_BoNho
// đã không đổi trong 2 phút (chuyên viên ghi xong) thì gửi đi rà. Không dùng static data. Trả về các dòng cần rà để đánh dấu "Đang rà soát"
// (việc ghi đánh dấu làm file đổi, lượt sau phải chờ thêm 2 phút: tránh chạy chồng).
const now = Date.now(), CHO = 2 * 60 * 1000;
const mt = Date.parse(String(($('Lay_Gio_File').first().json || {}).modifiedTime || '')) || 0;
const fl = $('Doc_Findings_Nhanh').all().map(function (i) { return i.json || {}; });
// status đang được đặt lại (Kiem_Status): chờ lượt sau
const doi = fl.some(function (f) { const y = String(f.y_kien_cv || '').trim(); return f.finding_id && ((y && f.status !== 'Ý kiến riêng') || (!y && f.status === 'Ý kiến riêng')); });
if (doi || !mt || now - mt < CHO) { return []; }
// Dòng đang được một lần chạy khác rà (ai_luc = "Đang rà soát từ YYYY-MM-DD HH:mm", giờ VN) trong 15 phút: không gửi lại
const dangRa = function (f) { const m = String(f.ai_luc || '').match(/^Đang rà soát từ (\d{4}-\d{2}-\d{2}) (\d{2}:\d{2})/); return m ? now - Date.parse(m[1] + 'T' + m[2] + ':00+07:00') < 15 * 60000 : false; };
// dòng R15 (chọn nghị định thanh toán, ghi 254/193): WF-C đọc thẳng, không gửi AI (chốt 12/12/2026)
const cho = fl.filter(function (f) { if (/\|R15\|/.test(String(f.finding_id))) { return false; } const y = String(f.y_kien_cv || '').trim(), a = String(f.ai_da_ra || '').trim(); return f.finding_id && y && y !== a && a !== 'LOI|' + y && !dangRa(f); });
if (!cho.length) { return []; }
const did = String(cho[0].dossier_id || '').trim();
return cho.filter(function (f) { return String(f.dossier_id || '').trim() === did; }).map(function (f) { return { json: { finding_id: f.finding_id, dossier_id: did, ai_luc: 'Đang rà soát từ ' + new Date(now + 7 * 3600000).toISOString().replace('T', ' ').slice(0, 16), tu_dong: true } }; });
