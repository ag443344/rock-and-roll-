import { useState, useEffect, useRef } from 'react';
import { searchTrack } from './deezer';
import { SONGS, shuffle } from './songs';
import H2H from './H2H';

var GH='#00ff87',PH='#ff2d78',YH='#ffd000',BH='#a855f7',BL='#38bdf8';

var DIFF = {
  easy:   {choices:2,timer:45,hintCost:0,label:'Easy',desc:'2 choices \u00B7 45s',icon:'\u{1F60E}',mult:0.5},
  medium: {choices:4,timer:30,hintCost:100,label:'Medium',desc:'4 choices \u00B7 30s',icon:'\u{1F3B8}',mult:1.0},
  hard:   {choices:6,timer:15,hintCost:999,label:'Hard',desc:'6 choices \u00B7 15s \u00B7 no hints',icon:'\u{1F525}',mult:2.0},
};

function Card({children,style}){
  return <div style={{background:'rgba(255,255,255,0.03)',backdropFilter:'blur(40px)',borderRadius:24,border:'1px solid rgba(255,255,255,0.06)',padding:'36px 32px',maxWidth:520,width:'100%',boxShadow:'0 0 80px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.05)',animation:'slideUp 0.4s ease',...style}}>{children}</div>
}
function Btn({children,onClick,color,glow,disabled,style}){
  var bg=color||GH;
  return <button onClick={onClick} disabled={disabled} style={{background:bg,color:bg===GH?'#0a0a0f':'#fff',border:'none',borderRadius:14,padding:'14px 28px',fontSize:15,fontWeight:700,fontFamily:'var(--font)',cursor:disabled?'default':'pointer',opacity:disabled?0.3:1,transition:'all 0.25s',boxShadow:glow?'0 0 20px '+bg+'40, 0 4px 12px rgba(0,0,0,0.3)':'0 4px 12px rgba(0,0,0,0.3)',letterSpacing:'0.02em',...style}}>{children}</button>
}
function Tag({children,active,onClick,color}){
  return <button onClick={onClick} style={{background:active?(color||GH)+'18':'rgba(255,255,255,0.03)',border:active?'1.5px solid '+(color||GH)+'60':'1.5px solid rgba(255,255,255,0.06)',borderRadius:10,padding:'9px 16px',color:active?(color||GH):'rgba(255,255,255,0.4)',fontSize:13,fontWeight:active?700:500,fontFamily:'var(--font)',cursor:'pointer',transition:'all 0.2s'}}>{children}</button>
}
function VinylPlayer({playing,onClick,albumArt,answered,size}){
  var sz=size||140;
  return <div style={{position:'relative',display:'inline-block',width:sz,height:sz}}>
    <div style={{width:sz,height:sz,borderRadius:'50%',background:albumArt?'none':'conic-gradient(from 0deg, #1a1a2e, #16213e, #0f3460, #1a1a2e)',border:'3px solid rgba(255,255,255,0.08)',animation:playing?'vinylSpin 3s linear infinite':'none',display:'flex',alignItems:'center',justifyContent:'center',overflow:'hidden',boxShadow:playing?'0 0 40px rgba(0,255,135,0.15)':'0 8px 32px rgba(0,0,0,0.5)',transition:'box-shadow 0.4s'}}>
      {albumArt&&<img src={albumArt} alt="" style={{width:'100%',height:'100%',objectFit:'cover',filter:answered?'blur(0) brightness(0.85)':'blur(18px) brightness(0.35)',transition:'filter 0.8s ease'}}/>}
      <div style={{position:'absolute',width:sz*0.22,height:sz*0.22,borderRadius:'50%',background:playing?GH:'#0a0a0f',border:'2px solid rgba(255,255,255,0.1)',transition:'background 0.3s',boxShadow:playing?'0 0 16px rgba(0,255,135,0.4)':'none'}}/>
    </div>
    {!answered&&<button onClick={onClick} style={{position:'absolute',top:'50%',left:'50%',transform:'translate(-50%,-50%)',width:sz*0.38,height:sz*0.38,borderRadius:'50%',background:playing?'rgba(0,0,0,0.5)':'rgba(0,255,135,0.9)',border:playing?'2px solid rgba(0,255,135,0.4)':'none',color:playing?GH:'#0a0a0f',fontSize:sz*0.14,cursor:'pointer',display:'flex',alignItems:'center',justifyContent:'center',boxShadow:playing?'none':'0 0 30px rgba(0,255,135,0.3)',transition:'all 0.3s',animation:playing?'none':'ripple 2s ease infinite'}}>{playing?'\u23F8':'\u25B6'}</button>}
  </div>
}
function ProgressBar({value,max,color}){var p=max>0?(value/max)*100:0;return <div style={{height:3,background:'rgba(255,255,255,0.06)',borderRadius:4,overflow:'hidden'}}><div style={{height:'100%',width:p+'%',background:color||GH,transition:'width 0.5s ease',borderRadius:4}}/></div>}

