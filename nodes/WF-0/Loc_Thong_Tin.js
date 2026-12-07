// Google Sheets giới hạn 50.000 ký tự mỗi ô: giá trị dài (danh_muc_vb_json, phan_bo_json) chia thành nhiều khóa key, key__2, key__3...
// Luôn ghi đủ key__2..key__8 (rỗng nếu không dùng) để xóa mảnh cũ; WF-B, WF-C ghép lại theo thứ tự trước khi JSON.parse
const KICH = 45000, TOI_DA = 8, CHIA = ['danh_muc_vb_json', 'phan_bo_json'];
const out = [];
$input.all().filter(function (i) { return i.json._dich === 'ttda'; }).forEach(function (i) {
  const o = Object.assign({}, i.json); delete o._dich;
  const v = o.value === null || o.value === undefined ? '' : String(o.value);
  if (CHIA.indexOf(String(o.key)) < 0 && v.length <= KICH) { out.push({ json: o }); return; }
  for (let m = 0; m < TOI_DA; m++) {
    const p = Object.assign({}, o);
    p.key = m === 0 ? o.key : o.key + '__' + (m + 1);
    p.value = v.slice(m * KICH, (m + 1) * KICH);
    out.push({ json: p });
  }
});
// co_kiem_toan: Tong_Hop_Thong_Tin chỉ ghi ô còn trống, nên giá trị mặc định "khong" ghi từ đợt đầu (khi chưa đọc tới báo cáo kiểm toán) bị giữ mãi.
// Ô cũ là mặc định (value khong, nguon tu_dong) mà nay Exact_Store đã có báo cáo kiểm toán/thanh tra thì cập nhật thành "co"; chuyên viên đã sửa tay (nguon khác tu_dong hoặc value khác khong) thì giữ.
(function () {
  let did = '';
  try { did = String($('Gop_Config').first().json.dossier_id || ''); } catch (e) { return; }
  if (out.some(function (i) { return i.json.key === 'co_kiem_toan'; })) return;
  let cu = null;
  try { $('Doc_TTDA_Cu').all().forEach(function (i) { const r = i.json || {}; if (String(r.dossier_id) === did && r.key === 'co_kiem_toan') cu = r; }); } catch (e) { return; }
  if (!cu || String(cu.value || '').trim() !== 'khong' || String(cu.nguon || '').trim() !== 'tu_dong') return;
  let ref = null;
  try {
    $('Doc_Exact_Store').all().forEach(function (i) {
      const r = i.json || {};
      if (ref || String(r.dossier_id) !== did || Number(r.chunk_no || 1) !== 1) return;
      const p = String(r.payload_json || '');
      if (!/"doc_group":"KIEM_TOAN"/.test(p) || /"loai_ho_so":"nghiem_thu"/.test(p) || /"nghiem_thu":\{/.test(p)) return;
      const ty = (p.match(/"trich_yeu":"([^"]*)"/) || [])[1] || '';
      if (/nghiệm thu/i.test(ty)) return;
      ref = r.ref_id || 'Exact_Store';
    });
  } catch (e) { return; }
  if (ref) out.push({ json: { dossier_id: did, key: 'co_kiem_toan', value: 'co', nguon: ref } });
})();
// Cột khoa = dossier_id|key: Ghi_Thong_Tin_Du_An khớp theo cột này để giữ dòng của hồ sơ khác (người dùng chốt 07/12/2026)
out.forEach(function (i) { i.json.khoa = String(i.json.dossier_id || '').trim() + '|' + String(i.json.key || '').trim(); });
return out;
