// Đọc đề xuất AI2 {sua[{ma, cu, moi, ly_do}]} → Ap_Sua (Ap_Sua tự kiểm: ô khóa, cũ không khớp, đổi chữ số, thêm đoạn…).
// Vấn đề "chu" AI2 không đề xuất sửa thì thành ghi chú "AI chưa sửa được" để chuyên viên xem. File lấy từ Doc_File (vòng hiện tại).
const a1 = $('Doc_AI1').last(), j = $input.first().json || {};
const c = (j.candidates && j.candidates[0]) || j;
const txt = ((c.content && c.content.parts) || []).map(function (p) { return p.text || ''; }).join('');
const u = j.usageMetadata || {};
const tk = { vao: u.promptTokenCount || 0, ra: (u.candidatesTokenCount || 0) + (u.thoughtsTokenCount || 0), khoa: j._nhanh === 'mien_phi' ? 'mien_phi' : 'tra_phi', free_loi: '' };
try { tk.free_loi = String($('Kiem_Free_AI2').last().json._free_loi || ''); } catch (e) { }
let o = null, loi = '';
try { const s = txt.replace(/^\s*```(?:json)?\s*/i, '').replace(/\s*```\s*$/, ''); const m = s.match(/\{[\s\S]*\}/); o = JSON.parse(m ? m[0] : s); } catch (e) { loi = 'AI2: khong doc duoc JSON' + (c.finishReason ? ' (' + c.finishReason + ')' : ''); }
if (!o && j.error) loi = 'AI2 loi Gemini: ' + String(j.error.message || JSON.stringify(j.error)).slice(0, 200);
const sua = (o && Array.isArray(o.sua) ? o.sua : []).filter(function (s) { return s && s.ma && typeof s.moi === 'string'; })
  .map(function (s) { return { ma: String(s.ma).trim(), cu: String(s.cu == null ? '' : s.cu), moi: s.moi, ly_do: String(s.ly_do || '').slice(0, 300) }; });
const coSua = {}, saiTheoMa = {}; (a1.json.van_de_chu || []).forEach(function (v) { if (v.sai) saiTheoMa[v.ma] = v.sai; });
sua.forEach(function (s) { coSua[s.ma] = 1; if (saiTheoMa[s.ma]) s.sai = saiTheoMa[s.ma]; }); // Ap_Sua kiểm đoạn sai có trong ô (chặn nhầm ô)
const chuaSua = (a1.json.van_de_chu || []).filter(function (v) { return !coSua[v.ma]; })
  .map(function (v) { return { ma: v.ma, cu: v.cu, loai: 'chu', noi_dung: 'AI chưa sửa được' + (loi ? ' (' + loi + ')' : '') + ': ' + v.mo_ta + (v.de_xuat ? ' — Đề xuất: ' + v.de_xuat : '') }; });
return [{ json: Object.assign({}, a1.json, { sua: sua, ghi_chu: (a1.json.ghi_chu || []).concat(chuaSua), tk2: tk, loi2: loi }), binary: a1.binary }];
