 function $(htmlelem) {
    return document.getElementById(htmlelem)
 }
 
 const API_BASE = "http://172.16.16.148:5140";
  let uid = localStorage.getItem("ttt_uid") || "";
  let gameId = localStorage.getItem("ttt_gameId") || "";
  let yourSymbol = localStorage.getItem("ttt_sym") || "";
  let pollTimer = null;

  $("btnJoin").addEventListener("click", async () =>{
      const name = $("name").value.trim();
      if (!name) return alert("Adj meg nevet!");
      try{
        const data = await apiPost("/api/lobby/join", {name})
        console.log(data)
        uid = data.uid
        gameId= data.gameId
        yourSymbol = data.yourSymbol

        localStorage.setItem("ttt_uid", uid)
        localStorage.setItem("ttt_gameId", gameId)
        localStorage.setItem("ttt_sym", sym)
        renderHeader();
        startPolling();
      } catch(e){
        alert("Join hiba: "+e.message)
      }
  }
)

async function apiPost(path, body){
  console.log(body)
  const r = await fetch(API_BASE+path, {
    method:"POST",
    headers:{"Content-Type":"application/json"},
    body: JSON.stringify(body)
  })
  if (!r.ok){
    const t = await r.text()
    throw new Error(`${r.status} ${t.statusText} - ${t}`)
  }
  return await r.json()
}


   function renderHeader() {
    $("uid").textContent = uid || "-";
    $("gameId").textContent = gameId || "-";
    $("sym").textContent = yourSymbol || "-";
  }

    function renderEmptyBoard(disabled=false) {
    renderBoard(["A","B"," "," "," "," "," "," "," "], !disabled);
  }

  function renderBoard(boardArr, canMove){
    const board = document.getElementById("board")
    board.innerHTML=""
    for (let i = 0; i < 9; i++) {
      const x=i%3;
      const y = Math.floor(i/3);
      const v = boardArr[i] || " "

      const cell = document.createElement("div")
      cell.className="cell"+ (!canMove? " disable":"")
      cell.textContent = v 
      cell.addEventListener("click", async ()=>{
        if (!canMove) return
        if (!uid || !gameId) return
        if (boardArr[i] != " ") return;
        const game = await apiPost(`/api/games/${gameId}/move`, {uid,x,y})
        const stillCanMove = (game.state === "IN_PROGRESS" && game.nextSymbol === game.yourSymbol);
        renderBoard(game.board, stillCanMove);
        if (game.state === "IN_PROGRESS") {
          $("statusText").textContent = stillCanMove ? "Te jössz!" : "Ellenfél jön...";
          } else {
            tick(); // húzzuk be a FINISHED feliratot is
          }
      
      })


      board.appendChild(cell)
    }

  }
    function startPolling() {
    stopPolling();
    pollTimer = setInterval(tick, 1000);
    tick();
  }

   function stopPolling() {
    if (pollTimer) clearInterval(pollTimer);
    pollTimer = null;
  }

  async function tick(){
    console.log(uid,gameId)
    if (!uid || !gameId) return;
    try{
      // const lobby = await apiGet(`/api/lobby/${encodeURIComponent(uid)}`)
      const lobby = await apiGet(`/api/lobby/${uid}`)
    
      const state = lobby.state;
      console.log(state)
    // lobby státusz (WAITING/IN_PROGRESS/FINISHED)
      if (state == "WAITING"){
        $("statusText").textContent = "Várakozás 2. játékosra...";
        renderEmptyBoard(true);
        return;
    }

      const game = await apiGet(`/api/games/${gameId}?uid=${uid}`);

      if (game.state==="IN_PROGRESS"){
          const canMove = (game.nextSymbol === game.yourSymbol);
          $("statusText").textContent =
          canMove ? "Te jössz! Kattints egy mezőre." : "Ellenfél jön...";
          renderBoard(game.board, canMove);
      }
      if (game.state==="FINISHED"){
          if (game.draw) {
          $("statusText").textContent = "Döntetlen.";
        } else if (game.winnerSymbol) {
          $("statusText").textContent =
            (game.winnerSymbol === game.yourSymbol) ? "Nyertél! 🎉" : "Vesztettél. 😅";
        } else {
          $("statusText").textContent = "Vége.";
        }
        renderBoard(game.board, false);
      }

    } 
    catch(e){
       console.error(e);
       $("statusText").textContent = "API hiba: " + e.message;
    }


   
  }

  async function apiGet(path){
    console.log("APIGET")
      const r = await fetch(API_BASE + path, { method: "GET" });
      
      if (!r.ok){
        throw new Error(`${r.status} ${r.statusText} - ${t.text}`)
      }
     
      const j= await r.json()
      
      
      return j
  }

  renderHeader()
  renderEmptyBoard();