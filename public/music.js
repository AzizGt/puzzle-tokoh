window.gameMusic=(()=>{
 const $=selector=>document.querySelector(selector);
 const panel=$('#music-panel'),audio=$('#background-music'),status=$('#music-status'),play=$('#music-play'),volume=$('#music-volume');
 let wanted=false,preferred=true,ducked=false,generation=0;
 try{
  const saved=Number(localStorage.getItem('taman-music-volume')??20);
  volume.value=String(Number.isFinite(saved)?Math.min(100,Math.max(0,saved)):20);
  preferred=localStorage.getItem('taman-music-enabled')!=='false';
 }catch{}
 const tell=message=>status.textContent=message;
 function remember(){try{localStorage.setItem('taman-music-volume',volume.value);localStorage.setItem('taman-music-enabled',String(preferred));}catch{}}
 function applyVolume(){audio.volume=Number(volume.value)/100*(ducked?.3:1);$('#music-volume-label').textContent=volume.value+'%';}
 function update(){
  const active=!audio.paused&&wanted;
  play.textContent=active?'Jeda musik':'Putar musik';
  document.querySelectorAll('[data-music-toggle]').forEach(button=>{button.setAttribute('aria-expanded',String(!panel.hidden));button.classList.toggle('music-active',active);button.title=active?'Musik latar sedang diputar':'Pengaturan musik latar';});
 }
 async function start(){
  if(document.hidden)return false;
  const revision=++generation;wanted=true;preferred=true;remember();
  try{
   await audio.play();
   if(revision!==generation)return false;
   if(!wanted||document.hidden){audio.pause();return false;}
   tell('Musik diputar di latar. Panel ini boleh ditutup.');update();return true;
  }catch(error){
   if(revision!==generation)return false;
   wanted=false;
   tell(error.name==='NotAllowedError'?'Ketuk Putar musik untuk mengaktifkan suara.':'Musik belum bisa dimuat. Coba muat ulang halaman.');update();return false;
  }
 }
 function pause(clearPreference=true){generation++;wanted=false;audio.pause();if(clearPreference){preferred=false;remember();}tell('Musik dijeda.');update();}
 function showSettings(){panel.hidden=false;update();}
 function bindButtons(){document.querySelectorAll('[data-music-toggle]').forEach(button=>button.onclick=()=>{panel.hidden=!panel.hidden;update();});update();}
 play.onclick=()=>{if(wanted&&!audio.paused)pause();else void start();};
 // Settings can close while the native audio element keeps playing.
 $('#music-close').onclick=()=>{panel.hidden=true;update();};
 volume.oninput=()=>{applyVolume();remember();};
 audio.loop=true;
 audio.addEventListener('play',()=>{if(!wanted||document.hidden)audio.pause();update();});
 audio.addEventListener('pause',update);
 audio.addEventListener('error',()=>{wanted=false;tell('Musik belum bisa dimuat. Coba muat ulang halaman.');update();});
 document.addEventListener('visibilitychange',()=>{if(document.hidden){generation++;audio.pause();update();}else if(wanted)void start();});
 document.addEventListener('keydown',event=>{if(event.key==='Escape'&&!panel.hidden){panel.hidden=true;update();}});
 applyVolume();bindButtons();
 return{
  bindButtons,showSettings,
  startIfEnabled(){return preferred?start():Promise.resolve(false);},
  duck(){ducked=true;applyVolume();},restoreVolume(){ducked=false;applyVolume();},
  stop(){pause(false);ducked=false;applyVolume();try{audio.currentTime=0;}catch{}panel.hidden=true;update();}
 };
})();
