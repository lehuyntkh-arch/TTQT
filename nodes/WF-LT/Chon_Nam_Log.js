const config = Object.fromEntries($('Cau_Hinh_Log').all().map(i=>[i.json.key,i.json.value]));
const days=Number(config.RUN_LOG_GIU_NGAY || 90);
if (!Number.isSafeInteger(days)||days<1) throw Error('Sai RUN_LOG_GIU_NGAY');
const cutoff=Date.now()-days*86400000;
const old=[];
for (const {json:r} of $input.all()) {
  const text=String(r.thoi_diem||'').trim();
  const time=Date.parse(/^\d{4}-\d\d-\d\d[ T]\d\d:\d\d:\d\d$/.test(text)?text.replace(' ','T')+'+07:00':text);
  if (Number.isFinite(time) && time<cutoff && r.row_number>=2) old.push({year:new Date(time+25200000).getUTCFullYear(),r});
}
if (!old.length) return [];
const year=Math.min(...old.map(x=>x.year));
const dest=String(config['RUN_LOG_'+year+'_ID']||'').trim();
if (!/^[\w-]{20,}$/.test(dest) || dest===$('Log_Nguon').params.documentId.value) throw Error('Cần bảng lưu riêng RUN_LOG_'+year+'_ID');
return [{json:{year,dest,rows:old.filter(x=>x.year===year).map(x=>x.r)}}];
