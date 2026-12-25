// Chỉ chấp nhận phản hồi khớp tác vụ. Mất kết nối thì vẫn dùng miễn phí.
const src = $('Re_Free_Cot').item;
const granted = $input.item.json;
const ok = granted.paid === true && granted.tac_vu === ($execution.id + ':Nhan_Dien_Cot:' + $runIndex + ':' + $itemIndex);
const json = Object.assign({},src.json,{_da_duyet:ok});
if (ok) json._free_kq='tra_phi';
return {json,binary:src.binary};
