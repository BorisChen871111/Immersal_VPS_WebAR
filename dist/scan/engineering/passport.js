import {openLicense} from './license.js?v=1';
const tasks = [
  ['01','動土第一鏟'],
  ['02','列車模型'],
  ['03','車鼻與隧道壓力波'],
  ['04','花魁車測量臂'],
  ['06','橋梁盤式支承墊'],
  ['08','鋼軌內部傷損'],
  ['09','整列頂升 12 節車廂']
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
// This renderer runs in both the scanner and the embedded exhibits.
const guarded=new WeakSet();
function guardStamp(button){
  if(guarded.has(button)) return;
  guarded.add(button);
  let pressedAt;
  for(const event of ['contextmenu','selectstart','dragstart']){
    button.addEventListener(event,e=>e.preventDefault());
  }
  button.addEventListener('pointerdown',()=>{ pressedAt=performance.now(); });
  button.addEventListener('click',e=>{
    // Keyboard and assistive technology activation should still work.
    if(e.detail && performance.now()-pressedAt>=500){
      e.preventDefault();
      e.stopImmediatePropagation();
    }
    pressedAt=undefined;
    if(e.defaultPrevented) return;
    sync();
    if(stamps.size===tasks.length){
      e.preventDefault();
      e.stopImmediatePropagation();
      renderPassport(button.ownerDocument);
      openLicense();
    }
  },true);
}
export function renderPassport(doc=document){
  const button=doc.getElementById('stampBtn');
  guardStamp(button);
  sync();
  button.setAttribute('aria-label',stamps.size===tasks.length?'開啟專屬執照':'查看集章進度');
  doc.getElementById('stampCount').textContent=stamps.size+'/'+tasks.length;
  doc.querySelector('#passportModal p').textContent=stamps.size===tasks.length
    ? '恭喜集滿七枚認證章！你就是高鐵小小工程師！'
    : '掃描展圖並完成互動，收集七枚工程認證章。';
  doc.getElementById('stampGrid').innerHTML=tasks.map(([id,name])=>{
    const ok=stamps.has(id);
    return '<div class="stamp-item '+(ok?'unlocked':'')+'"><b>'+id+' '+name+'</b></div>';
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
