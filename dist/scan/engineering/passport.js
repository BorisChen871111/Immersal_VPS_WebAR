const tasks = [
  ['01','動土第一鏟','完成拍照','動土見證人'],
  ['02','列車模型','開啟一款列車模型','列車鑑賞家'],
  ['03','車鼻與隧道壓力波','看完一支影片或翻到圖卡','空氣動力研究員'],
  ['04','花魁車測量臂','完成淨空判斷','限界巡檢員'],
  ['06','橋梁盤式支承墊','完成橋梁任務','橋梁結構守護者'],
  ['08','鋼軌內部傷損','完成探傷任務','軌道探傷專家'],
  ['09','整列頂升 12 節車廂','完成頂升與復位','機廠大修工程師']
];
const key = 'thsr_passport_v1';
const path = new URL('.',location.href).pathname;
const valid = id => tasks.some(t=>t[0]===id);
function read(){
  try {
    return document.cookie.split('; ').find(s=>s.startsWith(key+'='))?.slice(key.length+1);
  } catch {}
}
const stamps = new Set();
function sync(){
  let value=read();
  try {
    if (value == null) value=localStorage.getItem(key);
    if (value == null) {
      const old=JSON.parse(localStorage.getItem('thsr_webar_stamps_v1')||'{}');
      value=Object.keys(old).filter(id=>old[id]).join('.');
    }
  } catch {}
  for (const id of (value||'').split('.').filter(valid)) stamps.add(id);
}
function save(){
  const value=[...stamps].join('.');
  try {
    document.cookie=key+'='+value+'; Path='+path+'; Max-Age=31536000; SameSite=Lax'+(location.protocol==='https:'?'; Secure':'');
  } catch {}
  if(read()!==value) {
    try { localStorage.setItem(key,value); } catch {}
  }
}
export function renderPassport(doc=document){
  sync();
  doc.getElementById('stampCount').textContent=stamps.size+'/'+tasks.length;
  doc.querySelector('#passportModal p').textContent=stamps.size===tasks.length
    ? '恭喜集滿七枚認證章！你就是高鐵小小工程師！'
    : '掃描展圖並完成互動，收集七枚工程認證章。';
  doc.getElementById('stampGrid').innerHTML=tasks.map(([id,name,hint,badge])=>{
    const ok=stamps.has(id);
    return '<div class="stamp-item '+(ok?'unlocked':'')+'"><b>'+id+' '+name+'</b><span>'+(ok?'✓ '+badge:hint)+'</span></div>';
  }).join('');
}
export function award(id){
  sync();
  if (!valid(id)||stamps.has(id)) return false;
  stamps.add(id);
  save();
  renderPassport();
  return true;
}
renderPassport();
if(stamps.size)save();
document.getElementById('stampBtn').onclick=()=>{
  renderPassport();
  document.getElementById('passportModal').showModal();
};
window.addEventListener('pageshow',()=>renderPassport());
