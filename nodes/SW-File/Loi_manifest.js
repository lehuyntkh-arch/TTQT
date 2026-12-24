const errors=$input.all().map(i=>i.json.error);
if (!errors.length || !errors.every(e=>e && /\b429\b|RESOURCE_EXHAUSTED|too many requests/i.test(JSON.stringify(e)))) {
  throw new Error('Sheets: lỗi ngoài hạn mức, dừng ghi bù Index_Manifest');
}
if ($runIndex >= 3) throw new Error('Index_Manifest: đã hết 3 lần ghi bù, cần đối soát.');
return [{json:{seconds:60 * 2 ** $runIndex}}];
