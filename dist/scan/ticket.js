const ticket=document.querySelector('#ticketHome .ticket')
const stub=ticket.querySelector('.stub')
const scissor=ticket.querySelector('.scissor')
const dashes=ticket.querySelectorAll('.line i')

export function resetTicket(){
  ticket.classList.remove('done')
  setProgress(0)
  ticket.classList.add('idle')
}

function setProgress(p){
  scissor.style.left=p*100+'%'
  dashes.forEach((dash,i)=>dash.classList.toggle('cut',(i+.5)/dashes.length<=p))
  stub.style.transform='rotate('+(-p*3)+'deg)'
}
export async function cutTicket(){
  ticket.classList.remove('idle')
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
    const begin=performance.now()
    await new Promise(resolve=>{
      function tick(now){
        const k=Math.max(0,Math.min(1,(now-begin)/800))
        setProgress(k<.5?2*k*k:1-(-2*k+2)**2/2)
        if(k<1)requestAnimationFrame(tick);else resolve()
      }
      requestAnimationFrame(tick)
    })
    if(stub.animate)await stub.animate([
      {transform:'rotate(-3deg)',opacity:1},
      {transform:'rotate(-6deg) translateY(6px)',opacity:1,offset:.4},
      {transform:'rotate(-3deg) translateY(2px)',opacity:1}
    ],{duration:230,easing:'ease-out'}).finished.catch(()=>{})
  }
  ticket.classList.add('done')
}
