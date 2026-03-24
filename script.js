let user = localStorage.getItem("user") || "Admin";
if (document.getElementById("welcome")) {
    document.getElementById("welcome").innerHTML = `<h2 style="margin:0;">👋 Welcome, ${user}</h2>`;
}

let chart;
let forecastChart; 
let historyList = [
    "✅ System initialized.", 
    "🔒 Standalone Simulation Mode active.", 
    "📡 Calibrating virtual facility sensors..."
];

// Global Variables
let lockdownMode = false;
let ecoMode = false; 
let highPowerMode = false; 
let lastKnownData = null;

// Persistent Simulation Variables (Replacing the Server-side memory)
let totalEnergySaved = 12450.5; 
let totalMoneySaved = 99604.0;  
let totalCo2Offset = 10582.9;   
let historicalData = [120, 125, 118, 122, 130, 115, 128, 110, 115, 120]; 

window.onload = function() {
    showTab('dashboard');

    if (document.getElementById("chart")) {
        chart = new Chart(document.getElementById("chart"), {
          type: "line",
          data: { labels: [], datasets: [{ data: [], borderColor: "#2ea043", backgroundColor: "rgba(46, 160, 67, 0.2)", fill: true, tension: 0.4, pointRadius: 2 }] },
          options: { plugins: { legend: { display: false } }, scales: { x: { display: false }, y: { grid: { color: "rgba(255,255,255,0.1)" } } } }
        });
    }

    if (document.getElementById("forecastChart")) {
        forecastChart = new Chart(document.getElementById("forecastChart"), {
          type: "bar",
          data: { labels: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"], datasets: [{ label: "Predicted kWh", data: [2800, 2950, 2700, 3100, 2850, 950, 880], backgroundColor: "rgba(88, 101, 242, 0.8)", borderRadius: 6 }] },
          options: { plugins: { legend: { display: false } }, scales: { y: { display: false }, x: { grid: { display: false } } } }
        });
    }

    // Start the local data generator instead of fetching from a backend
    generateLocalData();
    setInterval(generateLocalData, 3500);
};

// --- DATA GENERATION LOGIC (Replacing the Backend) ---
function generateLocalData() {
    const generateRoomData = (name, baseOccupancy) => {
        let isBreakTime = Math.random() > 0.8;
        let people = isBreakTime ? 0 : Math.max(0, baseOccupancy + Math.floor((Math.random() * 6) - 3)); 
        let energy = people > 0 ? (people * 2.5) + (Math.random() * 5) : (Math.random() > 0.4 ? Math.random() * 8 : 0.5);
        return { name, people, energy };
    };

    const rooms = [
        generateRoomData("Conference Room", 12),
        generateRoomData("Server Room", 2), 
        generateRoomData("Cafeteria", 25),
        generateRoomData("Lobby", 10)
    ];

    rooms[1].energy += 35; // Server Room baseline

    let currentTotalEnergy = rooms.reduce((sum, room) => sum + room.energy, 0);
    
    // Increment the impact counters
    let energySavedTick = 0.02 + (Math.random() * 0.03); 
    totalEnergySaved += energySavedTick;
    totalMoneySaved += (energySavedTick * 8); 
    totalCo2Offset += (energySavedTick * 0.85);
    
    historicalData.push(currentTotalEnergy);
    if (historicalData.length > 20) historicalData.shift();

    const simulatedData = {
        rooms: rooms,
        totalEnergy: currentTotalEnergy,
        impact: {
            energySaved: totalEnergySaved,
            moneySaved: totalMoneySaved,
            co2: totalCo2Offset
        },
        history: historicalData
    };

    lastKnownData = simulatedData;
    updateDashboard(simulatedData);
}

// --- UI Toggles ---
window.toggleEcoMode = function() {
    if (lockdownMode) return; 
    if (highPowerMode && !ecoMode) toggleHighPowerMode(); 

    ecoMode = !ecoMode;
    const btn = document.getElementById("ecoBtn");
    
    if (ecoMode) {
        document.body.classList.add("eco-theme"); 
        btn.innerHTML = "🌿 ECO MODE ACTIVE";
        btn.classList.add("eco-active");
        historyList.push("🌿 Eco Mode ON: Dimming lights and adjusting HVAC to save power.");
        if(chart) {
            chart.data.datasets[0].borderColor = "#34d399";
            chart.data.datasets[0].backgroundColor = "rgba(52, 211, 153, 0.2)";
            chart.update();
        }
    } else {
        document.body.classList.remove("eco-theme");
        btn.innerHTML = "🌱 Enable Eco Mode";
        btn.classList.remove("eco-active");
        historyList.push("⚙️ Eco Mode OFF: Returning to standard parameters.");
        if(chart) {
            chart.data.datasets[0].borderColor = "#2ea043";
            chart.data.datasets[0].backgroundColor = "rgba(46, 160, 67, 0.2)";
            chart.update();
        }
    }
    if (lastKnownData) updateDashboard(lastKnownData); 
};

window.toggleHighPowerMode = function() {
    if (lockdownMode) return; 
    if (ecoMode && !highPowerMode) toggleEcoMode(); 

    highPowerMode = !highPowerMode;
    const btn = document.getElementById("powerBtn");
    
    if (highPowerMode) {
        document.body.classList.add("power-theme"); 
        btn.innerHTML = "🚀 PERFORMANCE ACTIVE";
        btn.classList.add("power-active");
        historyList.push("🚀 High Power Mode ON: All systems operating at maximum capacity.");
        if(chart) {
            chart.data.datasets[0].borderColor = "#fb923c"; 
            chart.data.datasets[0].backgroundColor = "rgba(251, 146, 60, 0.2)";
            chart.update();
        }
    } else {
        document.body.classList.remove("power-theme");
        btn.innerHTML = "🚀 High Power Mode";
        btn.classList.remove("power-active");
        historyList.push("⚙️ High Power Mode OFF: Returning to standard parameters.");
        if(chart) {
            chart.data.datasets[0].borderColor = "#2ea043";
            chart.data.datasets[0].backgroundColor = "rgba(46, 160, 67, 0.2)";
            chart.update();
        }
    }
    if (lastKnownData) updateDashboard(lastKnownData); 
};

window.toggleEmergency = function() {
    lockdownMode = !lockdownMode;
    const btn = document.getElementById("emergencyBtn");
    const ecoBtn = document.getElementById("ecoBtn");
    const powerBtn = document.getElementById("powerBtn");
    
    if (lockdownMode) {
        document.body.classList.remove("eco-theme", "power-theme"); 
        document.body.classList.add("lockdown");
        btn.innerHTML = "🛑 GRID LOCKDOWN ACTIVE";
        btn.classList.add("pulse-red");
        ecoBtn.style.opacity = "0.5"; ecoBtn.style.pointerEvents = "none"; 
        powerBtn.style.opacity = "0.5"; powerBtn.style.pointerEvents = "none"; 
        historyList.push("🚨 CRITICAL: Grid Emergency declared. Shedding non-essential loads.");
        if(chart) {
            chart.data.datasets[0].borderColor = "#da3633";
            chart.data.datasets[0].backgroundColor = "rgba(218, 54, 51, 0.2)";
            chart.update();
        }
    } else {
        document.body.classList.remove("lockdown");
        btn.innerHTML = "⚠️ Demand Response";
        btn.classList.remove("pulse-red");
        ecoBtn.style.opacity = "1"; ecoBtn.style.pointerEvents = "auto";
        powerBtn.style.opacity = "1"; powerBtn.style.pointerEvents = "auto";
        historyList.push("✅ Grid stabilized. Returning facility to normal operations.");
        if(chart) {
            chart.data.datasets[0].borderColor = ecoMode ? "#34d399" : (highPowerMode ? "#fb923c" : "#2ea043");
            chart.data.datasets[0].backgroundColor = ecoMode ? "rgba(52, 211, 153, 0.2)" : (highPowerMode ? "rgba(251, 146, 60, 0.2)" : "rgba(46, 160, 67, 0.2)");
            chart.update();
        }
        if (ecoMode) document.body.classList.add("eco-theme");
        if (highPowerMode) document.body.classList.add("power-theme");
    }
    if (lastKnownData) updateDashboard(lastKnownData);
};

window.fixIssue = function(btn, roomName) {
    btn.parentElement.innerHTML = `✅ ${roomName} resolved via remote override.`;
    historyList.push(`🔧 Manual override executed for ${roomName}.`);
    document.getElementById("history").innerHTML = historyList.slice(-6).map(h => `<li>${h}</li>`).join("");
};

function updateDashboard(data) {
  let map = "", ai = "", alerts = "", detail = "";
  let currentTotalEnergy = 0;

  data.rooms.forEach((r) => {
    let color = "green";
    let statusText = "Optimal";
    let efficiencyScore = 100;
    let displayEnergy = r.energy;

    if (lockdownMode) {
        if (r.name !== "Server Room") {
            displayEnergy = 0.2; color = "red"; statusText = "SHUT DOWN";
        } else {
            color = "yellow"; statusText = "CRITICAL LOAD";
        }
        ai = `<li>🚨 <strong>DEMAND RESPONSE:</strong> HVAC and non-essential lighting disabled.</li>`;
        alerts = `<li>🛑 FACILITY IN LOCKDOWN MODE</li>`;
    } 
    else {
        if (ecoMode && r.name !== "Server Room") {
            displayEnergy = displayEnergy * 0.6; statusText = "Eco Optimized 🌿";
        } else if (highPowerMode) {
            displayEnergy = displayEnergy * 1.8; statusText = "Overdrive 🚀";
            if (r.name === "Server Room") displayEnergy = displayEnergy * 1.4;
        }

        if (r.name === "Server Room") {
            efficiencyScore = Math.max(85, 100 - (displayEnergy / 15));
            if (displayEnergy > 50 && !ecoMode) { color = "yellow"; statusText = "High Thermal Load"; }
        } else {
            efficiencyScore = r.people > 0 ? Math.max(40, 100 - (displayEnergy / r.people * 4)) : (displayEnergy < 2 ? 100 : Math.max(10, 100 - displayEnergy * 8));
            if (r.people === 0 && displayEnergy > 2) {
                color = "red"; statusText = "Wasting Power";
                alerts += `<li>🚨 Phantom draw in ${r.name} <button onclick=\"fixIssue(this, '${r.name}')\" style=\"padding:2px 8px; font-size:11px; margin-left:10px; background:#da3633; border-radius:4px; border:none; color:white; cursor:pointer;\">Fix</button></li>`;
                ai += `<li>⚡ Auto-shutoff recommended for ${r.name}.</li>`;
            } else if (r.people > 15 && !ecoMode && !highPowerMode) {
                color = "yellow"; statusText = "High Load";
            } else if (highPowerMode) {
                color = "yellow"; 
            }
        }
    }
    
    currentTotalEnergy += displayEnergy;
    map += `<div class="room ${color}"><strong>${r.name}</strong><br><br>👥 ${r.people} People<br>📊 Efficiency: ${efficiencyScore.toFixed(0)}%<br><em style="font-size: 12px; opacity: 0.8;">Status: ${statusText}</em></div>`;
    detail += `<div class="card" style="margin-bottom: 10px;"><h4>${r.name}</h4><p>Current Occupancy: 👥 ${r.people}</p><p>Live Consumption: ⚡ ${displayEnergy.toFixed(1)} kWh</p></div>`;
  });

  if(document.getElementById("map")) {
      document.getElementById("map").innerHTML = map;
      if (ecoMode && !lockdownMode) ai += `<li>🌿 <strong>ECO MODE ACTIVE:</strong> Facility consumption reduced.</li>`;
      else if (highPowerMode && !lockdownMode) ai += `<li>🚀 <strong>STRESS TEST ACTIVE:</strong> Systems pulling max power.</li>`;
      
      document.getElementById("ai").innerHTML = ai || "<li>✅ System running optimally.</li>";
      document.getElementById("alerts").innerHTML = alerts || "<li>✅ No active issues.</li>";
      document.getElementById("roomsDetail").innerHTML = detail;
      document.getElementById("history").innerHTML = historyList.slice(-6).map(h => `<li>${h}</li>`).join("");

      document.getElementById("energySaved").innerText = data.impact.energySaved.toLocaleString('en-IN', {maximumFractionDigits: 1}) + " kWh";
      document.getElementById("moneySaved").innerText = data.impact.moneySaved.toLocaleString('en-IN', {maximumFractionDigits: 0});
      document.getElementById("co2").innerText = data.impact.co2.toLocaleString('en-IN', {maximumFractionDigits: 1}) + " kg";
      
      let treesPlanted = Math.floor(data.impact.co2 / 22);
      if(document.getElementById("co2-translation")) document.getElementById("co2-translation").innerHTML = `🌳 Equivalent to <strong>${treesPlanted.toLocaleString()}</strong> trees planted`;

      if (document.getElementById("a_energy")) {
          document.getElementById("a_energy").innerText = data.impact.energySaved.toLocaleString('en-IN', {maximumFractionDigits: 1}) + " kWh";
          document.getElementById("a_money").innerText = "₹" + data.impact.moneySaved.toLocaleString('en-IN', {maximumFractionDigits: 0});
          document.getElementById("a_co2").innerText = data.impact.co2.toLocaleString('en-IN', {maximumFractionDigits: 1}) + " kg";
      }

      if(chart) {
          chart.data.labels = data.history.map((_, i) => i);
          chart.data.datasets[0].data = data.history;
          chart.update();
      }
  }
}

// PDF Download function (requires dashboard visibility)
function downloadReport() {
    const btn = document.getElementById("reportBtn");
    if(btn) btn.innerText = "⏳ Generating...";
    showTab('dashboard');
    setTimeout(() => {
        const element = document.getElementById('dashboardTab');
        const opt = { margin: 0.3, filename: 'Pluto_Report.pdf', image: { type: 'jpeg', quality: 0.98 }, html2canvas: { scale: 2 }, jsPDF: { unit: 'in', format: 'a4', orientation: 'landscape' } };
        html2pdf().set(opt).from(element).save().then(() => {
            if(btn) btn.innerText = "📥 Download Report";
        });
    }, 500);
}

function showTab(tab) {
  document.getElementById("dashboardTab").style.display = tab === "dashboard" ? "block" : "none";
  if(document.getElementById("roomsTab")) document.getElementById("roomsTab").style.display = tab === "rooms" ? "block" : "none";
  if(document.getElementById("analyticsTab")) document.getElementById("analyticsTab").style.display = tab === "analytics" ? "block" : "none";
}

window.toggleTerminal = function() {
    const term = document.getElementById("ai-terminal");
    const input = document.getElementById("t-input");
    if (term.style.display === "none" || term.style.display === "") {
        term.style.display = "flex"; input.focus(); 
    } else { term.style.display = "none"; }
};

window.handleTerminal = function(e) {
    if (e.key === "Enter") {
        const inputObj = document.getElementById("t-input");
        const body = document.getElementById("t-body");
        const cmd = inputObj.value.trim().toLowerCase();
        if(!cmd) return;
        body.innerHTML += `<div class=\"t-msg user\">> ${cmd}</div>`;
        inputObj.value = ""; 
        setTimeout(() => {
            let reply = cmd === "/status" ? `System Status: Standalone Simulation Active.` : `Command recognized. Type /help for assistance.`;
            body.innerHTML += `<div class=\"t-msg ai\">> ${reply}</div>`;
            body.scrollTop = body.scrollHeight;
        }, 400); 
    }
};
            
