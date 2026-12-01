window.gameMusic=(()=>{
 const VIDEO='Zo1nt_j0NBo';
 const panel=document.querySelector('#music-panel'),status=document.querySelector('#music-status'),play=document.querySelector('#music-play'),volume=document.querySelector('#music-volume');
 let player=null,ready=false,wanted=false,playing=false,loading=false,timer=null;
 const tell=text=>{status.textContent=text;};
 function update(){play.textContent=playing?'Jeda musik':wanted?'Batalkan pemuatan':'Putar musik';document.querySelectorAll('[data-music-toggle]').forEach(button=>{button.setAttribute('aria-expanded',String(!panel.hidden));button.classList.toggle('music-active',playing);button.title=playing?'Musik sedang diputar':'Musik Sang Surya';});}
 function pause(){wanted=false;playing=false;if(ready)player.pauseVideo();update();tell('Musik dijeda. Ketuk Putar musik untuk melanjutkan.');}
 function fail(message){wanted=false;playing=false;loading=false;clearTimeout(timer);tell(message);update();}
 function createPlayer(){
  if(player||!window.YT?.Player)return;
  player=new window.YT.Player('music-video',{host:'https://www.youtube-nocookie.com',width:'100%',height:200,videoId:VIDEO,playerVars:{playsinline:1,controls:1,rel:0,loop:1,playlist:VIDEO,origin:location.origin},events:{
   onReady:event=>{ready=true;loading=false;clearTimeout(timer);event.target.setVolume(Number(volume.value));const iframe=event.target.getIframe();iframe.setAttribute('title','Mars Muhammadiyah — Sang Surya, UMM 2017');iframe.setAttribute('referrerpolicy','strict-origin-when-cross-origin');if(wanted&&!panel.hidden&&!document.hidden)event.target.playVideo();else tell('Ketuk Putar musik untuk memulai.');update();},
   onStateChange:event=>{playing=event.data===1;if(playing&&(panel.hidden||document.hidden)){pause();return;}if(playing){wanted=true;tell('Sang Surya sedang diputar. Selamat bermain!');}else if(event.data===2){wanted=false;tell('Musik dijeda.');}else if(event.data===3)tell('Menyiapkan musik…');update();},
   onAutoplayBlocked:()=>fail('Ketuk tombol putar pada video YouTube untuk memulai musik.'),
   onError:()=>fail('Video belum bisa diputar di sini. Coba lagi atau buka tautan YouTube.')
  }});
 }
 function ensure(){
  if(ready){player.playVideo();return;}
  if(loading)return;loading=true;tell('Menghubungkan ke YouTube…');
  timer=setTimeout(()=>fail('YouTube belum terhubung. Periksa internet lalu ketuk Putar musik.'),15000);
  if(window.YT?.Player){createPlayer();return;}
  window.onYouTubeIframeAPIReady=createPlayer;
  if(!document.querySelector('#youtube-player-api')){const script=document.createElement('script');script.id='youtube-player-api';script.src='https://www.youtube.com/iframe_api';script.onerror=()=>{script.remove();fail('YouTube belum terhubung. Periksa koneksi internet.');};document.head.appendChild(script);}
 }
 function start(){wanted=true;ensure();update();}
 function toggle(){if(panel.hidden){panel.hidden=false;start();panel.scrollIntoView({behavior:'smooth',block:'start'});}else{pause();panel.hidden=true;}update();}
 function bindButtons(){document.querySelectorAll('[data-music-toggle]').forEach(button=>button.onclick=toggle);update();}
 play.onclick=()=>{if(playing||wanted)pause();else start();};
 document.querySelector('#music-close').onclick=()=>{pause();panel.hidden=true;update();};
 volume.oninput=()=>{if(ready)player.setVolume(Number(volume.value));document.querySelector('#music-volume-label').textContent=volume.value+'%';};
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&(playing||wanted))pause();});
 bindButtons();
 return{bindButtons,stop(){pause();panel.hidden=true;update();}};
})();