function getLeaderboard(){try{return JSON.parse(localStorage.getItem('rr_lb')||'[]')}catch(e){return[]}}
function saveToLB(name,score,diff,rounds,md){var lb=getLeaderboard();lb.push({name:name,score:score,diff:diff,rounds:rounds,mode:md,date:new Date().toLocaleDateString()});lb.sort(function(a,b){return b.score-a.score});localStorage.setItem('rr_lb',JSON.stringify(lb.slice(0,20)))}
function normalize(s){return s.toLowerCase().replace(/[^a-z0-9 ]/g,'').replace(/\s+/g,' ').trim()}
function checkTypedAnswer(typed,correct){var t=normalize(typed),c=normalize(correct);if(!t)return false;if(t===c)return true;if(c.includes(t)&&t.length>c.length*0.5)return true;var d=lev(t,c);if(d<=2&&c.length>4)return true;if(d<=1)return true;var c2=c.replace(/^the /,''),t2=t.replace(/^the /,'');if(t2===c2)return true;if(lev(t2,c2)<=2&&c2.length>4)return true;return false}
function lev(a,b){var m=a.length,n=b.length,d=[];for(var i=0;i<=m;i++)d[i]=[i];for(var j=0;j<=n;j++)d[0][j]=j;for(var i=1;i<=m;i++)for(var j=1;j<=n;j++)d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(a[i-1]===b[j-1]?0:1));return d[m][n]}

