// Error Trigger: một lần chạy production của workflow đặt errorWorkflow = WF-E bị dừng vì lỗi → một sự kiện lỗi hệ thống.
// Lỗi ở node thường: execution.error, execution.lastNodeExecuted; lỗi ngay ở trigger: trigger.error. Không biết dossier_id (Error Trigger không mang dữ liệu hồ sơ).
const j = $input.first().json || {};
const ex = j.execution || {}, tg = j.trigger || {};
const e = ex.error || tg.error || {};
const tn = String(e.message || 'Lỗi không rõ') + (e.description && e.description !== e.message ? ' | ' + e.description : '');
return [{ json: { nguon: 'he_thong', che_do: 'cong', workflow: (j.workflow || {}).name || '', node: ex.lastNodeExecuted || (e.node && e.node.name) || (tg.error ? 'trigger' : ''),
  dossier_id: '', loai: 'loi_dung', muc_do: 'Cao', thong_diep: tn, link: ex.url || '', lan: new Date().toISOString() } }];
