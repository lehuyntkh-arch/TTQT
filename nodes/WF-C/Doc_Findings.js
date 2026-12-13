// Kiểm tra Findings trước khi soạn báo cáo và chuyển dòng "Ý kiến riêng" thành nội dung báo cáo do AI (WF-R) soạn theo ý kiến chuyên viên.
// Dừng (báo lỗi) nếu còn dòng status Mới/trống hoặc dòng có ý kiến mà AI chưa rà xong.
const did = String($('Form_Ma_Ho_So').first().json.dossier_id || '').trim();
const fl = $input.all().map(function (i) { return i.json || {}; }).filter(function (f) { return f.finding_id && String(f.dossier_id || '').trim() === did; });
const ten = function (f) { return String(f.finding_id).split('|').slice(1).join('|'); };
const y = function (f) { return String(f.y_kien_cv || '').trim(); };
const moi = fl.filter(function (f) { const s = String(f.status || '').trim(); return !y(f) && (!s || s === 'Mới'); });
// dòng R15 (chọn nghị định thanh toán, ghi 254/193 vào y_kien_cv): không qua AI, Soan_File đọc thẳng (chốt 12/12/2026)
const laChon = function (f) { return /\|R15\|/.test(String(f.finding_id)); };
const chua = fl.filter(function (f) { return !laChon(f) && y(f) && String(f.ai_da_ra || '').trim() !== y(f); });
const loi = [];
if (moi.length) { loi.push(moi.length + ' dòng Findings còn status "Mới" (chưa chọn Chấp nhận / Bỏ qua hoặc ghi ý kiến): ' + moi.slice(0, 15).map(ten).join('; ') + (moi.length > 15 ? '; ...' : '')); }
// R15 có ý kiến nhưng không ghi số nghị định: dừng để chuyên viên ghi lại (người dùng chốt 13/12/2026), không tự lấy NĐ 254
const r15Sai = fl.filter(function (f) { return laChon(f) && y(f) && !/193|254/.test(y(f)); });
if (r15Sai.length) { loi.push('R15: ghi 193 hoặc 254 vào y_kien_cv (dòng ' + r15Sai.map(ten).join('; ') + ' đang ghi "' + y(r15Sai[0]).slice(0, 60) + '")'); }
if (chua.length) { loi.push(chua.length + ' dòng có ý kiến chuyên viên nhưng AI chưa rà xong hoặc bị lỗi (cột ai_luc/ai_ra_soat): ' + chua.slice(0, 15).map(ten).join('; ') + '. Chờ 2–3 phút hoặc chạy WF-R bằng form'); }
if (loi.length) { throw new Error('WF-C dừng, chưa soạn báo cáo. ' + loi.join('. ') + '.'); }
// Dòng R09 bang-chi-phi chỉ để chọn bảng chi phí (node Doc_Raw_Chi_Phi_CDT dùng), không đưa vào báo cáo
return fl.filter(function (f) { return String(f.finding_id).indexOf('|R09|bang-chi-phi|') < 0; }).map(function (f) {
  const o = Object.assign({}, f);
  if (!laChon(o) && (y(o) || o.status === 'Ý kiến riêng')) {
    const nd = String(o.ai_noi_dung_bc || '').trim();
    if (nd) { o.status = 'Chấp nhận'; o.message = nd; o._y_kien_rieng = true; if (o.rule_id === 'R06') { o.rule_id = 'R01'; } }
    else { o.status = 'Bỏ qua'; }
  }
  return { json: o };
});