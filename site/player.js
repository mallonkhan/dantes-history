const sound=document.createElement('audio')
sound.preload='none'
const dock=document.createElement('aside')
dock.id='dock'
document.body.append(dock,sound)
const panel=document.createElement('section')
panel.id='player'
panel.setAttribute('aria-label','Podcast player')
panel.innerHTML=`
<div><small></small><strong></strong><output role="status"></output></div>
<div class="transport">
<button aria-label="Previous episode" title="Previous episode">|◀</button>
<button aria-label="Back 15 seconds" title="Back 15 seconds">−15</button>
<button class="mainplay" aria-label="Play">▶</button>
<button aria-label="Forward 30 seconds" title="Forward 30 seconds">+30</button>
<button aria-label="Next episode" title="Next episode">▶|</button>
</div>
<div class="track"><time>0:00</time><input type="range" aria-label="Playback position" min="0" max="1" value="0" step="1" disabled><time>–:––</time></div>
<select aria-label="Playback speed">${[0.75,1,1.25,1.5,1.75,2].map(n=>'<option value="'+n+'" '+(n===1?'selected':'')+'>'+n+'×</option>').join('')}</select>`
const [prev,back,play,forward,next]=panel.querySelectorAll('button')
const [elapsed,total]=panel.querySelectorAll('time')
const slider=panel.querySelector('input'),rate=panel.querySelector('select'),notice=panel.querySelector('output')
let current
function clock(t){return Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')}
function progress(){
const ready=Number.isFinite(sound.duration)&&sound.duration>0
slider.disabled=back.disabled=forward.disabled=!ready
slider.max=ready?Math.ceil(sound.duration):1
slider.value=sound.currentTime
elapsed.textContent=clock(sound.currentTime)
total.textContent=ready?clock(sound.duration):'–:––'
slider.setAttribute('aria-valuetext',elapsed.textContent+' of '+total.textContent)
}
function state(){
play.textContent=sound.paused?'▶':'Ⅱ'
play.title=sound.paused?'Play':'Pause'
play.setAttribute('aria-label',play.title)
}
function choose(item){
if(!item||current===item)return
sound.pause()
current=item
sound.src=item.audio
sound.defaultPlaybackRate=sound.playbackRate=Number(rate.value)
notice.textContent=''
panel.querySelector('small').textContent=item.label
panel.querySelector('strong').textContent=item.title
prev.disabled=item===archive[0]
next.disabled=item===archive.at(-1)
progress();state()
}
function placePlayer(item){
if(item){
choose(item)
modal.insertBefore(panel,article)
}else dock.append(panel)
}
function step(direction){
const item=archive[archive.indexOf(current)+direction]
if(modal.open)location.hash=item.n
else choose(item)
}
prev.onclick=()=>step(-1)
next.onclick=()=>step(1)
back.onclick=()=>sound.currentTime=Math.max(0,sound.currentTime-15)
forward.onclick=()=>sound.currentTime=Math.min(sound.duration,sound.currentTime+30)
slider.oninput=()=>sound.currentTime=Number(slider.value)
rate.onchange=()=>sound.playbackRate=Number(rate.value)
play.onclick=async()=>{
if(!sound.paused){sound.pause();return}
const selected=current
if(sound.error)sound.load()
notice.textContent='Loading…'
try{await sound.play()}catch(err){
if(selected===current&&err.name!=='AbortError')notice.textContent='Unable to play. Press Play to retry.'
}
}
sound.onplay=state
sound.onpause=()=>{state();notice.textContent=''}
sound.onplaying=()=>{state();notice.textContent=''}
sound.onwaiting=()=>{if(!sound.paused)notice.textContent='Buffering…'}
sound.onerror=()=>{notice.textContent='Audio unavailable. Press Play to retry.';state()}
sound.ontimeupdate=sound.ondurationchange=sound.onloadedmetadata=progress
sound.onended=()=>{state();notice.textContent='Episode finished'}
dock.append(panel)
choose(archive.at(-1))
onhashchange=route
route()

