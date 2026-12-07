let players = JSON.parse(localStorage.getItem('cricket_players')) || [];
let playing11 = JSON.parse(localStorage.getItem('cricket_playing11')) || [];
let teams = JSON.parse(localStorage.getItem('cricket_teams')) || [];
let currentPlayer = "";

window.onload = function() {
  showTeams();
  showSquad();
  showPlaying11();
  showAnalytics();
};

function saveToStorage() {
  localStorage.setItem('cricket_players', JSON.stringify(players));
  localStorage.setItem('cricket_playing11', JSON.stringify(playing11));
  localStorage.setItem('cricket_teams', JSON.stringify(teams));
}

function syncWithPython(playerObj) {
  fetch('/api/save-player', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(playerObj)
  }).then(() => {
    let chart = document.getElementById("statsChart");
    if (chart) chart.src = "/player-chart.png?t=" + Date.now();
  }).catch(err => console.log("Python sync optional:", err));
}

document.addEventListener("DOMContentLoaded", () => {
  const teamLogoInput = document.getElementById("teamLogo");
  if (teamLogoInput) {
    teamLogoInput.addEventListener("change", function(e) {
      let file = e.target.files[0];
      document.getElementById("logoName").innerText = file ? file.name : "No logo selected";
    });
  }
});

function addTeam() {
  let name = document.getElementById("teamName").value;
  let file = document.getElementById("teamLogo").files[0];

  if (!name) { alert("Team ka naam toh daalo"); return; }

  let logo = file ? URL.createObjectURL(file) : "https://via.placeholder.com/80/22D3EE/000000?text=" + name[0].toUpperCase();

  teams.push({ name: name, logo: logo });
  saveToStorage();
  showTeams();
  document.getElementById("teamName").value = "";
  document.getElementById("logoName").innerText = "No logo selected";
  document.getElementById("teamLogo").value = "";
}

function addFixedTeam(teamName) {
  if (teams.find(t => t.name === teamName)) { alert(teamName + " pehle se hai"); return; }
  let logo = "https://via.placeholder.com/80/22D3EE/000000?text=" + teamName[0];
  teams.push({ name: teamName, logo: logo });
  saveToStorage();
  showTeams();
}

function showTeams() {
  let box = document.getElementById("teamList");
  if(!box) return;
  box.innerHTML = "";
  teams.forEach((t) => {
    box.innerHTML += `<div style="display:inline-block; margin:5px;"><img src="${t.logo}" class="team-icon"><br>${t.name}</div>`;
  });
}

async function searchPlayer() {
  let name = document.getElementById("searchName").value;
  if (!name) { alert("Player Name daalo"); return; }

  document.getElementById("apiStatus").innerText = "CricAPI searching...";
  let photoUrl = "https://via.placeholder.com/70/22D3EE/000000?text=" + name[0].toUpperCase();

  try {
    let API_KEY = "b8223b60-c30c-4801-8261-13ee22f1f31c";
    let res = await fetch(`https://api.cricapi.com/v1/players_search?apikey=${API_KEY}&search=${name}`);
    let data = await res.json();

    if (data.data && data.data.length > 0) {
      let p = data.data[0];
      let newP = { name: p.name, runs: 1200, avg: 45.0, sr: 125, wickets: 2, fours: 90, sixes: 30, matches: 40, photo: photoUrl };
      players.push(newP);
      saveToStorage();
      syncWithPython(newP);
      document.getElementById("apiStatus").innerText = "CricAPI Success: " + p.name;
      showSquad();
      showAnalytics();
      document.getElementById("searchName").value = "";
    } else {
      openPopup(name);
    }
  } catch (e) {
    document.getElementById("apiStatus").innerText = "Manual Hybrid Mode ON";
    openPopup(name);
  }
}

function openPopup(name) {
  currentPlayer = name;
  document.getElementById("popupPlayerName").innerText = "Player: " + name;
  document.getElementById("popup").style.display = "block";
}

function closePopup() {
  document.getElementById("popup").style.display = "none";
}

function saveManualStats() {
  let runs = document.getElementById("fRuns").value || 0;
  let avg = document.getElementById("fAvg").value || 0;
  let sr = document.getElementById("fSR").value || 0;
  let wickets = document.getElementById("fWickets").value || 0;
  let fours = document.getElementById("fFours").value || 0;
  let sixes = document.getElementById("fSixes").value || 0;
  let matches = document.getElementById("fMatches").value || 0;

  let photoUrl = "https://via.placeholder.com/70/22D3EE/000000?text=" + currentPlayer[0].toUpperCase();

  let newP = {
    name: currentPlayer,
    runs: Number(runs),
    avg: Number(avg),
    sr: Number(sr),
    wickets: Number(wickets),
    fours: Number(fours),
    sixes: Number(sixes),
    matches: Number(matches),
    photo: photoUrl
  };

  players.push(newP);
  saveToStorage();
  syncWithPython(newP);
  closePopup();
  showSquad();
  showAnalytics();
  alert("Saved! " + currentPlayer);

  document.getElementById("fRuns").value = "";
  document.getElementById("fAvg").value = "";
  document.getElementById("fSR").value = "";
  document.getElementById("fWickets").value = "";
  document.getElementById("fFours").value = "";
  document.getElementById("fSixes").value = "";
  document.getElementById("fMatches").value = "";
}

