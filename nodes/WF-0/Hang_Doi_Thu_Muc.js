// Hàng đợi quét thư mục: lần đầu bắt đầu từ thư mục Ho_So (Gop_Config), các vòng sau nhận trạng thái từ Gop_Cap
const s = $input.first().json;
const st = Array.isArray(s.next) ? s : { files: [], next: [{ id: $('Gop_Config').first().json.ho_so_folder_id, path: '', ten: '' }], depth: 0, canh: [], ban_goc_id: '' };
return st.next.map(function (t, k) {
  const o = { id: t.id, path: t.path, ten: t.ten };
  if (k === 0) { o._st = { files: st.files, depth: st.depth, canh: st.canh || [], ban_goc_id: st.ban_goc_id || '' }; }
  return { json: o };
});
