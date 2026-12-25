// Chỉ chấp nhận phản hồi khớp tác vụ. Mất kết nối thì vẫn dùng miễn phí.
const src = $('Sau_Goi').item;
const granted = $input.item.json;
const ok = granted.paid === true && granted.tac_vu === ($execution.id + ':Tra_Phi:' + $runIndex + ':' + $itemIndex);
const json = Object.assign({},src.json,{_da_duyet:ok});
if (ok) { json._bac='tp'; json._khoa='paid'; }
return {json,binary:src.binary};
