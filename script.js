let user = localStorage.getItem("user") || "Admin";
if (document.getElementById("welcome")) {
    document.getElementById("welcome").innerHTML = `<h2 style="margin:0;">👋 Welcome, ${user}</h2>`;
}

let chart;
let forecastChart; 
let historyList = [
    "✅ System initialized.", 
    "🔒 Secure connection to backend established.", 
    "📡 Calibrating facility sensors..."
];

// Global Variables
let lockdownMode = false;
let ecoMode = false; 
let highPowerMode = false; 
let lastKnownData = null;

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
          data: { labels: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"], datasets: [{ label: "Predicted kWh", data: [0,0,0,0,0,0,0], backgroundColor: "rgba(88, 101, 242, 0.8)", borderRadius: 6 }] },
          options: { plugins: { legend: { display: false } }, scales: { y: { display: false }, x: { grid: { display: false } } } }
        });
    }

    fetchBackendData();
    setInterval(fetchBackendData, 3500);
};

// --- Eco Mode Toggle ---
window.toggleEcoMode = function() {
    if (lockdownMode) return; 
    
    if (highPowerMode && !ecoMode) {
        toggleHighPowerMode(); 
    }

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

// --- High Power Mode Toggle ---
window.toggleHighPowerMode = function() {
    if (lockdownMode) return; 
    
    if (ecoMode && !highPowerMode) {
        toggleEcoMode(); 
    }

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

// --- Demand Response Toggle ---
window.toggleEmergency = function() {
    lockdownMode = !lockdownMode;
    const btn = document.getElementById("emergencyBtn");
    const ecoBtn = document.getElementById("ecoBtn");
    const powerBtn = document.getElementById("powerBtn");
    
    if (lockdownMode) {
        document.body.classList.remove("eco-theme"); 
        document.body.classList.remove("power-theme"); 
        
        document.body.classList.add("lockdown");
        btn.innerHTML = "🛑 GRID LOCKDOWN ACTIVE";
        btn.classList.add("pulse-red");
        ecoBtn.style.opacity = "0.5"; ecoBtn.style.pointerEvents = "none"; 
        powerBtn.style.opacity = "0.5"; powerBtn.style.pointerEvents = "none"; 
        historyList.push("🚨 CRITICAL: Grid Emergency declared. Shedding all non-essential loads.");
        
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
            if (ecoMode) {
                chart.data.datasets[0].borderColor = "#34d399";
                chart.data.datasets[0].backgroundColor = "rgba(52, 211, 153, 0.2)";
            } else if (highPowerMode) {
                chart.data.datasets[0].borderColor = "#fb923c";
                chart.data.datasets[0].backgroundColor = "rgba(251, 146, 60, 0.2)";
            } else {
                chart.data.datasets[0].borderColor = "#2ea043";
                chart.data.datasets[0].backgroundColor = "rgba(46, 160, 67, 0.2)";
            }
            chart.update();
        }
        if (ecoMode) document.body.classList.add("eco-theme");
        if (highPowerMode) document.body.classList.add("power-theme");
    }
    
    if (lastKnownData) updateDashboard(lastKnownData);
};

async function fetchBackendData() {
    try {
        const response = await fetch('http://localhost:3000/api/sensors');
        if (!response.ok) throw new Error("Network response was not ok");
        const data = await response.json();
        lastKnownData = data;
        updateDashboard(data);
    } catch (error) {
        console.error("Backend offline.", error);
    }
}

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
            displayEnergy = 0.2; 
            color = "red";
            statusText = "SHUT DOWN (Grid Override)";
        } else {
            color = "yellow"; 
            statusText = "CRITICAL LOAD ONLY";
        }
        ai += `<li>🚨 <strong>DEMAND RESPONSE:</strong> HVAC and secondary lighting disabled.</li>`;
        alerts += `<li>🛑 FACILITY IN LOCKDOWN MODE</li>`;
    } 
    else {
        if (ecoMode && r.name !== "Server Room") {
            displayEnergy = displayEnergy * 0.6; 
            statusText = "Eco Optimized 🌿";
        } else if (ecoMode && r.name === "Server Room") {
            displayEnergy = displayEnergy * 0.9; 
            statusText = "Cooling Optimized 🌿";
        } else if (highPowerMode) {
            displayEnergy = displayEnergy * 1.8; 
            statusText = "Overdrive 🚀";
            if (r.name === "Server Room") displayEnergy = displayEnergy * 1.4;
        }

        if (r.name === "Server Room") {
            efficiencyScore = Math.max(85, 100 - (displayEnergy / 15));
            if (displayEnergy > 50 && !ecoMode) { color = "yellow"; statusText = "High Thermal Load"; }
        } else {
            efficiencyScore = r.people > 0 ? Math.max(40, 100 - (displayEnergy / r.people * 4)) : (displayEnergy < 2 ? 100 : Math.max(10, 100 - displayEnergy * 8));

            if (r.people === 0 && displayEnergy > 2) {
                color = "red";
                statusText = "Wasting Power";
                alerts += `<li>🚨 Phantom draw in ${r.name} <button onclick=\"fixIssue(this, '${r.name}')\" style=\"padding:2px 8px; font-size:11px; margin-left:10px; background:#da3633; border-radius:4px; border:none; color:white; cursor:pointer;\">Fix</button></li>`;
                ai += `<li>⚡ Auto-shutoff recommended for ${r.name}.</li>`;
                
                let logMsg = `⚠️ Detected energy waste in ${r.name}.`;
                if (historyList[historyList.length - 1] !== logMsg) {
                    historyList.push(logMsg);
                }
            } else if (r.people > 15 && !ecoMode && !highPowerMode) {
                color = "yellow";
                statusText = "High Load";
                ai += `<li>❄️ High occupancy in ${r.name}, maximizing HVAC.</li>`;
            } else if (highPowerMode) {
                color = "yellow"; 
            }
        }
    }
    
    currentTotalEnergy += displayEnergy;
    if (historyList.length > 30) historyList.shift(); 

    map += `
    <div class="room ${color}">
      <strong>${r.name}</strong><br><br>
      👥 ${r.people} People<br>
      📊 Efficiency: ${efficiencyScore.toFixed(0)}%<br>
      <em style="font-size: 12px; opacity: 0.8;">Status: ${statusText}</em>
    </div>`;

    detail += `
      <div class="card" style="margin-bottom: 10px;">
        <h4>${r.name}</h4><p>Current Occupancy: 👥 ${r.people}</p><p>Live Consumption: ⚡ ${displayEnergy.toFixed(1)} kWh</p>
      </div>`;
  });

  if(document.getElementById("map")) {
      // Headers cleaned here
      document.getElementById("map").innerHTML = map;
      
      if (ecoMode && !lockdownMode) {
          ai += `<li>🌿 <strong>ECO MODE ACTIVE:</strong> Facility consumption reduced by 40%.</li>`;
      } else if (highPowerMode && !lockdownMode) {
          ai += `<li>🚀 <strong>STRESS TEST ACTIVE:</strong> Systems pulling maximum power.</li>`;
      }
      
      document.getElementById("ai").innerHTML = ai || "<li>✅ System running optimally.</li>";
      document.getElementById("alerts").innerHTML = alerts || "<li>✅ No active issues.</li>";
      document.getElementById("roomsDetail").innerHTML = detail;
      document.getElementById("history").innerHTML = historyList.slice(-6).map(h => `<li>${h}</li>`).join("");

      document.getElementById("energySaved").innerText = data.impact.energySaved.toLocaleString('en-IN', {maximumFractionDigits: 1}) + " kWh";
      document.getElementById("moneySaved").innerText = data.impact.moneySaved.toLocaleString('en-IN', {maximumFractionDigits: 0});
      document.getElementById("co2").innerText = data.impact.co2.toLocaleString('en-IN', {maximumFractionDigits: 1}) + " kg";

      let treesPlanted = Math.floor(data.impact.co2 / 22);
      if(document.getElementById("co2-translation")) {
          document.getElementById("co2-translation").innerHTML = `🌳 Equivalent to <strong>${treesPlanted.toLocaleString()}</strong> trees planted`;
      }

      if (document.getElementById("a_energy")) {
          document.getElementById("a_energy").innerText = data.impact.energySaved.toLocaleString('en-IN', {maximumFractionDigits: 1}) + " kWh";
          document.getElementById("a_money").innerText = "₹" + data.impact.moneySaved.toLocaleString('en-IN', {maximumFractionDigits: 0});
          document.getElementById("a_co2").innerText = data.impact.co2.toLocaleString('en-IN', {maximumFractionDigits: 1}) + " kg";
      }

      if(chart) {
          let cleanHistory = [...data.history];
          if (lockdownMode || ecoMode || highPowerMode) {
              cleanHistory[cleanHistory.length - 1] = currentTotalEnergy; 
          }
          cleanHistory = cleanHistory.slice(-12);
          chart.data.labels = cleanHistory.map((_, i) => i);
          chart.data.datasets[0].data = cleanHistory;
          chart.update();
      }

      if (forecastChart && data.forecast) {
          forecastChart.data.datasets[0].data = data.forecast.data;
          forecastChart.update();
      }
  }
}
function downloadReport() {
  const btn = document.getElementById("reportBtn");
  if(btn) btn.innerText = "⏳ Generating...";

  showTab('dashboard');

  setTimeout(() => {
      const dashboard = document.getElementById('dashboardTab');
      const originalDisplay = dashboard.style.display;
      const originalWidth = dashboard.style.width;
      const originalBg = dashboard.style.background;
      const originalPadding = dashboard.style.padding;

      dashboard.style.width = "1400px"; 
      dashboard.style.padding = "30px";
      
      let pdfBgColor = "#0d1117"; 
      if (lockdownMode) pdfBgColor = "#2a0a0a"; 
      else if (ecoMode) pdfBgColor = "#021a0a"; 
      else if (highPowerMode) pdfBgColor = "#1e0b04"; 
      
      dashboard.style.background = pdfBgColor; 

      const cards = dashboard.querySelectorAll('.card');
      const originalCardStyles = [];
      
      cards.forEach(c => {
          originalCardStyles.push({ bg: c.style.background, filter: c.style.backdropFilter, border: c.style.border });
          c.style.backdropFilter = "none";
          c.style.webkitBackdropFilter = "none";
          
          let cardBgColor = "#161b22";
          let cardBorder = "1px solid #30363d";
          if (lockdownMode) { cardBgColor = "#3a0c0c"; cardBorder = "1px solid #da3633"; }
          else if (ecoMode) { cardBgColor = "#062b14"; cardBorder = "1px solid #10b981"; }
          else if (highPowerMode) { cardBgColor = "#2c1306"; cardBorder = "1px solid #f97316"; }
          
          c.style.background = cardBgColor; 
          c.style.border = cardBorder;
      });

      const opt = { 
          margin: 0.3, filename: 'Pluto_Energy_Dashboard.pdf', image: { type: 'jpeg', quality: 1.0 }, 
          html2canvas: { scale: 2, useCORS: true, backgroundColor: pdfBgColor, width: 1400 }, 
          jsPDF: { unit: 'in', format: 'a4', orientation: 'landscape' } 
      };
      
      html2pdf().set(opt).from(dashboard).save().then(() => {
          dashboard.style.width = originalWidth;
          dashboard.style.padding = originalPadding;
          dashboard.style.background = originalBg;
          
          cards.forEach((c, i) => {
              c.style.background = originalCardStyles[i].bg;
              c.style.backdropFilter = originalCardStyles[i].filter;
              c.style.webkitBackdropFilter = originalCardStyles[i].filter;
              c.style.border = originalCardStyles[i].border;
          });
          
          if(btn) {
              btn.innerText = "✅ Downloaded!";
              setTimeout(() => { btn.innerText = "📥 Download Report"; }, 3000);
          }
      });
  }, 500); 
}

