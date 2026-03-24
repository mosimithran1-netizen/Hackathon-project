const express = require('express');
const cors = require('cors');
const app = express();

app.use(cors());

// Realistic historical starting points for a 6-month-old building system
let totalEnergySaved = 12450.5; // kWh
let totalMoneySaved = 99604.0;  // ₹ (Assumes ₹8 per kWh)
let totalCo2Offset = 10582.9;   // kg

let historicalData = [120, 125, 118, 122, 130, 115]; 

app.get('/api/sensors', (req, res) => {
    const generateRoomData = (name, baseOccupancy) => {
        // 20% chance the room is completely empty (lunch break, meeting ended) to force alerts
        let isBreakTime = Math.random() > 0.8;
        let people = isBreakTime ? 0 : Math.max(0, baseOccupancy + Math.floor((Math.random() * 6) - 3)); 
        
        // If empty, there is a chance the lights/AC were left on (phantom draw)
        let energy = people > 0 ? (people * 2.5) + (Math.random() * 5) : (Math.random() > 0.4 ? Math.random() * 8 : 0.5);
        return { name, people, energy };
    };

    const rooms = [
        generateRoomData("Conference Room", 12),
        generateRoomData("Server Room", 2), 
        generateRoomData("Cafeteria", 25),
        generateRoomData("Lobby", 10)
    ];

    // Server rooms always use high power regardless of people, let's make it realistic
    rooms[1].energy += 35; 

    let currentTotalEnergy = rooms.reduce((sum, room) => sum + room.energy, 0);
    
    // Add tiny, realistic micro-increments per tick
    let energySavedTick = 0.02 + (Math.random() * 0.03); 
    totalEnergySaved += energySavedTick;
    totalMoneySaved += (energySavedTick * 8); 
    totalCo2Offset += (energySavedTick * 0.85);
    
    historicalData.push(currentTotalEnergy);
    if (historicalData.length > 20) historicalData.shift();

    // 7-Day Forecast Logic
    let baseForecast = 125 * 24; 
    let forecastData = [];
    let days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
    for(let i = 0; i < 7; i++) {
        let isWeekend = (i === 5 || i === 6);
        let dailyPrediction = isWeekend ? (baseForecast * 0.3) : (baseForecast + (Math.random() * 400 - 200));
        forecastData.push(dailyPrediction.toFixed(0)); 
    }

    res.json({
        rooms: rooms,
        totalEnergy: currentTotalEnergy,
        impact: {
            energySaved: totalEnergySaved,
            moneySaved: totalMoneySaved,
            co2: totalCo2Offset
        },
        history: historicalData,
        forecast: { labels: days, data: forecastData }
    });
});

const PORT = 3000;
app.listen(PORT, () => {
    console.log(`🌍 Pluto Backend is running live at http://localhost:${PORT}`);
});