function showSquad() {
  let box = document.getElementById("squad");
  if(!box) return;
  box.innerHTML = "";
  players.forEach((p, i) => {
    box.innerHTML += `<div style="display:inline-block; margin:5px;"><img src="${p.photo}" class="player-icon" onclick="selectPlayer(${i})" title="${p.name}"><br>${p.name}<br>Runs:${p.runs}</div>`;
  });
}

function selectPlayer(i) {
  if (playing11.includes(i)) {
    playing11 = playing11.filter(x => x != i);
  } else {
    if (playing11.length >= 11) { alert("11 players done"); return; }
    playing11.push(i);
  }
  saveToStorage();
  showPlaying11();
}

function showPlaying11() {
  let box = document.getElementById("playing11");
  if(!box) return;
  box.innerHTML = "";
  let totalR = 0, totalW = 0;

  playing11.forEach(i => {
    let p = players[i];
    totalR += p.runs;
    totalW += p.wickets;
    box.innerHTML += `<div style="display:inline-block; margin:5px;"><img src="${p.photo}" class="player-icon selected"><br>${p.name}<br>Runs:${p.runs}<br><button onclick="selectPlayer(${i})">Delete</button></div>`;
  });

  document.getElementById("count").innerText = playing11.length + " / 11";
  document.getElementById("totalRuns").innerText = totalR;
  document.getElementById("totalWickets").innerText = totalW;
}

function finalTeam() {
  if (playing11.length == 0) { alert("Playing 11 select karo"); return; }
  document.getElementById("finalMsg").innerText = "Team Final!";
  alert("Team Final!");
}

function editTeam() {
  document.getElementById("finalMsg").innerText = "Edit Mode ON";
  alert("Edit Mode ON");
}

function comparePlayers() {
  let name1 = document.getElementById("vsPlayer1").value;
  let name2 = document.getElementById("vsPlayer2").value;

  if (!name1 || !name2) { alert("Player names daalo"); return; }

  let p1 = players.find(p => p.name.toLowerCase().includes(name1.toLowerCase())) || { name: name1, runs: 0, avg: 0, sr: 0 };
  let p2 = players.find(p => p.name.toLowerCase().includes(name2.toLowerCase())) || { name: name2, runs: 0, avg: 0, sr: 0 };

  let winner = p1.runs > p2.runs ? p1.name : p2.name;
  if (p1.runs == p2.runs) winner = "Tie!";

  document.getElementById("vsResult").innerText = `${p1.name} (${p1.runs} Runs) VS ${p2.name} (${p2.runs} Runs) - Winner: ${winner}`;
}

function showPartnership() {
  let r1 = Number(document.getElementById("p1Runs").value || 0);
  let r2 = Number(document.getElementById("p2Runs").value || 0);
  let total = r1 + r2;

  let msg = `Partnership Total: ${total} Runs - `;
  if (total > 150) msg += "Khatarnak Jodi! 🔥";
  else if (total > 80) msg += "Acchi Jodi 👍";
  else msg += "Thodi Weak Jodi";

  document.getElementById("partnershipResult").innerText = msg;
}

function showAnalytics() {
  if (players.length == 0) return;

  let top = players[0];
  players.forEach(p => { if (p.runs > top.runs) top = p; });

  document.getElementById("analytics").innerText = `Top Player: ${top.name} - ${top.runs} Runs, Avg ${top.avg}`;

  let box = document.getElementById("barBox");
  box.innerHTML = "";
  players.forEach(p => {
    let width = Math.min((p.runs / 100), 100);
    if (width < 5) width = 5;
    box.innerHTML += `<div>${p.name} - ${p.runs} Runs</div><div class="bar" style="width:${width}%">${p.runs}</div>`;
  });
}
// Server par player stats bhejne aur Excel me save karne ke liye helper
function syncWithPython(playerObj) {
  fetch('/api/save-player', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(playerObj)
  }).then(response => response.json())
    .then(data => {
      console.log("Saved to players.xlsx:", data);
      // Chart image ko auto-refresh karne ke liye timestamp query add karte hain
      let chart = document.getElementById("statsChart");
      if (chart) {
        chart.src = "/player-chart.png?t=" + Date.now();
      }
    }).catch(err => console.log("Python sync error:", err));
}
if (data.data && data.data.length > 0) {
      let p = data.data[0];
      let newP = { 
        name: p.name, 
        runs: 1200, 
        avg: 45.0, 
        sr: 125, 
        wickets: 2, 
        fours: 90, 
        sixes: 30, 
        matches: 40, 
        photo: photoUrl,
        source: "CricAPI" 
      };
      players.push(newP);
      saveToStorage();
      syncWithPython(newP); // <-- Excel me save karne ke liye trigger
      document.getElementById("apiStatus").innerText = "CricAPI Success: " + p.name;
      showSquad();
      showAnalytics();
      document.getElementById("searchName").value = "";
    }
    let newP = {
    name: currentPlayer,
    runs: Number(runs),
    avg: Number(avg),
    sr: Number(sr),
    wickets: Number(wickets),
    fours: Number(fours),
    sixes: Number(sixes),
    matches: Number(matches),
    photo: photoUrl,
    source: "Manual/Popup"
  };

  players.push(newP);
  saveToStorage();
  syncWithPython(newP); // <-- Excel me save karne ke liye trigger
  closePopup();
  showSquad();
  showAnalytics();
  