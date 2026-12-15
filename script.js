(function(){
  var N=4, board=document.getElementById('board');
  var scoreEl=document.getElementById('score'), bestEl=document.getElementById('best'), scoreBox=document.getElementById('scoreBox');
  var msg=document.getElementById('msg'), msgText=document.getElementById('msgText'), keepBtn=document.getElementById('keep');
  var restartBtn=document.getElementById('restart');
  var grid, score, best=0, won, over, locked=false, armTimer=null;

  try{ best=parseInt(localStorage.getItem('best2048')||'0',10)||0; }catch(e){ best=0; }
  bestEl.textContent=best;

  function place(el,r,c){ el.style.left=(2.5+c*24.375)+'%'; el.style.top=(2.5+r*24.375)+'%'; }
  for(var i=0;i<N*N;i++){ var c=document.createElement('div'); c.className='cell'; place(c,Math.floor(i/N),i%N); board.insertBefore(c,msg); }

  function setVal(el,v){ el.textContent=v; el.dataset.v=v; el.classList.toggle('big',v>2048); }
  function makeTile(r,c,v,isNew){
    var el=document.createElement('div'); el.className='tile'+(isNew?' new':'');
    setVal(el,v); place(el,r,c); board.insertBefore(el,msg);
    return {el:el,v:v,r:r,c:c,m:false};
  }
  function clearTiles(){ var o=board.querySelectorAll('.tile'); for(var i=0;i<o.length;i++) o[i].remove(); }
  function emptyGrid(){ var g=[]; for(var r=0;r<N;r++) g.push(new Array(N).fill(null)); return g; }

  function updScore(gain){
    scoreEl.textContent=score;
    if(score>best){ best=score; bestEl.textContent=best; try{ localStorage.setItem('best2048',String(best)); }catch(e){} }
    if(gain){ var p=document.createElement('div'); p.className='plus'; p.textContent='+'+gain; scoreBox.appendChild(p); setTimeout(function(){p.remove();},700); }
  }
  function disarm(){ clearTimeout(armTimer); restartBtn.classList.remove('warn'); restartBtn.textContent='新しいゲーム'; }

  function reset(){
    disarm(); clearTiles(); grid=emptyGrid(); score=0; won=false; over=false; locked=false;
    updScore(); msg.classList.remove('show'); spawn(); spawn();
  }
  function spawn(){
    var free=[]; for(var r=0;r<N;r++)for(var c=0;c<N;c++) if(!grid[r][c]) free.push([r,c]);
    if(!free.length) return;
    var p=free[Math.floor(Math.random()*free.length)];
    grid[p[0]][p[1]]=makeTile(p[0],p[1],Math.random()<0.9?2:4,true);
  }
  function slot(dir,i,k){
    if(dir==='left') return [i,k];
    if(dir==='right') return [i,N-1-k];
    if(dir==='up') return [k,i];
    return [N-1-k,i];
  }
  function move(dir){
    if(locked||over) return;
    var moved=false, gained=0, removed=[], merged=[];
    for(var i=0;i<N;i++){
      var line=[], out=[], k, p, t;
      for(k=0;k<N;k++){ p=slot(dir,i,k); t=grid[p[0]][p[1]]; if(t) line.push(t); }
      line.forEach(function(t){
        var last=out[out.length-1];
        if(last && last.v===t.v && !last.m){ last.v*=2; last.m=true; gained+=last.v; t.into=last; removed.push(t); }
        else{ t.m=false; out.push(t); }
      });
      for(k=0;k<N;k++){ p=slot(dir,i,k); grid[p[0]][p[1]]=null; }
      out.forEach(function(t,k){
        var p=slot(dir,i,k);
        if(t.r!==p[0]||t.c!==p[1]) moved=true;
        t.r=p[0]; t.c=p[1]; grid[p[0]][p[1]]=t; place(t.el,t.r,t.c);
        if(t.m) merged.push(t);
      });
    }
    removed.forEach(function(t){ t.r=t.into.r; t.c=t.into.c; place(t.el,t.r,t.c); moved=true; });
    if(!moved) return;
    locked=true; score+=gained; updScore(gained);
    setTimeout(function(){
      removed.forEach(function(t){ t.el.remove(); });
      merged.forEach(function(t){
        t.m=false; setVal(t.el,t.v);
        t.el.classList.remove('pop'); void t.el.offsetWidth; t.el.classList.add('pop');
        if(t.v===2048 && !won){ won=true; finish('2048達成！',true); }
      });
      spawn(); locked=false;
      if(!canMove()){ over=true; finish('ゲームオーバー',false); }
    },130);
  }
  function canMove(){
    for(var r=0;r<N;r++)for(var c=0;c<N;c++){
      var t=grid[r][c]; if(!t) return true;
      if(c<N-1 && grid[r][c+1] && grid[r][c+1].v===t.v) return true;
      if(r<N-1 && grid[r+1][c] && grid[r+1][c].v===t.v) return true;
    }
    return false;
  }
  function finish(text,canKeep){ msgText.textContent=text; keepBtn.style.display=canKeep?'':'none'; msg.classList.add('show'); }

  document.addEventListener('keydown',function(e){
    var m={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down',a:'left',d:'right',w:'up',s:'down'};
    var d=m[e.key]; if(!d) return;
    e.preventDefault(); if(msg.classList.contains('show')) return; move(d);
  });
  var sx=0, sy=0, tracking=false;
  function isBtn(e){ return e.target.closest && e.target.closest('button'); }
  document.addEventListener('pointerdown',function(e){ if(isBtn(e)) return; sx=e.clientX; sy=e.clientY; tracking=true; });
  document.addEventListener('pointerup',function(e){
    if(!tracking) return; tracking=false;
    var dx=e.clientX-sx, dy=e.clientY-sy;
    if(Math.max(Math.abs(dx),Math.abs(dy))<24 || msg.classList.contains('show')) return;
    move(Math.abs(dx)>Math.abs(dy)?(dx>0?'right':'left'):(dy>0?'down':'up'));
  });
  document.addEventListener('pointercancel',function(){ tracking=false; });
  document.addEventListener('touchmove',function(e){ e.preventDefault(); },{passive:false});

  restartBtn.onclick=function(){
    if(over||score===0||restartBtn.classList.contains('warn')){ reset(); return; }
    restartBtn.classList.add('warn'); restartBtn.textContent='本当にやり直す？';
    armTimer=setTimeout(disarm,3000);
  };
  document.getElementById('again').onclick=reset;
  keepBtn.onclick=function(){ msg.classList.remove('show'); };
  reset();
})();
