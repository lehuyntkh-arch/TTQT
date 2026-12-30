// Nhánh gọi tạm (stub B3) trước khi B4 triển khai WF-Hoc_Tu_Dong:
// - KHÔNG ghi da_hoc giả, trả trang_thai 'cho_hoc' kèm đúng bo3_key để lượt sau tự chạy lại khi B4 gắn vào.
// - Khi B4 hoàn tất, thay node này thành executeWorkflow gọi WF-Hoc_Tu_Dong nhận nguyên payload từ Viec_Hoc.
return $input.all().map(function (i) {
  const v = i.json || {};
  return {
    json: {
      dossier_id: v.dossier_id || '',
      bo3_key: v.bo3_key || '',
      loai_qd: v.loai_qd || 'docx',
      ghi_de: !!v.ghi_de,
      trang_thai: 'cho_hoc',
      ghi_chu: 'chờ B4 (WF-Hoc_Tu_Dong chưa gắn); giữ nguyên bộ 3 để lượt sau chạy lại',
    },
  };
});
