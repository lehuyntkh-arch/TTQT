const rows=$('Chon_Nam_Log').first().json.rows;
function key(r) {
  return JSON.stringify(Object.keys(r).filter(k=>k!=='row_number' && r[k]!=null && r[k]!=='').sort().map(k=>[k,String(r[k])]));
}
const counts=new Map();
for (const {json:r} of $input.all()) counts.set(key(r),(counts.get(key(r))||0)+1);
const missing=rows.filter(r=>{
  const k=key(r),n=counts.get(k)||0;
  if (!n) return true;
  counts.set(k,n-1);return false;
});
if(missing.length) throw Error('Thiếu '+missing.length+' dòng nhật ký, không dọn nguồn');
return [{json:{nam:$('Chon_Nam_Log').first().json.year,da_kiem:rows.length}}];