function showTab(tab) {
  document.getElementById("dashboardTab").style.display = "none";
  if(document.getElementById("roomsTab")) document.getElementById("roomsTab").style.display = "none";
  if(document.getElementById("analyticsTab")) document.getElementById("analyticsTab").style.display = "none";

  if (tab === "dashboard") document.getElementById("dashboardTab").style.display = "block";
  if (tab === "rooms" && document.getElementById("roomsTab")) document.getElementById("roomsTab").style.display = "block";
  if (tab === "analytics" && document.getElementById("analyticsTab")) {
      document.getElementById("analyticsTab").style.display = "block";
      if (forecastChart) { setTimeout(() => { forecastChart.resize(); }, 50); }
  }
}

window.toggleTerminal = function() {
    const term = document.getElementById("ai-terminal");
    const input = document.getElementById("t-input");
    if (term.style.display === "none" || term.style.display === "") {
        term.style.display = "flex";
        input.focus(); 
    } else {
        term.style.display = "none";
    }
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
            let reply = "";
            let msgClass = "ai";

            if (!lastKnownData) {
                reply = "Error: Cannot reach sensor backend.";
                msgClass = "error";
            } 
            else if (cmd === "/help") {
                reply = "Available Commands:<br><strong>/status</strong> - Global grid state<br><strong>/rooms</strong> - Live room telemetry<br><strong>/impact</strong> - Lifetime ESG metrics<br><strong>/clear</strong> - Wipe console";
            } 
            else if (cmd === "/clear") {
                body.innerHTML = `<div class=\"t-msg ai\">> Console cleared.</div>`;
                return;
            }
            else if (cmd === "/status") {
                let state = "OPTIMAL";
                if (lockdownMode) { state = "GRID EMERGENCY (LOCKDOWN)"; msgClass = "error"; }
                else if (ecoMode) { state = "ECO MODE ACTIVE"; }
                else if (highPowerMode) { state = "PERFORMANCE OVERDRIVE"; msgClass = "warning"; }
                
                reply = `Current System State: <strong>${state}</strong><br>Total Live Draw: ${lastKnownData.totalEnergy.toFixed(1)} kWh`;
            }
            else if (cmd === "/rooms") {
                reply = "Scanning facility...<br>";
                lastKnownData.rooms.forEach(r => {
                    reply += `- ${r.name}: ${r.people} pax | ${r.energy.toFixed(1)} kWh<br>`;
                });
            }
            else if (cmd === "/impact") {
                reply = `ESG Report Generated:<br>Carbon Offset: ${lastKnownData.impact.co2.toFixed(1)} kg<br>Energy Saved: ${lastKnownData.impact.energySaved.toFixed(1)} kWh`;
            }
            else {
                reply = "Command not recognized. Type <strong>/help</strong>.";
                msgClass = "error";
            }

            body.innerHTML += `<div class=\"t-msg ${msgClass}\">> ${reply}</div>`;
            body.scrollTop = body.scrollHeight;
        }, 400); 
    }
};