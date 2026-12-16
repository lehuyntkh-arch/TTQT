// Ghép bảng chi tiết kết quả kiểm toán/thanh tra (Gemini_Boc_KT, MODEL_MANH, khóa trả phí) vào kết quả bóc tách của file: data.kiem_toan_ct -> Exact_Store
// WF-0 Tong_Hop_Thong_Tin ghép từng dòng vào dòng chi phí (cột kết quả kiểm toán), kiểm tra báo cáo kiểm toán có tự khớp không; WF-B R16, WF-C mục II dùng (người dùng chốt 16/12/2026).
// Chỉ chép số báo cáo ghi; không tính, không sửa số ở đây.
const base = JSON.parse(JSON.stringify($('Can_Boc_KT').first().json));
const j = $input.first().json || {};
const cfg = (base.ctx && base.ctx.cfg) || {};
const c0 = (j.candidates && j.candidates[0]) ? j.candidates[0] : j;
let text = '';
if (typeof j.text === 'string') { text = j.text; }
else if (c0.content && Array.isArray(c0.content.parts)) { text = c0.content.parts.map(function (p) { return p.text || ''; }).join(''); }
const u = j.usageMetadata || {};
const tokVao = u.promptTokenCount || 0;
const tokRa = (u.candidatesTokenCount || 0) + (u.thoughtsTokenCount || 0);
const fr = c0.finishReason || j.finishReason || null;
base.flags = Array.isArray(base.flags) ? base.flags : [];
base.token_vao = (base.token_vao || 0) + tokVao;
base.token_ra = (base.token_ra || 0) + tokRa;
// Gemini_Boc_KT_Free (khóa miễn phí, Kiem_Free_KT gắn _nhanh) hoặc Gemini_Boc_KT (khóa trả phí): chỉ đếm token trả phí khi đi nhánh trả phí
const mienPhi = j._nhanh === 'mien_phi';
if (!mienPhi) { base.tp_vao = (base.tp_vao || 0) + tokVao; base.tp_ra = (base.tp_ra || 0) + tokRa; }
delete base._kt;
function suaJson(s) {
  s = s.slice(s.indexOf('{'), s.lastIndexOf('}') + 1);
  let o = '', trong = false;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (trong) {
      if (ch === '\\') {
        const nx = s[i + 1] || '';
        if (nx === 'u') { const h = s.slice(i + 2, i + 6); if (/^[0-9a-fA-F]{4}$/.test(h)) { o += s.slice(i, i + 6); i += 5; continue; } i += 1 + h.match(/^[0-9a-fA-F]*/)[0].length; continue; }
        if ('"\\/bfnrt'.indexOf(nx) >= 0 && nx) { o += ch + nx; i++; continue; }
        continue;
      }
      if (ch === '\n' || ch === '\r' || ch === '\t') { o += ' '; continue; }
      if (ch === '"') {
        let k = i + 1; while (k < s.length && /\s/.test(s[k])) { k++; }
        const sau = s[k];
        if (sau === ',' || sau === ':' || sau === '}' || sau === ']' || k >= s.length) { trong = false; o += ch; }
        else { o += '\\"'; }
        continue;
      }
      o += ch;
    } else {
      if (ch === '"') { trong = true; }
      o += ch;
    }
  }
  return o.replace(/,\s*([}\]])/g, '$1');
}
let kt = null, loi = null;
if (j.error) { loi = String(j.error.message || j.error); }
else if (!text) { loi = 'khong tra ve noi dung' + (fr ? ' (' + fr + ')' : ''); }
else {
  try { kt = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1)); }
  catch (e1) { try { kt = JSON.parse(suaJson(text)); base.flags.push({ loai: 'GHI_CHU', mo_ta: 'JSON chi tiet bao cao kiem toan tu Gemini bi loi cu phap, da tu sua; doi chieu lai voi file' }); } catch (e2) { loi = 'JSON hong' + (fr === 'MAX_TOKENS' ? ' (het maxOutputTokens)' : ''); } }
}
if (!kt) {
  // Không làm hỏng kết quả bóc tách chính (bảng tổng hợp theo khoản mục vẫn dùng được): gắn cờ để chuyên viên biết và chạy lại
  base.flags.push({ loai: 'MANUAL', mo_ta: 'Chua boc duoc bang chi tiet bao cao kiem toan (' + cfg.MODEL_MANH + '): ' + loi + '. Xoa dong Exact_Store cua file nay roi chay lai WF-0 de doc lai.' });
  return [{ json: base }];
}
const so = function (v) {
  if (v === null || v === undefined || v === '' || typeof v === 'boolean') return null;
  if (typeof v === 'number') return isFinite(v) ? Math.round(v) : null;
  const s = String(v).trim(); if (!s || /^[-–—]+$/.test(s)) return null;
  const am = /^\(.*\)$/.test(s) || /^-/.test(s);
  const d = s.replace(/[^0-9]/g, ''); if (!d) return null;
  const n = Number(d); return am ? -n : n;
};
// Khối lượng: số thập phân (dấu phẩy thập phân đổi thành dấu chấm)
const kl = function (v) {
  if (v === null || v === undefined || v === '') return null;
  if (typeof v === 'number') return isFinite(v) ? v : null;
  let s = String(v).trim(); const am = /^\(.*\)$/.test(s) || /^-/.test(s); s = s.replace(/[()\s-]/g, '');
  if (/,\d+$/.test(s)) s = s.replace(/\./g, '').replace(',', '.'); else s = s.replace(/,/g, '');
  const n = Number(s); return isNaN(n) ? null : (am ? -n : n);
};
const str = function (v) { return v === null || v === undefined ? '' : String(v).replace(/\s+/g, ' ').trim(); };
const ngay = function (v) { const m = String(v || '').match(/^(\d{4})-(\d{2})-(\d{2})/); return m && +m[1] > 1900 ? m[0] : null; };
const mang = function (a) { return Array.isArray(a) ? a.filter(function (x) { return x && typeof x === 'object'; }) : []; };
const ma = function (v) { const s = str(v); return /^t(ổ|o)ng/i.test(s) ? 'TONG' : s; };
const ct = {
  loai: /^(kiem_toan_doc_lap|kiem_toan_nha_nuoc|thanh_tra)$/.test(kt.loai) ? kt.loai : 'kiem_toan_doc_lap',
  so_bao_cao: str(kt.so_bao_cao) || null, ngay_bao_cao: ngay(kt.ngay_bao_cao), don_vi_kiem_toan: str(kt.don_vi_kiem_toan) || null,
  hop_dong_kiem_toan: kt.hop_dong_kiem_toan && str(kt.hop_dong_kiem_toan.so) ? { so: str(kt.hop_dong_kiem_toan.so), ngay: ngay(kt.hop_dong_kiem_toan.ngay) } : null,
  can_cu: (Array.isArray(kt.can_cu) ? kt.can_cu : []).map(str).filter(Boolean).slice(0, 30),
  y_kien: /^(chap_nhan_toan_phan|ngoai_tru|trai_nguoc|tu_choi|khac)$/.test(kt.y_kien) ? kt.y_kien : null,
  y_kien_nguyen_van: str(kt.y_kien_nguyen_van) || null,
  nguyen_nhan_chenh: str(kt.nguyen_nhan_chenh) || null,
  kien_nghi: (Array.isArray(kt.kien_nghi) ? kt.kien_nghi : []).map(str).filter(Boolean).slice(0, 30),
  nguon_von: mang(kt.nguon_von).filter(function (r) { return str(r.ten); }).map(function (r) { return { ten: str(r.ten), duoc_duyet_vnd: so(r.duoc_duyet_vnd), de_nghi_vnd: so(r.de_nghi_vnd), kiem_toan_vnd: so(r.kiem_toan_vnd) }; }),
  tong_hop: mang(kt.tong_hop).filter(function (r) { return str(r.ten); }).map(function (r) { return { ten: str(r.ten), du_toan_vnd: so(r.du_toan_vnd), de_nghi_vnd: so(r.de_nghi_vnd), kiem_toan_vnd: so(r.kiem_toan_vnd) }; }),
  chi_tiet: mang(kt.chi_tiet).filter(function (r) { return str(r.ten); }).map(function (r) { return { ma: ma(r.ma) || (/^t(ổ|o)ng/i.test(str(r.ten)) ? 'TONG' : ''), ten: str(r.ten), cha: str(r.cha) || null, du_toan_vnd: so(r.du_toan_vnd), de_nghi_vnd: so(r.de_nghi_vnd), kiem_toan_vnd: so(r.kiem_toan_vnd), ghi_chu: str(r.ghi_chu) || null }; }),
  bang_phu: mang(kt.bang_phu).map(function (b) { return { ten_bang: str(b.ten_bang), dong: mang(b.dong).filter(function (r) { return str(r.ten); }).map(function (r) { return { ma: ma(r.ma) || (/^t(ổ|o)ng/i.test(str(r.ten)) ? 'TONG' : ''), ten: str(r.ten), cha: str(r.cha) || null, kiem_toan_vnd: so(r.kiem_toan_vnd) }; }) }; }).filter(function (b) { return b.dong.length; }),
  tai_san: mang(kt.tai_san).filter(function (r) { return str(r.ten); }).map(function (r) { return { ten: str(r.ten), de_nghi_vnd: so(r.de_nghi_vnd), kiem_toan_vnd: so(r.kiem_toan_vnd) }; }),
  cong_no: mang(kt.cong_no).filter(function (r) { return str(r.don_vi); }).map(function (r) { return { loai: r.loai === 'phai_tra' ? 'phai_tra' : 'phai_thu', don_vi: str(r.don_vi), de_nghi_vnd: so(r.de_nghi_vnd), kiem_toan_vnd: so(r.kiem_toan_vnd) }; }),
  cong_no_hop_dong: mang(kt.cong_no_hop_dong).filter(function (r) { return str(r.don_vi) || str(r.khoan_muc) || ma(r.stt) === 'TONG'; }).map(function (r) { return { stt: ma(r.stt), don_vi: str(r.don_vi), khoan_muc: str(r.khoan_muc), so_hop_dong: str(r.so_hop_dong) || null, ngay_hop_dong: ngay(r.ngay_hop_dong), de_nghi_vnd: so(r.de_nghi_vnd), kiem_toan_vnd: so(r.kiem_toan_vnd), da_giai_ngan_vnd: so(r.da_giai_ngan_vnd), phai_tra_kt_vnd: so(r.phai_tra_kt_vnd), phai_thu_kt_vnd: so(r.phai_thu_kt_vnd) }; }),
  dieu_chinh: mang(kt.dieu_chinh).filter(function (r) { return str(r.ten); }).slice(0, 60).map(function (r) { return { ten: str(r.ten), dvt: str(r.dvt), kl_de_nghi: kl(r.kl_de_nghi), kl_kiem_toan: kl(r.kl_kiem_toan), don_gia_vnd: so(r.don_gia_vnd), tt_de_nghi_vnd: so(r.tt_de_nghi_vnd), tt_kiem_toan_vnd: so(r.tt_kiem_toan_vnd), chenh_lech_vnd: so(r.chenh_lech_vnd), ly_do: str(r.ly_do) || null }; }),
  ho_so_cdt_dinh_kem: str(kt.ho_so_cdt_dinh_kem) || null,
  mo_hinh: String(cfg.MODEL_MANH || '').replace('models/', '')
};
(Array.isArray(kt.uncertain) ? kt.uncertain : []).slice(0, 15).forEach(function (m) { base.flags.push({ loai: 'MISSING_FIELD', mo_ta: 'Bao cao kiem toan (chi tiet) chua doc ro: ' + String(m).slice(0, 200) }); });
if (!ct.chi_tiet.length) base.flags.push({ loai: 'GHI_CHU', mo_ta: 'Bao cao kiem toan: khong tim thay bang tong hop chi phi dau tu chi tiet (co cot gia tri kiem toan); chi co bang theo khoan muc' });
base.flags.push({ loai: 'GHI_CHU', mo_ta: 'So lieu chi tiet bao cao kiem toan doc tu file bang ' + cfg.MODEL_MANH + ' (' + ct.chi_tiet.length + ' dong chi phi, ' + ct.cong_no_hop_dong.length + ' dong cong no, ' + ct.dieu_chinh.length + ' dong dieu chinh' + (ct.ho_so_cdt_dinh_kem ? '; bo qua ho so CDT dinh kem tr.' + ct.ho_so_cdt_dinh_kem : '') + '): chuyen vien doi chieu voi ban giay truoc khi ky' });
base.data = Object.assign({}, base.data, { kiem_toan_ct: ct });
base.mo_hinh = String(base.mo_hinh || '') + ' + kiem toan ' + ct.mo_hinh + (mienPhi ? ' mien_phi' : ' tra_phi');
return [{ json: base }];