export default function App(){
  var [screen,setScreen]=useState('menu');
  var [gameSongs,setGameSongs]=useState([]);
  var [idx,setIdx]=useState(0);
  var [score,setScore]=useState(0);
  var [streak,setStreak]=useState(0);
  var [best,setBest]=useState(0);
  var [rounds,setRounds]=useState(10);
  var [diff,setDiff]=useState('medium');
  var [mode,setMode]=useState('multi');
  var [options,setOptions]=useState([]);
  var [deezerTrack,setDeezerTrack]=useState(null);
  var [loading,setLoading]=useState(false);
  var [lyricHint,setLyricHint]=useState(false);
  var [yearHint,setYearHint]=useState(false);
  var [lyricUsed,setLyricUsed]=useState(false);
  var [yearUsed,setYearUsed]=useState(false);
  var [playing,setPlaying]=useState(false);
  var [playCount,setPlayCount]=useState(0);
  var [result,setResult]=useState(null);
  var [hover,setHover]=useState(-1);
  var [timeLeft,setTimeLeft]=useState(30);
  var [answered,setAnswered]=useState(false);
  var [chosen,setChosen]=useState(-1);
  var [showLB,setShowLB]=useState(false);
  var [playerName,setPlayerName]=useState('');
  var [saved,setSaved]=useState(false);
  var [correct,setCorrect]=useState(0);
  var [typed,setTyped]=useState('');
  var audioRef=useRef(null);
  var timerRef=useRef(null);
  var inputRef=useRef(null);
  var song=gameSongs[idx];
  var cfg=DIFF[diff];

  useEffect(function(){return function(){
    if(audioRef.current)audioRef.current.pause();
    if(timerRef.current)clearInterval(timerRef.current);
  }},[]);

  var makeOptions=function(c,n){var wrong=shuffle(SONGS.filter(function(s){return s.title!==c.title})).slice(0,n-1);return shuffle([{title:c.title,artist:c.artist,correct:true}].concat(wrong.map(function(s){return{title:s.title,artist:s.artist,correct:false}})))};

  var loadRound=async function(songs,i){
    setLoading(true);setResult(null);setAnswered(false);setChosen(-1);setLyricHint(false);setYearHint(false);setLyricUsed(false);setYearUsed(false);setPlayCount(0);setPlaying(false);setTimeLeft(cfg.timer);setDeezerTrack(null);setTyped('');
    if(audioRef.current){audioRef.current.pause();audioRef.current=null}
    if(timerRef.current){clearInterval(timerRef.current);timerRef.current=null}
    var s=songs[i];if(mode==='multi')setOptions(makeOptions(s,cfg.choices));
    try{var track=await searchTrack(s.query);if(track&&track.previewUrl)setDeezerTrack(track)}catch(e){}
    setLoading(false);setTimeout(function(){if(inputRef.current)inputRef.current.focus()},100);
  };

  var startGame=async function(){var sel=shuffle(SONGS).slice(0,rounds);setGameSongs(sel);setIdx(0);setScore(0);setStreak(0);setBest(0);setCorrect(0);setSaved(false);setScreen('play');await loadRound(sel,0)};

  var playAudio=function(){
    if(playing||!deezerTrack||!deezerTrack.previewUrl)return;
    setPlaying(true);setPlayCount(function(c){return c+1});
    if(!audioRef.current)audioRef.current=new Audio();
    audioRef.current.src=deezerTrack.previewUrl;audioRef.current.volume=0.6;
    audioRef.current.play().catch(function(){});
    audioRef.current.onended=function(){setPlaying(false);if(timerRef.current)clearInterval(timerRef.current)};
    setTimeLeft(cfg.timer);if(timerRef.current)clearInterval(timerRef.current);
    timerRef.current=setInterval(function(){setTimeLeft(function(prev){if(prev<=1){clearInterval(timerRef.current);if(audioRef.current)audioRef.current.pause();setPlaying(false);setAnswered(true);setResult({correct:false,timeout:true,points:0});setStreak(0);return 0}return prev-1})},1000);
  };
  var stopAudio=function(){if(audioRef.current)audioRef.current.pause();if(timerRef.current)clearInterval(timerRef.current);setPlaying(false)};

  var scoreAnswer=function(ok){var tb=Math.floor(timeLeft*10*cfg.mult);var pen=(lyricUsed?cfg.hintCost:0)+(yearUsed?Math.floor(cfg.hintCost/2):0);var tm=mode==='type'?1.5:1;var pts=ok?Math.max(50,Math.floor((300+tb-pen)*cfg.mult*tm)):0;if(ok){setScore(function(p){return p+pts});setStreak(function(p){var n=p+1;setBest(function(b){return Math.max(b,n)});return n});setCorrect(function(c){return c+1})}else{setStreak(0)}return pts};
  var handleGuess=function(opt,i){if(answered)return;stopAudio();setAnswered(true);setChosen(i);var pts=scoreAnswer(opt.correct);setResult({correct:opt.correct,points:pts})};
  var handleTypeSubmit=function(){if(answered||!typed.trim())return;stopAudio();setAnswered(true);var ok=checkTypedAnswer(typed,song.title);var pts=scoreAnswer(ok);setResult({correct:ok,points:pts})};
  var handleSkip=function(){if(answered)return;stopAudio();setAnswered(true);setResult({correct:false,points:0,skipped:true});setStreak(0)};
  var nextRound=function(){var n=idx+1;if(n>=gameSongs.length){setScreen('over');return}setIdx(n);loadRound(gameSongs,n)};

  var wrap={minHeight:'100vh',display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',padding:20};
  var inp={width:'100%',padding:'14px 18px',borderRadius:14,border:'1px solid rgba(255,255,255,0.08)',background:'rgba(255,255,255,0.04)',color:'#fff',fontSize:15,fontFamily:'var(--font)',outline:'none',boxSizing:'border-box'};

  if(screen==='h2h') return <H2H onBack={function(){setScreen('menu')}}/>;

  // ═══════════ MENU ═══════════
  if(screen==='menu') return(
    <div style={wrap}><Card>
      <div style={{textAlign:'center',marginBottom:28}}>
        <div style={{fontSize:14,letterSpacing:6,textTransform:'uppercase',color:'rgba(255,255,255,0.2)',fontWeight:700,fontFamily:'var(--mono)',marginBottom:10}}>Name That Tune</div>
        <h1 style={{fontSize:38,fontWeight:900,letterSpacing:'-0.02em',lineHeight:1}}>
          <span style={{background:'linear-gradient(135deg,'+GH+','+BL+')',WebkitBackgroundClip:'text',WebkitTextFillColor:'transparent'}}>Rock</span>
          <span style={{color:'rgba(255,255,255,0.15)',margin:'0 8px',fontWeight:300}}>&</span>
          <span style={{background:'linear-gradient(135deg,'+PH+','+YH+')',WebkitBackgroundClip:'text',WebkitTextFillColor:'transparent'}}>Rewind</span>
        </h1>
        <p style={{color:'rgba(255,255,255,0.25)',fontSize:13,marginTop:8,fontFamily:'var(--mono)'}}>{SONGS.length} songs {'\u00B7'} 6 decades {'\u00B7'} real audio</p>
      </div>

      <div style={{marginBottom:18}}>
        <p style={{fontSize:11,color:'rgba(255,255,255,0.2)',marginBottom:8,textTransform:'uppercase',letterSpacing:2,fontFamily:'var(--mono)'}}>Game Mode</p>
        <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:8}}>
          <Tag active={mode==='multi'} onClick={function(){setMode('multi')}} color={GH}>{'\u{1F3AF}'} Multiple Choice</Tag>
          <Tag active={mode==='type'} onClick={function(){setMode('type')}} color={BH}>{'\u2328\uFE0F'} Type Answer</Tag>
        </div>
      </div>

      <div style={{marginBottom:18}}>
        <p style={{fontSize:11,color:'rgba(255,255,255,0.2)',marginBottom:8,textTransform:'uppercase',letterSpacing:2,fontFamily:'var(--mono)'}}>Difficulty</p>
        <div style={{display:'grid',gridTemplateColumns:'1fr 1fr 1fr',gap:6}}>
          {Object.keys(DIFF).map(function(k){var d=DIFF[k];return(
            <button key={k} onClick={function(){setDiff(k)}} style={{background:diff===k?'rgba(255,255,255,0.06)':'transparent',border:diff===k?'1.5px solid rgba(255,255,255,0.15)':'1.5px solid rgba(255,255,255,0.04)',borderRadius:12,padding:'12px 6px',cursor:'pointer',textAlign:'center',transition:'all 0.2s'}}>
              <div style={{fontSize:18}}>{d.icon}</div>
              <div style={{fontSize:13,fontWeight:diff===k?700:500,color:diff===k?'#fff':'rgba(255,255,255,0.4)',marginTop:3}}>{d.label}</div>
              <div style={{fontSize:10,color:'rgba(255,255,255,0.2)',marginTop:2,fontFamily:'var(--mono)'}}>{d.desc}</div>
            </button>
          )})}
        </div>
      </div>

      <div style={{marginBottom:22}}>
        <p style={{fontSize:11,color:'rgba(255,255,255,0.2)',marginBottom:8,textTransform:'uppercase',letterSpacing:2,fontFamily:'var(--mono)'}}>Rounds</p>
        <div style={{display:'flex',gap:6}}>
          {[5,10,15,20,30].map(function(n){return(
            <button key={n} onClick={function(){setRounds(n)}} style={{flex:1,padding:'10px 0',borderRadius:10,background:rounds===n?GH:'rgba(255,255,255,0.03)',color:rounds===n?'#0a0a0f':'rgba(255,255,255,0.3)',border:rounds===n?'none':'1px solid rgba(255,255,255,0.06)',fontSize:14,fontWeight:rounds===n?800:500,cursor:'pointer',fontFamily:'var(--mono)',transition:'all 0.2s'}}>{n}</button>
          )})}
        </div>
      </div>

      <Btn onClick={startGame} glow style={{width:'100%',fontSize:17,padding:16,borderRadius:16}}>Start Game</Btn>
      <Btn onClick={function(){setScreen('h2h')}} color={BH} glow style={{width:'100%',fontSize:15,padding:14,borderRadius:16,marginTop:10}}>{'\u2694\uFE0F'} Head to Head</Btn>

      <div style={{textAlign:'center',marginTop:16}}>
        <button onClick={function(){setShowLB(!showLB)}} style={{background:'none',border:'none',color:'rgba(255,255,255,0.25)',cursor:'pointer',fontSize:12,fontFamily:'var(--mono)',letterSpacing:1}}>{showLB?'HIDE':'LEADERBOARD'}</button>
      </div>
      {showLB&&(function(){var lb=getLeaderboard();return <div style={{marginTop:14,animation:'fadeIn 0.3s ease'}}>
        {lb.length===0?<p style={{textAlign:'center',color:'rgba(255,255,255,0.2)',fontSize:12}}>No scores yet</p>:
        <div style={{maxHeight:200,overflowY:'auto'}}>
          {lb.slice(0,10).map(function(e,i){
            var medal=i===0?'\u{1F947}':i===1?'\u{1F948}':i===2?'\u{1F949}':''+(i+1);
            return <div key={i} style={{display:'flex',justifyContent:'space-between',alignItems:'center',padding:'7px 10px',borderRadius:8,marginBottom:2,background:i<3?'rgba(255,208,0,0.03)':'transparent'}}>
              <span style={{fontSize:12,fontFamily:'var(--mono)'}}><span style={{marginRight:6}}>{medal}</span>{e.name||'Anon'}</span>
              <span style={{fontSize:12,fontWeight:700,color:YH,fontFamily:'var(--mono)'}}>{e.score}</span>
            </div>
          })}
        </div>}
      </div>})()}
    </Card></div>
  );

  // ═══════════ PLAY ═══════════
  if(screen==='play'){
    return(
    <div style={wrap}><Card>
      <ProgressBar value={idx} max={gameSongs.length} color={'linear-gradient(90deg,'+GH+','+BL+')'}/>
      <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginTop:12,marginBottom:18}}>
        <div style={{fontSize:11,color:'rgba(255,255,255,0.25)',fontFamily:'var(--mono)'}}><span style={{color:'rgba(255,255,255,0.5)',fontWeight:700}}>{idx+1}</span>/{gameSongs.length}</div>
        <div style={{fontSize:16,fontWeight:800,color:YH,fontFamily:'var(--mono)',textShadow:'0 0 20px rgba(255,208,0,0.3)'}}>{score}</div>
        <div style={{fontSize:12,color:streak>=3?PH:'rgba(255,255,255,0.25)',fontFamily:'var(--mono)',fontWeight:streak>=3?700:400}}>{streak>=3?'\u{1F525} ':''}x{streak}</div>
      </div>

      {loading?(
        <div style={{textAlign:'center',padding:'48px 0',animation:'fadeIn 0.3s ease'}}>
          <VinylPlayer playing={true} size={100}/>
          <p style={{color:'rgba(255,255,255,0.2)',marginTop:16,fontSize:12,fontFamily:'var(--mono)'}}>LOADING TRACK</p>
        </div>
      ):(<>
        <div style={{textAlign:'center',marginBottom:20}}>
          <VinylPlayer playing={playing} onClick={playing?stopAudio:playAudio} albumArt={deezerTrack?deezerTrack.albumArt:null} answered={answered} size={140}/>
          {playing&&!answered&&(
            <div style={{marginTop:10,maxWidth:160,margin:'10px auto 0'}}>
              <div style={{height:3,background:'rgba(255,255,255,0.06)',borderRadius:4,overflow:'hidden'}}>
                <div style={{height:'100%',width:(timeLeft/cfg.timer*100)+'%',background:timeLeft>cfg.timer*0.33?GH:PH,transition:'width 1s linear',borderRadius:4}}/>
              </div>
              <p style={{fontSize:11,color:timeLeft>cfg.timer*0.33?GH:PH,marginTop:4,fontFamily:'var(--mono)',fontWeight:700}}>{timeLeft}s</p>
            </div>
          )}
          {!answered&&<p style={{fontSize:10,color:'rgba(255,255,255,0.15)',marginTop:8,fontFamily:'var(--mono)',letterSpacing:1}}>{mode==='type'?'TYPE THE SONG TITLE':'PICK THE CORRECT SONG'}</p>}
        </div>

        {diff!=='hard'&&!answered&&(
          <div style={{display:'flex',gap:6,justifyContent:'center',marginBottom:14}}>
            <button onClick={function(){setLyricHint(true);setLyricUsed(true)}} disabled={lyricHint} style={{background:lyricHint?'rgba(255,208,0,0.08)':'rgba(255,255,255,0.03)',border:'1px solid '+(lyricHint?'rgba(255,208,0,0.2)':'rgba(255,255,255,0.06)'),borderRadius:10,padding:'6px 14px',fontSize:11,color:lyricHint?YH:'rgba(255,255,255,0.3)',cursor:lyricHint?'default':'pointer',fontFamily:'var(--font)',transition:'all 0.2s'}}>{'\u{1F4A1}'} Hint{!lyricHint&&cfg.hintCost>0?' (-'+cfg.hintCost+')':''}</button>
            <button onClick={function(){setYearHint(true);setYearUsed(true)}} disabled={yearHint} style={{background:yearHint?'rgba(56,189,248,0.08)':'rgba(255,255,255,0.03)',border:'1px solid '+(yearHint?'rgba(56,189,248,0.2)':'rgba(255,255,255,0.06)'),borderRadius:10,padding:'6px 14px',fontSize:11,color:yearHint?'#38bdf8':'rgba(255,255,255,0.3)',cursor:yearHint?'default':'pointer',fontFamily:'var(--font)',transition:'all 0.2s'}}>{'\u{1F4C5}'} Year{!yearHint&&cfg.hintCost>0?' (-'+Math.floor(cfg.hintCost/2)+')':''}</button>
          </div>
        )}
        {lyricHint&&song&&<div style={{textAlign:'center',padding:'8px 16px',background:'rgba(255,208,0,0.04)',border:'1px solid rgba(255,208,0,0.1)',borderRadius:12,marginBottom:10,fontSize:14,color:YH,fontStyle:'italic',fontWeight:300}}>{'"'+song.hint+'"'}</div>}
        {yearHint&&song&&<div style={{textAlign:'center',fontSize:12,color:'rgba(255,255,255,0.3)',marginBottom:10,fontFamily:'var(--mono)'}}>RELEASED <span style={{color:'#fff',fontWeight:700}}>{song.year}</span></div>}

        {/* MULTI MODE OPTIONS */}
        {mode==='multi'&&<div>
          {options.map(function(opt,i){
            var isChosen=chosen===i;var isOk=opt.correct;var bg,bdr,op=1;
            if(!answered){bg=hover===i?'rgba(255,255,255,0.06)':'rgba(255,255,255,0.02)';bdr=hover===i?'rgba(255,255,255,0.15)':'rgba(255,255,255,0.05)'}
            else{if(isOk){bg='rgba(0,255,135,0.08)';bdr=GH+'50'}else if(isChosen){bg='rgba(255,45,120,0.08)';bdr=PH+'50'}else{bg='rgba(255,255,255,0.01)';bdr='rgba(255,255,255,0.03)';op=0.25}}
            return <button key={i} onClick={function(){handleGuess(opt,i)}} onMouseEnter={function(){if(!answered)setHover(i)}} onMouseLeave={function(){setHover(-1)}} disabled={answered}
              style={{width:'100%',padding:'13px 16px',borderRadius:14,display:'flex',alignItems:'center',gap:10,border:'1px solid '+bdr,background:bg,color:'#fff',fontSize:14,cursor:answered?'default':'pointer',textAlign:'left',marginBottom:6,transition:'all 0.25s',opacity:op,fontFamily:'var(--font)'}}>
              {answered&&isOk&&<span style={{color:GH,fontSize:15,fontWeight:700,flexShrink:0}}>{'\u2713'}</span>}
              {answered&&isChosen&&!isOk&&<span style={{color:PH,fontSize:15,fontWeight:700,flexShrink:0}}>{'\u2717'}</span>}
              <span style={{fontWeight:600}}>{opt.title}</span>
            </button>
          })}
        </div>}

        {/* TYPE MODE */}
        {mode==='type'&&!answered&&(
          <div style={{animation:'slideUp 0.3s ease'}}>
            <div style={{display:'flex',gap:8}}>
              <input ref={inputRef} value={typed} onChange={function(e){setTyped(e.target.value)}} onKeyDown={function(e){if(e.key==='Enter')handleTypeSubmit()}} placeholder="Song title..." style={{...inp,flex:1,borderColor:typed?'rgba(0,255,135,0.2)':'rgba(255,255,255,0.08)'}}/>
              <Btn onClick={handleTypeSubmit} disabled={!typed.trim()} glow style={{padding:'14px 24px',borderRadius:14}}>Go</Btn>
            </div>
            <div style={{textAlign:'center',marginTop:10}}>
              <button onClick={handleSkip} style={{background:'none',border:'none',color:'rgba(255,255,255,0.2)',cursor:'pointer',fontSize:11,fontFamily:'var(--mono)',letterSpacing:1}}>SKIP</button>
            </div>
          </div>
        )}
        {mode==='type'&&answered&&(
          <div style={{padding:'14px 18px',borderRadius:14,background:result&&result.correct?'rgba(0,255,135,0.05)':'rgba(255,45,120,0.05)',border:'1px solid '+(result&&result.correct?GH+'30':PH+'30'),animation:'slideUp 0.3s ease'}}>
            {typed.trim()&&<p style={{fontSize:12,color:'rgba(255,255,255,0.3)',marginBottom:4,fontFamily:'var(--mono)'}}>Your answer: <span style={{color:'rgba(255,255,255,0.6)'}}>{typed}</span></p>}
            <p style={{fontSize:16,fontWeight:700,color:result&&result.correct?GH:PH}}>{result&&result.correct?'\u2713 Correct!':(result&&result.skipped?'Skipped':'\u2717 Not quite')}</p>
          </div>
        )}

        {/* POST-ANSWER REVEAL */}
        {answered&&result&&(
          <div style={{textAlign:'center',marginTop:16,animation:'slideUp 0.3s ease'}}>
            {result.correct&&<p style={{fontSize:18,fontWeight:800,color:GH,fontFamily:'var(--mono)',textShadow:'0 0 20px rgba(0,255,135,0.3)'}}>+{result.points}</p>}
            {result.timeout&&<p style={{fontSize:15,fontWeight:700,color:YH}}>{'\u23F0'} Time is up!</p>}
            {song&&<div style={{marginTop:10,padding:'12px 16px',background:'rgba(255,255,255,0.03)',borderRadius:14,border:'1px solid rgba(255,255,255,0.05)'}}>
              {deezerTrack&&deezerTrack.albumArtSmall&&<img src={deezerTrack.albumArtSmall} alt="" style={{width:64,height:64,borderRadius:10,marginBottom:8,boxShadow:'0 4px 16px rgba(0,0,0,0.4)'}}/>}
              <p style={{fontSize:17,fontWeight:700}}>{song.title}</p>
              <p style={{fontSize:12,color:'rgba(255,255,255,0.35)',marginTop:3}}>{song.artist} {'\u00B7'} {song.year}</p>
            </div>}
            {streak>=3&&<p style={{color:PH,fontSize:13,fontWeight:700,marginTop:8,animation:'glow 1.5s ease infinite'}}>{'\u{1F525}'} {streak} streak!</p>}
            <Btn onClick={nextRound} glow style={{marginTop:16,width:'100%',padding:14,borderRadius:14}}>{idx+1>=gameSongs.length?'See Results':'Next \u2192'}</Btn>
          </div>
        )}
      </>)}
    </Card></div>
  )}

  // ═══════════ GAME OVER ═══════════
  if(screen==='over'){
    var max=gameSongs.length*Math.floor(600*cfg.mult*(mode==='type'?1.5:1));
    var pctS=max>0?Math.round((score/max)*100):0;
    var grade,emoji,gc;
    if(pctS>=90){grade='Rock Legend';emoji='\u{1F3C6}';gc=YH}
    else if(pctS>=70){grade='Guitar Hero';emoji='\u{1F3B8}';gc=GH}
    else if(pctS>=50){grade='Rising Star';emoji='\u{1F3B5}';gc=BH}
    else if(pctS>=30){grade='Karaoke Kid';emoji='\u{1F3A4}';gc=BL}
    else{grade='Keep Listening!';emoji='\u{1F4FB}';gc='rgba(255,255,255,0.4)'}

    return(
      <div style={wrap}><Card>
        <div style={{textAlign:'center'}}>
          <div style={{fontSize:56,animation:'float 2s ease infinite'}}>{emoji}</div>
          <h1 style={{marginTop:8,fontSize:28,fontWeight:900,color:gc,letterSpacing:'-0.02em'}}>{grade}</h1>
          <p style={{color:'rgba(255,255,255,0.2)',fontSize:11,marginTop:4,fontFamily:'var(--mono)',letterSpacing:1}}>{cfg.label.toUpperCase()} {'\u00B7'} {mode==='type'?'TYPE':'MULTI'} {'\u00B7'} {pctS}%</p>

          <div style={{margin:'22px 0',display:'grid',gridTemplateColumns:'1fr 1fr 1fr',gap:8}}>
            {[{v:score,l:'SCORE',c:YH},{v:correct+'/'+gameSongs.length,l:'CORRECT',c:GH},{v:best,l:'STREAK',c:PH}].map(function(s,i){
              return <div key={i} style={{padding:'14px 8px',background:'rgba(255,255,255,0.03)',borderRadius:14,border:'1px solid rgba(255,255,255,0.05)'}}>
                <div style={{fontSize:24,fontWeight:900,color:s.c,fontFamily:'var(--mono)',textShadow:'0 0 15px '+s.c+'40'}}>{s.v}</div>
                <div style={{fontSize:9,color:'rgba(255,255,255,0.2)',marginTop:4,letterSpacing:2,fontFamily:'var(--mono)'}}>{s.l}</div>
              </div>
            })}
          </div>

          {!saved&&(
            <div style={{marginBottom:16,display:'flex',gap:8}}>
              <input value={playerName} onChange={function(e){setPlayerName(e.target.value)}} onKeyDown={function(e){if(e.key==='Enter'&&playerName.trim()){saveToLB(playerName.trim(),score,cfg.label,gameSongs.length,mode);setSaved(true)}}} placeholder="Your name..." style={{...inp,flex:1}}/>
              <Btn onClick={function(){if(playerName.trim()){saveToLB(playerName.trim(),score,cfg.label,gameSongs.length,mode);setSaved(true)}}} disabled={!playerName.trim()} glow style={{padding:'14px 20px',borderRadius:14}}>Save</Btn>
            </div>
          )}
          {saved&&<p style={{color:GH,fontSize:13,marginBottom:14,fontFamily:'var(--mono)'}}>{'\u2713'} Saved!</p>}

          <div style={{display:'flex',gap:8}}>
            <Btn onClick={startGame} glow style={{flex:1}}>Play Again</Btn>
            <Btn onClick={function(){setScreen('menu')}} color="rgba(255,255,255,0.06)" style={{flex:1,color:'rgba(255,255,255,0.5)'}}>Menu</Btn>
          </div>
        </div>
      </Card></div>
    )
  }

  return null;
}
