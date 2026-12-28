const ticket=document.querySelector('#ticketHome .ticket')
const status=document.getElementById('gateStatus')
const effects=[]
function animate(selector,keyframes,delay,duration,easing='ease-in-out',fill='both'){
  const animation=document.querySelector(selector).animate(keyframes,{delay,duration,easing,fill})
  effects.push(animation)
  return animation
}
export function resetGate(){
  document.body.classList.remove('entering')
  status.hidden=true
  for(const animation of effects.splice(0))animation.cancel()
}
export async function enterGate(){
  if(!ticket.animate || matchMedia('(prefers-reduced-motion: reduce)').matches)return
  document.body.classList.add('entering')
  const r=ticket.getBoundingClientRect(),d=document.getElementById('reader').getBoundingClientRect()
  const x=d.left+d.width/2-r.left-r.width/2,y=d.top+d.height/2-r.top-r.height/2
  const target='translate('+x+'px,'+y+'px) rotate(7deg) skewX(10deg) scale('+d.width*1.44/r.width+')'
  try{
    animate('#ticketHome header',[{opacity:1},{opacity:0,transform:'translateY(-25px)'}],0,240)
    animate('#stage',[{opacity:0,transform:'translateY(18px) scale(.87)'},{opacity:1,transform:'none'}],60,330)
    animate('#ticketHome .ticket',[{transform:'none'},{transform:'translateY(-16px) scale(.9) rotate(-4deg)',offset:.23},{transform:target,offset:.70},{transform:target,offset:.91,opacity:1},{opacity:0,transform:target+' translateY(-52px)'}],0,900,'cubic-bezier(.37,0,.58,1)')
    animate('#idleLights',[{opacity:1},{opacity:0}],645,65)
    animate('#activeLights',[{opacity:0},{opacity:1}],690,90)
    animate('#floorMarks',[{opacity:0},{opacity:1}],885,250)
    for(const [side,dx] of [['left',-82],['right',82]]){
     animate('#'+side+'Wing',[{transform:'none'},{transform:'translateX('+dx+'px) scaleX(.32)'}],825,350,'cubic-bezier(.32,0,.18,1)')
    }
    animate('#machine',[{transform:'none'},{transform:'scale(2.6) translateY(42px)'}],1130,490,'ease-in')
    animate('#station',[{transform:'none',opacity:1},{transform:'scale(1.55)',opacity:0}],1140,480,'ease-in')
    await animate('#stage',[{opacity:1},{opacity:0}],1460,160,'ease-in-out','forwards').finished
    status.textContent=document.getElementById('entryStatus').textContent
    status.hidden=false
  }catch{
    // Camera access can continue even if the browser cancels an animation.
    resetGate()
  }
}
