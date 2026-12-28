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
  const stage=document.getElementById('stage')
  const r=ticket.getBoundingClientRect(),d=document.getElementById('reader').getBoundingClientRect()
  const frame=stage.getBoundingClientRect()
  const cx=frame.left+frame.width*.5,cy=frame.top+frame.height*.46
  const zoom=3.7
  const sensorOffset=(103-155.5)*.32*frame.width/800*zoom
  const offsetX=(cx-d.left-d.width/2)*zoom+sensorOffset
  const offsetY=(cy-d.top-d.height/2)*zoom+frame.height*.06
  const closeup='translate('+offsetX+'px,'+offsetY+'px) scale('+zoom+')'
  const target='translate('+(cx-r.left-r.width/2)+'px,'+(cy+frame.height*.06-r.top-r.height/2)+'px) translateX('+sensorOffset+'px) scale('+d.width*zoom*1.38/r.width+')'
  try{
    animate('#ticketHome header',[{opacity:1},{opacity:0,transform:'translateY(-25px)'}],0,220)
    animate('#stage',[{opacity:0},{opacity:1}],80,300)
    animate('#ticketHome .ticket',[
      {transform:'none',easing:'ease-out'},
      {transform:'translateY(9%) scale(.8) rotate(0deg)',offset:.32,easing:'ease-in-out'},
      {transform:target,offset:.59},
      {transform:target,opacity:1,offset:.82},
      {transform:target+' translateY(140px)',opacity:0}
    ],0,1180,'linear')
    animate('#idleLights',[{opacity:1},{opacity:0}],770,70)
    for(const id of ['#activeLights','#gatePass'])animate(id,[{opacity:0},{opacity:1}],820,90)
    const pullback='cubic-bezier(.4,0,.25,1)'
    animate('#readerAngle',[{transform:'none'},{transform:'matrix(.94,0,.26,1,39,0)'}],1092,572,pullback)
    animate('#sideView',[{opacity:0},{opacity:1}],1092,400,pullback)
    // The two fans retract into the cabinets on opposite sides of the lane.
    for(const id of ['#leftWing','#rightWing']){
      animate(id,[{transform:'none'},{transform:'matrix(.02,-.45,0,.98,0,0)'}],1650,480,'cubic-bezier(.45,0,.25,1)')
    }
    animate('#floorMarks',[{opacity:0},{opacity:1}],1810,270)
    animate('#stage',[
      {transform:closeup,offset:0},
      {transform:closeup,offset:.42,easing:'cubic-bezier(.4,0,.25,1)'},
      {transform:'scale(1)',offset:.64},
      {transform:'scale(1)',offset:.79,easing:'ease-in'},
      {transform:'scale(3.6)'}
    ],0,2600,'linear')
    await animate('#stage',[{opacity:1},{opacity:0}],2360,240,'ease-in-out','forwards').finished
    status.textContent=document.getElementById('entryStatus').textContent
    status.hidden=false
  }catch{
    resetGate()
  }
}
