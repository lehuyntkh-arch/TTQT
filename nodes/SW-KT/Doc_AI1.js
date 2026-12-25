// Đọc kết quả AI1: {dat, nhan_xet, van_de[{ma, loai chu|so|ghi_chu, mo_ta, de_xuat}]}. Code chỉ kiểm mã có trong file, không tự đánh giá nội dung.
// Vấn đề "chu" trên ô/đoạn khóa (số, công thức) chuyển thành "so"; mã không có trong file thành ghi chú chung.
// Vấn đề "chu" không có "sai" (đoạn chữ sai chép nguyên văn) hoặc "sai" không có trong ô/đoạn đó thì thành ghi chú "AI có thể nhầm ô" (người dùng đồng ý 19/12/2026).
// Ghi chú (so, ghi_chu) đã nêu ở vòng trước thì bỏ (cùng mã, cùng nội dung). Không còn vấn đề "chu" thì Ap_Sua chỉ ghi ghi chú.
const lap = $('Lap_AI1').last().json, df = $('Doc_File').last(), j = $input.first().json || {};
const c = (j.candidates && j.candidates[0]) || j;
const txt = ((c.content && c.content.parts) || []).map(function (p) { return p.text || ''; }).join('');
const u = j.usageMetadata || {};
const tk = { vao: u.promptTokenCount || 0, ra: (u.candidatesTokenCount || 0) + (u.thoughtsTokenCount || 0), khoa: j._nhanh === 'mien_phi' ? 'mien_phi' : 'tra_phi', free_loi: '' };
try { tk.free_loi = String($('Kiem_Free_AI1').last().json._free_loi || ''); } catch (e) { }
let o = null, loi = '';
try { const s = txt.replace(/^\s*```(?:json)?\s*/i, '').replace(/\s*```\s*$/, ''); const m = s.match(/\{[\s\S]*\}/); o = JSON.parse(m ? m[0] : s); } catch (e) { loi = 'AI1: khong doc duoc JSON' + (c.finishReason ? ' (' + c.finishReason + ')' : ''); }
if (lap.loi_doc) loi = lap.loi_doc;
else if (!o && j.error) loi = 'AI1 loi Gemini: ' + String(j.error.message || JSON.stringify(j.error)).slice(0, 200);
const theoMa = {}; (df.json.o || []).forEach(function (e) { theoMa[e.ma] = e; });
const gon = function (s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); };
const daNeu = {};
for (let r = $runIndex - lap.vong + 1; r < $runIndex; r++) { try { ($('Doc_AI1').first(0, r).json.ghi_chu || []).forEach(function (g) { daNeu[g.ma + '|' + gon(g.noi_dung)] = 1; }); } catch (e) { break; } }
const chu = [], ghiChu = [];
(o && Array.isArray(o.van_de) ? o.van_de : []).slice(0, 60).forEach(function (v) {
  if (!v || !v.mo_ta) return;
  const ma = String(v.ma || '').trim(), e = theoMa[ma];
  let lo = ['chu', 'so', 'ghi_chu'].indexOf(v.loai) >= 0 ? v.loai : 'ghi_chu';
  if (lo === 'chu' && (!e || e.khoa)) lo = e ? 'so' : 'ghi_chu';
  const sai = gon(v.sai).slice(0, 500);
  let mt = gon(v.mo_ta).slice(0, 500);
  if (lo === 'chu' && (!sai || gon(e.chu).toLowerCase().indexOf(sai.toLowerCase()) < 0)) { lo = 'ghi_chu'; mt = 'AI có thể nhầm ô' + (sai ? ' (không thấy «' + sai.slice(0, 80) + '» trong ô này)' : '') + ': ' + mt; }
  const x = { ma: e ? ma : (ma ? ma + ' (không có trong file)' : 'chung'), loai: lo, sai: sai, mo_ta: mt, de_xuat: gon(v.de_xuat).slice(0, 500), cu: e ? e.chu : '' };
  if (lo === 'chu') { chu.push(x); return; }
  const g = { ma: x.ma, cu: x.cu, loai: lo, noi_dung: x.mo_ta + (x.de_xuat ? ' — Đề xuất: ' + x.de_xuat : '') };
  if (!daNeu[g.ma + '|' + gon(g.noi_dung)]) ghiChu.push(g);
});
const out = { vong: lap.vong, loai: lap.loai, kieu: lap.kieu, dat: !!(o && chu.length === 0), nhan_xet: o ? gon(o.nhan_xet).slice(0, 500) : '', van_de_chu: chu, ghi_chu: ghiChu, sua: [], can_sua: chu.length > 0, tk: tk, loi: loi };
return [{ json: out, binary: df.binary }];
