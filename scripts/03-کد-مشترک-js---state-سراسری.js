/* ═══════════════════════════════════════════════════════════
   ___کد مشترک___ (JS - state سراسری)
   ═══════════════════════════════════════════════════════════ */
const state = {
  screen:'nameSetup', currentGame:'snake', setupTarget:'single',
  isHost:false, isSpectator:false, roomCode:'', myName:'بازیکن', myColor:'#4caf50', myId:null,
  settings:{
    speed:200, wallMode:'die', selfCollision:'die', gridSize:20, displayMode:'square',
    mapDark:'#2c5a2a', mapLight:'#3e7d3a', bgColor:'#0a1f0a', timer:3, collisionMode:'pass',
    bots:0, growthMode:'expand', pieceColor:'#5b8def', oppColor:'#e05252',
    useTimer:true, playersN:2, mapType:'square',
  },
  features: Object.fromEntries(Object.entries(SNAKE_FEATURES).map(([k,v])=>[k,v.default])),
  snake:[], direction:'RIGHT', nextDirection:'RIGHT', score:0, items:[], portals:[],
  gameActive:false, gameEnded:false, remainingSeconds:0, gameLoop:null, timerInterval:null,
  shieldMoves:0, chainCount:0, chainTimer:0, speedBoost:0, tick:0,
  selectedPower:null, selectedPowers:{}, powerActiveUntil:0, powerCooldownUntil:0,
  powerActive:false, scoreMultiplierUntil:0, iceUntil:0, iceCasterId:null,
  emote:'', emoteUntil:0, bots:[], remotePlayers:[], renderFrame:null,
  iceRocket:null,
  chessBoard:null, chessTurn:'w', chessSelected:null, chessClock:0, chessTimerHandle:null,
  chessEmojiOn:null, chessPendingEmoji:null, chessRunning:false, chessGameEnded:false,
  myChessColor:'w', chessEmote:null, chessEmoteUntil:0,
  roomChannel:null, outgoingSeq:0, directoryRefresh:null, directoryRooms:[],
  chatReturnScreen:'gameLibrary', adminPw:'noob11',
  pinAutoTimerHandle:null,
  canvas:null, ctx:null, cellSize:0,
};
