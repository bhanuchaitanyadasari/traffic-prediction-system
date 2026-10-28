/**
 * SmartTraffic AI — Intelligent Urban Traffic Prediction & Management
 * Vanilla JavaScript Frontend Controller
 * 
 * Features:
 * - Dynamic Time & Greeting display
 * - Realistic AI Traffic Prediction Simulator (with 1.5s neural processing state)
 * - Interactive Chart.js Volume Forecast (Historical vs AI Predicted)
 * - Multi-city telemetry switcher
 * - Dynamic Historical Data Table with Search, Multi-Filter, Sorting & Pagination
 * - CSV Export for Traffic Logs
 * - Live Alert simulator & Toast notifications
 * - Mobile Sidebar drawer handling
 */

/* ==========================================================================
   Global Theme Switcher & Persistence
   ========================================================================== */
function getActiveTheme() {
    return document.documentElement.getAttribute('data-theme') || 'light';
}

function setTheme(theme, persist = true) {
    const root = document.documentElement;
    root.setAttribute('data-theme', theme);
    root.setAttribute('data-bs-theme', theme);

    if (persist) {
        try {
            localStorage.setItem('smarttraffic_theme', theme);
        } catch (e) {
            console.warn('localStorage is unavailable for theme persistence:', e);
        }
    }

    const btn = document.getElementById('themeToggleBtn');
    if (btn) {
        const isDark = theme === 'dark';
        btn.setAttribute('aria-label', isDark ? 'Switch to light mode' : 'Switch to dark mode');
        btn.setAttribute('title', isDark ? 'Switch to light mode' : 'Switch to dark mode');
        btn.setAttribute('aria-checked', isDark ? 'true' : 'false');
    }

    window.dispatchEvent(new CustomEvent('themeChanged', { detail: { theme: theme } }));
}

function toggleTheme() {
    const currentTheme = getActiveTheme();
    const nextTheme = currentTheme === 'dark' ? 'light' : 'dark';
    setTheme(nextTheme, true);
}

function initThemeSwitcher() {
    const currentTheme = getActiveTheme();
    setTheme(currentTheme, false);

    const btn = document.getElementById('themeToggleBtn');
    if (btn) {
        btn.addEventListener('click', toggleTheme);
    }
}

document.addEventListener('DOMContentLoaded', () => {
    // 1. Initialize Dashboard Components
    initThemeSwitcher();
    initGreetingAndDate();
    initPredictionDateDefault();
    initTrafficChart();
    initHistoricalTable();
    initMobileSidebar();
    initCitySelector();
    initNavigationHighlighting();
});

/* ==========================================================================
   Global State & Mock Data Store
   ========================================================================== */

// City-specific telemetry profiles
const CITY_PROFILES = {
    'Chennai': {
        traffic: '1,248',
        avgSpeed: '34',
        speedDiff: '↓ 8% from normal',
        congestion: 'HIGH',
        accuracy: '94.6%',
        roads: [
            { name: 'Anna Salai', type: 'Central Corridor', status: 'HIGH', speed: 18, veh: 1520, progress: 88, note: 'Heavy bottleneck near Gemini junction' },
            { name: 'OMR', type: 'IT Expressway', status: 'MODERATE', speed: 31, veh: 980, progress: 55, note: 'Moderate flow near Sholinganallur' },
            { name: 'ECR', type: 'East Coast Road', status: 'LOW', speed: 48, veh: 620, progress: 25, note: 'Free flowing coastal highway' },
            { name: 'Mount Road', type: 'Inner Radial Sector', status: 'HIGH', speed: 20, veh: 1430, progress: 82, note: 'Heavy density at Guindy flyover' }
        ],
        chartData: [450, 890, 1580, 1100, 720, 1150, 1720, 1420, 850]
    },
    'Bangalore': {
        traffic: '1,890',
        avgSpeed: '21',
        speedDiff: '↓ 24% from normal',
        congestion: 'HIGH',
        accuracy: '95.2%',
        roads: [
            { name: 'Silk Board', type: 'Outer Ring Rd Junction', status: 'HIGH', speed: 12, veh: 2100, progress: 96, note: 'Severe gridlock at central interchange' },
            { name: 'Outer Ring Road', type: 'IT Corridor', status: 'HIGH', speed: 19, veh: 1750, progress: 86, note: 'Heavy peak queue along Marathahalli' },
            { name: 'Hosur Road', type: 'Express Arterial', status: 'MODERATE', speed: 32, veh: 1120, progress: 58, note: 'Slow moving commercial freight' },
            { name: 'MG Road', type: 'CBD Arterial', status: 'LOW', speed: 42, veh: 680, progress: 30, note: 'Metro feeder flow steady' }
        ],
        chartData: [520, 1100, 1890, 1350, 950, 1420, 2050, 1680, 980]
    },
    'Hyderabad': {
        traffic: '1,310',
        avgSpeed: '36',
        speedDiff: '↓ 5% from normal',
        congestion: 'MODERATE',
        accuracy: '93.8%',
        roads: [
            { name: 'Hitec City Main', type: 'Cyber Corridor', status: 'HIGH', speed: 22, veh: 1480, progress: 79, note: 'Tech park commuter surge' },
            { name: 'Gachibowli Flyover', type: 'Ring Connector', status: 'MODERATE', speed: 35, veh: 1020, progress: 50, note: 'Steady movement towards ORR' },
            { name: 'Banjara Hills Rd 1', type: 'Urban Commercial', status: 'LOW', speed: 45, veh: 590, progress: 28, note: 'Flow optimal' },
            { name: 'Begumpet Airport Rd', type: 'Primary Corridor', status: 'MODERATE', speed: 33, veh: 940, progress: 52, note: 'Traffic steady' }
        ],
        chartData: [410, 820, 1420, 990, 680, 1050, 1560, 1280, 760]
    },
    'Coimbatore': {
        traffic: '780',
        avgSpeed: '44',
        speedDiff: '↑ 3% from normal',
        congestion: 'LOW',
        accuracy: '96.1%',
        roads: [
            { name: 'Avinashi Road', type: 'Airport Corridor', status: 'MODERATE', speed: 38, veh: 890, progress: 48, note: 'Flyover construction lane merge' },
            { name: 'Trichy Road', type: 'Arterial Link', status: 'LOW', speed: 46, veh: 580, progress: 24, note: 'Smooth progression' },
            { name: 'Mettupalayam Rd', type: 'Northern Arterial', status: 'LOW', speed: 49, veh: 510, progress: 20, note: 'No bottlenecks detected' },
            { name: 'Gandhipuram Hub', type: 'Central Ring', status: 'MODERATE', speed: 32, veh: 740, progress: 44, note: 'Bus terminal convergence' }
        ],
        chartData: [280, 540, 980, 710, 480, 690, 1020, 820, 460]
    },
    'Madurai': {
        traffic: '690',
        avgSpeed: '41',
        speedDiff: '↓ 2% from normal',
        congestion: 'LOW',
        accuracy: '95.0%',
        roads: [
            { name: 'KK Nagar Main', type: 'Collector Arterial', status: 'LOW', speed: 45, veh: 490, progress: 22, note: 'Clear road conditions' },
            { name: 'Simmakkal Ring', type: 'Old City Corridor', status: 'MODERATE', speed: 28, veh: 820, progress: 54, note: 'Market area pedestrian density' },
            { name: 'Bypass Road', type: 'National Highway Link', status: 'LOW', speed: 52, veh: 410, progress: 18, note: 'High speed transit' },
            { name: 'Goripalayam Jct', type: 'Central Bridge Hub', status: 'MODERATE', speed: 30, veh: 780, progress: 50, note: 'Moderate intersection queues' }
        ],
        chartData: [230, 480, 890, 620, 410, 590, 920, 730, 390]
    }
};

// Historical traffic log records (12 realistic rows)
const HISTORICAL_DATA_STORE = [
    { id: 1, date: '2026-08-25', time: '08:30', location: 'Anna Salai', vehicles: 1540, speed: 17, weather: 'Clear', congestion: 'HIGH' },
    { id: 2, date: '2026-08-25', time: '09:15', location: 'OMR', vehicles: 1210, speed: 26, weather: 'Cloudy', congestion: 'MODERATE' },
    { id: 3, date: '2026-08-25', time: '10:00', location: 'ECR', vehicles: 590, speed: 50, weather: 'Clear', congestion: 'LOW' },
    { id: 4, date: '2026-08-25', time: '11:30', location: 'Mount Road', vehicles: 1390, speed: 21, weather: 'Clear', congestion: 'HIGH' },
    { id: 5, date: '2026-08-25', time: '13:00', location: 'Guindy', vehicles: 710, speed: 42, weather: 'Cloudy', congestion: 'LOW' },
    { id: 6, date: '2026-08-24', time: '18:45', location: 'Anna Salai', vehicles: 1680, speed: 14, weather: 'Rain', congestion: 'HIGH' },
    { id: 7, date: '2026-08-24', time: '19:30', location: 'OMR', vehicles: 1450, speed: 22, weather: 'Rain', congestion: 'HIGH' },
    { id: 8, date: '2026-08-24', time: '20:15', location: 'Velachery', vehicles: 1100, speed: 29, weather: 'Heavy Rain', congestion: 'MODERATE' },
    { id: 9, date: '2026-08-24', time: '14:20', location: 'ECR', vehicles: 640, speed: 48, weather: 'Clear', congestion: 'LOW' },
    { id: 10, date: '2026-08-23', time: '17:50', location: 'Mount Road', vehicles: 1520, speed: 19, weather: 'Clear', congestion: 'HIGH' },
    { id: 11, date: '2026-08-23', time: '09:00', location: 'Guindy', vehicles: 1380, speed: 23, weather: 'Cloudy', congestion: 'HIGH' },
    { id: 12, date: '2026-08-23', time: '12:00', location: 'Velachery', vehicles: 680, speed: 44, weather: 'Clear', congestion: 'LOW' }
];

// Active filtered data for historical table
let currentTableData = [...HISTORICAL_DATA_STORE];
let currentPage = 1;
const rowsPerPage = 6;
let sortColumn = 0;
let sortAscending = true;

// Chart instance reference
let trafficForecastChart = null;

/* ==========================================================================
   2. Greeting, Date & UI Setup
   ========================================================================== */
function initGreetingAndDate() {
    const greetingEl = document.getElementById('greetingText');
    const dateEl = document.getElementById('currentDateDisplay');
    
    const now = new Date();
    const hour = now.getHours();
    
    // Dynamic greeting based on current local hour
    let greeting = 'Good Morning 👋';
    if (hour >= 12 && hour < 17) {
        greeting = 'Good Afternoon ☀️';
    } else if (hour >= 17 && hour < 21) {
        greeting = 'Good Evening 🌇';
    } else if (hour >= 21 || hour < 5) {
        greeting = 'Good Night 🌙';
    }
    
    if (greetingEl) greetingEl.textContent = greeting;
    
    // Formatted current date
    const options = { weekday: 'long', year: 'numeric', month: 'short', day: 'numeric' };
    if (dateEl) dateEl.textContent = now.toLocaleDateString('en-US', options);
}

function initPredictionDateDefault() {
    const dateInput = document.getElementById('predDate');
    if (dateInput) {
        const today = new Date().toISOString().split('T')[0];
        dateInput.value = today;
    }
}

/* ==========================================================================
   3. Chart.js Traffic Volume Forecast Implementation
   ========================================================================== */
function initTrafficChart(city = 'Chennai') {
    const ctx = document.getElementById('trafficForecastChart');
    if (!ctx) return;

    const isDark = getActiveTheme() === 'dark';
    const gridColor = isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(226, 232, 240, 0.6)';
    const textColor = isDark ? '#94a3b8' : '#64748b';
    const tooltipBg = isDark ? '#0b1120' : '#0f172a';

    const timeLabels = ['06:00', '08:00', '10:00', '12:00', '14:00', '16:00', '18:00', '20:00', '22:00'];
    const profile = CITY_PROFILES[city] || CITY_PROFILES['Chennai'];
    const fullData = profile.chartData;

    // Split historical data (indices 0 to 4: 06:00 to 14:00)
    const historicalData = [fullData[0], fullData[1], fullData[2], fullData[3], fullData[4], null, null, null, null];
    
    // Predicted data (indices 4 to 8: 14:00 to 22:00 connects seamlessly at index 4)
    const predictedData = [null, null, null, null, fullData[4], fullData[5], fullData[6], fullData[7], fullData[8]];

    if (trafficForecastChart) {
        trafficForecastChart.destroy();
    }

    const canvasContext = ctx.getContext('2d');

    // Gradient fill for historical dataset
    const blueGradient = canvasContext.createLinearGradient(0, 0, 0, 300);
    blueGradient.addColorStop(0, 'rgba(37, 99, 235, 0.35)');
    blueGradient.addColorStop(1, 'rgba(37, 99, 235, 0.0)');

    // Gradient fill for predicted dataset
    const orangeGradient = canvasContext.createLinearGradient(0, 0, 0, 300);
    orangeGradient.addColorStop(0, 'rgba(245, 158, 11, 0.35)');
    orangeGradient.addColorStop(1, 'rgba(245, 158, 11, 0.0)');

    trafficForecastChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: timeLabels,
            datasets: [
                {
                    label: 'Historical Traffic (Logged)',
                    data: historicalData,
                    borderColor: '#2563eb',
                    backgroundColor: blueGradient,
                    borderWidth: 3,
                    fill: true,
                    tension: 0.4,
                    pointRadius: 5,
                    pointHoverRadius: 7,
                    pointBackgroundColor: '#2563eb',
                    pointBorderColor: '#ffffff',
                    pointBorderWidth: 2
                },
                {
                    label: 'AI Predicted Traffic (Forecast)',
                    data: predictedData,
                    borderColor: '#f59e0b',
                    backgroundColor: orangeGradient,
                    borderWidth: 3,
                    borderDash: [6, 6],
                    fill: true,
                    tension: 0.4,
                    pointRadius: 5,
                    pointHoverRadius: 7,
                    pointBackgroundColor: '#f59e0b',
                    pointBorderColor: '#ffffff',
                    pointBorderWidth: 2
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            interaction: {
                mode: 'index',
                intersect: false
            },
            plugins: {
                legend: {
                    display: false // Using custom UI badge legend
                },
                tooltip: {
                    backgroundColor: tooltipBg,
                    titleColor: '#ffffff',
                    bodyColor: '#e2e8f0',
                    padding: 12,
                    boxPadding: 6,
                    usePointStyle: true,
                    callbacks: {
                        label: function(context) {
                            if (context.raw !== null) {
                                return ` ${context.dataset.label.split(' ')[0]}: ${context.raw.toLocaleString()} vehicles/hr`;
                            }
                            return null;
                        }
                    }
                }
            },
            scales: {
                x: {
                    grid: {
                        color: gridColor,
                        drawBorder: false
                    },
                    ticks: {
                        color: textColor,
                        font: { family: 'Plus Jakarta Sans', size: 12, weight: 600 }
                    }
                },
                y: {
                    title: {
                        display: true,
                        text: 'Vehicles per hour',
                        color: textColor,
                        font: { family: 'Plus Jakarta Sans', size: 12, weight: 600 }
                    },
                    grid: {
                        color: gridColor,
                        drawBorder: false
                    },
                    ticks: {
                        color: textColor,
                        font: { family: 'Plus Jakarta Sans', size: 12 }
                    },
                    min: 0,
                    suggestedMax: 2200
                }
            }
        }
    });
}

function updateTrafficChartTheme(theme) {
    if (!trafficForecastChart) return;
    const isDark = theme === 'dark';
    const gridColor = isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(226, 232, 240, 0.6)';
    const textColor = isDark ? '#94a3b8' : '#64748b';
    const tooltipBg = isDark ? '#0b1120' : '#0f172a';

    if (trafficForecastChart.options.scales.x) {
        trafficForecastChart.options.scales.x.grid.color = gridColor;
        trafficForecastChart.options.scales.x.ticks.color = textColor;
    }
    if (trafficForecastChart.options.scales.y) {
        trafficForecastChart.options.scales.y.grid.color = gridColor;
        trafficForecastChart.options.scales.y.ticks.color = textColor;
        if (trafficForecastChart.options.scales.y.title) {
            trafficForecastChart.options.scales.y.title.color = textColor;
        }
    }
    if (trafficForecastChart.options.plugins && trafficForecastChart.options.plugins.tooltip) {
        trafficForecastChart.options.plugins.tooltip.backgroundColor = tooltipBg;
    }
    trafficForecastChart.update();
}

window.addEventListener('themeChanged', (e) => {
    const theme = e.detail?.theme || 'light';
    updateTrafficChartTheme(theme);
});

/* ==========================================================================
   4. AI Traffic Prediction Engine & FastAPI Integration
   ========================================================================== */
const API_BASE_URL = 'http://127.0.0.1:8000';
let isBackendLive = false;

// Check Backend Health on load
async function checkBackendHealth() {
    try {
        const res = await fetch(`${API_BASE_URL}/api/health`, { method: 'GET', headers: { 'Accept': 'application/json' } });
        if (res.ok) {
            isBackendLive = true;
            const statusLabel = document.querySelector('.status-indicator-pill .status-label');
            if (statusLabel) {
                statusLabel.textContent = 'System Online • ML Backend (Port 8000)';
            }
            console.log('SmartTraffic AI: Connected to Python FastAPI backend.');
        }
    } catch (err) {
        isBackendLive = false;
        console.log('SmartTraffic AI: Backend not detected, running in client-side heuristic mode.');
    }
}
checkBackendHealth();

const predictionForm = document.getElementById('trafficPredictionForm');
if (predictionForm) {
    predictionForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const location = document.getElementById('predLocation').value;
        const date = document.getElementById('predDate').value;
        const time = document.getElementById('predTime').value;
        const weather = document.getElementById('predWeather').value;
        const dayType = document.getElementById('predDayType').value;
        const roadType = document.getElementById('predRoadType').value;
        
        // Trigger Loading UI State
        const loader = document.getElementById('predictionLoader');
        const output = document.getElementById('predictionOutputContent');
        const submitBtn = document.getElementById('btnPredictTraffic');
        
        loader.classList.remove('d-none');
        output.classList.add('d-none');
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>AI Model Inferencing...';
        
        const payload = {
            location: location,
            date: date,
            time: time,
            weather: weather,
            day_type: dayType,
            road_type: roadType
        };

        const startTime = Date.now();
        let predictionResult = null;
        let usedBackend = false;

        try {
            // Attempt live API request with a 2.5s timeout
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 2500);

            const res = await fetch(`${API_BASE_URL}/api/predict`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload),
                signal: controller.signal
            });
            clearTimeout(timeoutId);

            if (res.ok) {
                const data = await res.json();
                predictionResult = {
                    volume: data.predicted_volume,
                    speed: data.expected_speed,
                    congestionLevel: data.congestion_level,
                    riskPercentage: data.risk_percentage,
                    confidenceScore: data.confidence_score,
                    insightTitle: data.advisory.title,
                    insightDesc: data.advisory.description,
                    isLiveBackend: true,
                    modelName: data.model_info.name
                };
                usedBackend = true;
            }
        } catch (err) {
            // Backend offline or timeout -> fallback to client engine
            usedBackend = false;
        }

        // Fallback calculation if backend was unreachable
        if (!predictionResult) {
            predictionResult = calculateRealisticTrafficPrediction(location, time, weather, dayType, roadType);
            predictionResult.isLiveBackend = false;
        }

        // Ensure minimum 1.2s delay for visual feedback
        const elapsed = Date.now() - startTime;
        const remainingDelay = Math.max(0, 1200 - elapsed);

        setTimeout(() => {
            renderPredictionResults(location, time, dayType, predictionResult);
            
            // Restore UI state
            loader.classList.add('d-none');
            output.classList.remove('d-none');
            submitBtn.disabled = false;
            submitBtn.innerHTML = '<i class="bi bi-cpu-fill me-2"></i>Predict Traffic';
            
            // Trigger Toast
            const sourceTag = usedBackend ? 'FastAPI ML Core' : 'Client Simulation';
            showGenericToast(`Prediction generated via ${sourceTag} for ${location} (${predictionResult.congestionLevel})`);
        }, remainingDelay);
    });
}

/**
 * Realistic heuristic formula representing ML neural weights:
 * Accounts for Peak Hours, Weather Impact, Weekend drops, and Junction bottlenecks.
 */
function calculateRealisticTrafficPrediction(location, timeStr, weather, dayType, roadType) {
    const [hours, minutes] = timeStr.split(':').map(Number);
    const timeDecimal = hours + (minutes / 60);

    // 1. Baseline volume from Time-of-Day curve
    let baseVolume = 700;
    let baseSpeed = 44;

    // Morning Peak: 08:00 to 10:30
    if (timeDecimal >= 8 && timeDecimal <= 10.5) {
        baseVolume = 1450 + Math.floor(Math.random() * 200);
        baseSpeed = 22;
    }
    // Evening Peak: 17:00 to 20:30
    else if (timeDecimal >= 17 && timeDecimal <= 20.5) {
        baseVolume = 1580 + Math.floor(Math.random() * 240);
        baseSpeed = 19;
    }
    // Mid-day: 11:00 to 16:00
    else if (timeDecimal > 10.5 && timeDecimal < 17) {
        baseVolume = 950 + Math.floor(Math.random() * 150);
        baseSpeed = 34;
    }
    // Late Night / Early Morning: 22:00 to 06:00
    else if (timeDecimal >= 22 || timeDecimal < 6) {
        baseVolume = 320 + Math.floor(Math.random() * 120);
        baseSpeed = 52;
    }
    // Shoulder periods (06:00-08:00 & 20:30-22:00)
    else {
        baseVolume = 850 + Math.floor(Math.random() * 100);
        baseSpeed = 38;
    }

    // 2. Weather Impact Modifier
    if (weather === 'Rain') {
        baseVolume = Math.round(baseVolume * 1.08);
        baseSpeed = Math.round(baseSpeed * 0.75); // 25% speed slowdown
    } else if (weather === 'Heavy Rain') {
        baseVolume = Math.round(baseVolume * 1.15);
        baseSpeed = Math.round(baseSpeed * 0.55); // 45% speed slowdown
    }

    // 3. Day Type Modifier
    if (dayType === 'Weekend') {
        baseVolume = Math.round(baseVolume * 0.85);
        baseSpeed = Math.round(baseSpeed * 1.12);
    } else if (dayType === 'Holiday') {
        baseVolume = Math.round(baseVolume * 0.72);
        baseSpeed = Math.round(baseSpeed * 1.25);
    }

    // 4. Road Type Modifier
    if (roadType === 'Highway') {
        baseVolume = Math.round(baseVolume * 1.2);
        baseSpeed = Math.min(65, Math.round(baseSpeed * 1.3));
    } else if (roadType === 'Junction') {
        baseSpeed = Math.max(12, Math.round(baseSpeed * 0.7));
    } else if (roadType === 'Residential') {
        baseVolume = Math.round(baseVolume * 0.5);
        baseSpeed = Math.min(30, baseSpeed);
    }

    // 5. Determine Congestion Level and Risk Factor %
    let congestionLevel = 'LOW';
    let riskPercentage = 30;
    let insightDesc = 'Traffic volume is within optimal capacity. Steady throughput expected.';
    let insightTitle = 'Smooth Flow Projected:';

    if (baseVolume >= 1350 || baseSpeed <= 22) {
        congestionLevel = 'HIGH';
        riskPercentage = Math.min(96, Math.floor(75 + (baseVolume / 70)));
        insightDesc = `Severe arterial load forecasted. AI recommends dispatching traffic signal priority timing (+15s green wave).`;
        insightTitle = 'High Congestion Warning:';
    } else if (baseVolume >= 850 || baseSpeed <= 33) {
        congestionLevel = 'MODERATE';
        riskPercentage = Math.floor(45 + (baseVolume / 100));
        insightDesc = 'Moderate queueing likely at major intersections. Consider alternate radial routes if travelling urgent.';
        insightTitle = 'Moderate Flow Alert:';
    }

    return {
        volume: baseVolume,
        speed: baseSpeed,
        congestionLevel: congestionLevel,
        riskPercentage: riskPercentage,
        insightTitle: insightTitle,
        insightDesc: insightDesc
    };
}

function renderPredictionResults(location, time, dayType, result) {
    document.getElementById('resLocationTitle').textContent = `${location}`;
    document.getElementById('resTimestamp').textContent = `${time} (${dayType})`;
    document.getElementById('resVolume').textContent = result.volume.toLocaleString();
    document.getElementById('resSpeed').textContent = result.speed;
    
    // Congestion Badge & Colors
    const congBadge = document.getElementById('resCongestion');
    const progressBar = document.getElementById('resProgressBar');
    const riskFactorText = document.getElementById('resRiskFactor');
    
    congBadge.textContent = result.congestionLevel;
    riskFactorText.textContent = `${result.riskPercentage}% (${result.congestionLevel === 'HIGH' ? 'High Risk' : result.congestionLevel === 'MODERATE' ? 'Moderate Risk' : 'Low Risk'})`;
    progressBar.style.width = `${result.riskPercentage}%`;

    // Remove existing colors
    congBadge.className = 'badge fs-6 px-3 py-1 rounded-pill';
    progressBar.className = 'progress-bar progress-bar-striped progress-bar-animated';
    riskFactorText.className = 'fw-bold';

    if (result.congestionLevel === 'HIGH') {
        congBadge.classList.add('bg-danger', 'text-white');
        progressBar.classList.add('bg-danger');
        riskFactorText.classList.add('text-danger');
    } else if (result.congestionLevel === 'MODERATE') {
        congBadge.classList.add('bg-warning', 'text-dark');
        progressBar.classList.add('bg-warning');
        riskFactorText.classList.add('text-warning-emphasis');
    } else {
        congBadge.classList.add('bg-success', 'text-white');
        progressBar.classList.add('bg-success');
        riskFactorText.classList.add('text-success');
    }

    // AI Insight text
    document.getElementById('resInsightTitle').textContent = result.insightTitle;
    document.getElementById('resInsightDesc').textContent = result.insightDesc;

    // Model Source Footnote
    const footnoteEl = document.querySelector('#predictionResultBox .text-muted.smaller.fst-italic');
    if (footnoteEl) {
        if (result.isLiveBackend) {
            footnoteEl.innerHTML = `<i class="bi bi-cpu-fill text-success me-1"></i>Live ML Inference &bull; Model: <strong>${result.modelName || 'Random Forest Multi-Output Pipeline'}</strong> (Confidence: ${result.confidenceScore || 95}%)`;
        } else {
            footnoteEl.innerHTML = `<i class="bi bi-info-circle me-1"></i>Client Simulation mode &bull; Start Python FastAPI backend on port 8000 for live ML.`;
        }
    }
}

/* ==========================================================================
   5. City Switcher & Summary Card Telemetry Updates
   ========================================================================== */
function initCitySelector() {
    const selector = document.getElementById('citySelector');
    if (!selector) return;

    selector.addEventListener('change', (e) => {
        const selectedCity = e.target.value;
        updateCityTelemetry(selectedCity);
        showGenericToast(`Switched active monitoring zone to ${selectedCity}`);
    });
}

function updateCityTelemetry(city) {
    const profile = CITY_PROFILES[city] || CITY_PROFILES['Chennai'];

    // Update Summary cards
    document.getElementById('statCurrentTraffic').innerHTML = `${profile.traffic} <span class="stat-unit">vehicles/hr</span>`;
    document.getElementById('statAvgSpeed').innerHTML = `${profile.avgSpeed} <span class="stat-unit">km/h</span>`;
    document.getElementById('statSpeedStatus').innerHTML = `<i class="bi bi-speedometer me-1"></i>${profile.speedDiff}`;
    document.getElementById('statCongestionLevel').textContent = profile.congestion;
    document.getElementById('statAccuracy').textContent = profile.accuracy;

    // Update Road Status Overview Cards
    const container = document.getElementById('roadCardsContainer');
    if (container && profile.roads) {
        container.innerHTML = '';
        profile.roads.forEach(road => {
            let badgeClass = 'bg-danger text-white';
            let borderClass = 'border-danger-subtle';
            let barClass = 'bg-danger';
            let noteClass = 'text-danger';
            let dotIcon = 'bi-exclamation-triangle-fill';

            if (road.status === 'MODERATE') {
                badgeClass = 'bg-warning text-dark';
                borderClass = 'border-warning-subtle';
                barClass = 'bg-warning';
                noteClass = 'text-warning-emphasis';
                dotIcon = 'bi-clock-history';
            } else if (road.status === 'LOW') {
                badgeClass = 'bg-success text-white';
                borderClass = 'border-success-subtle';
                barClass = 'bg-success';
                noteClass = 'text-success';
                dotIcon = 'bi-check2-circle';
            }

            const cardHtml = `
                <div class="col-12 col-sm-6 col-xl-3">
                    <div class="road-status-card p-3 rounded-4 border h-100 position-relative ${borderClass}">
                        <div class="d-flex justify-content-between align-items-start mb-2">
                            <div>
                                <h5 class="fw-bold text-primary-theme mb-0">${road.name}</h5>
                                <span class="text-muted smaller">${road.type}</span>
                            </div>
                            <span class="badge ${badgeClass} rounded-pill px-3 py-1 fw-bold">${road.status}</span>
                        </div>
                        <div class="my-3">
                            <div class="d-flex justify-content-between small text-muted mb-1">
                                <span>Speed: <strong class="text-primary-theme">${road.speed} km/h</strong></span>
                                <span>Vehicles: <strong class="text-primary-theme">${road.veh}/hr</strong></span>
                            </div>
                            <div class="progress" style="height: 6px;">
                                <div class="progress-bar ${barClass}" style="width: ${road.progress}%"></div>
                            </div>
                        </div>
                        <div class="d-flex align-items-center gap-2 smaller ${noteClass}">
                            <i class="bi ${dotIcon}"></i>
                            <span>${road.note}</span>
                        </div>
                    </div>
                </div>
            `;
            container.insertAdjacentHTML('beforeend', cardHtml);
        });
    }

    // Re-render Forecast Chart
    initTrafficChart(city);
}

function refreshLiveRoadStatus() {
    const city = document.getElementById('citySelector')?.value || 'Chennai';
    updateCityTelemetry(city);
    showGenericToast('Telemetry feeds refreshed from edge road sensors.');
}

/* ==========================================================================
   6. Historical Data Table Management (Search, Filter, Sort, Pagination)
   ========================================================================== */
function initHistoricalTable() {
    const searchInput = document.getElementById('tableSearchInput');
    const locFilter = document.getElementById('tableFilterLocation');
    const congFilter = document.getElementById('tableFilterCongestion');
    const globalSearch = document.getElementById('globalSearchInput');

    if (searchInput) searchInput.addEventListener('input', handleTableFilter);
    if (locFilter) locFilter.addEventListener('change', handleTableFilter);
    if (congFilter) congFilter.addEventListener('change', handleTableFilter);
    
    if (globalSearch) {
        globalSearch.addEventListener('input', (e) => {
            if (searchInput) {
                searchInput.value = e.target.value;
                handleTableFilter();
                // Smooth scroll to table if user searches globally
                if (e.target.value.length > 2) {
                    document.getElementById('historical-section')?.scrollIntoView({ behavior: 'smooth' });
                }
            }
        });
    }

    renderTableRows();
}

function handleTableFilter() {
    const searchTerm = (document.getElementById('tableSearchInput')?.value || '').toLowerCase();
    const locValue = document.getElementById('tableFilterLocation')?.value || 'ALL';
    const congValue = document.getElementById('tableFilterCongestion')?.value || 'ALL';

    currentTableData = HISTORICAL_DATA_STORE.filter(item => {
        const matchesSearch = 
            item.date.toLowerCase().includes(searchTerm) ||
            item.time.toLowerCase().includes(searchTerm) ||
            item.location.toLowerCase().includes(searchTerm) ||
            item.weather.toLowerCase().includes(searchTerm) ||
            item.congestion.toLowerCase().includes(searchTerm);

        const matchesLoc = (locValue === 'ALL') || (item.location.toLowerCase().includes(locValue.toLowerCase()));
        const matchesCong = (congValue === 'ALL') || (item.congestion === congValue);

        return matchesSearch && matchesLoc && matchesCong;
    });

    currentPage = 1;
    renderTableRows();
}

function renderTableRows() {
    const tbody = document.getElementById('historicalTableBody');
    if (!tbody) return;

    tbody.innerHTML = '';

    if (currentTableData.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="7" class="text-center py-4 text-muted">
                    <i class="bi bi-search fs-3 d-block mb-2"></i>
                    No matching historical records found for the applied filters.
                </td>
            </tr>
        `;
        renderPaginationControls(0);
        return;
    }

    // Pagination slice
    const startIndex = (currentPage - 1) * rowsPerPage;
    const endIndex = Math.min(startIndex + rowsPerPage, currentTableData.length);
    const paginatedItems = currentTableData.slice(startIndex, endIndex);

    paginatedItems.forEach(item => {
        let badgeClass = 'bg-danger text-white';
        if (item.congestion === 'MODERATE') badgeClass = 'bg-warning text-dark';
        if (item.congestion === 'LOW') badgeClass = 'bg-success text-white';

        let weatherIcon = 'bi-brightness-high-fill text-warning';
        if (item.weather === 'Cloudy') weatherIcon = 'bi-cloud-sun-fill text-secondary';
        if (item.weather.includes('Rain')) weatherIcon = 'bi-cloud-rain-heavy-fill text-primary';

        const row = `
            <tr>
                <td class="fw-semibold"><i class="bi bi-calendar-event me-2 text-muted"></i>${item.date}</td>
                <td>${item.time}</td>
                <td><span class="fw-bold text-primary-theme">${item.location}</span></td>
                <td>${item.vehicles.toLocaleString()} veh/hr</td>
                <td><span class="badge theme-badge-subtle">${item.speed} km/h</span></td>
                <td><i class="bi ${weatherIcon} me-1"></i>${item.weather}</td>
                <td><span class="badge ${badgeClass} px-2 py-1 rounded-pill">${item.congestion}</span></td>
            </tr>
        `;
        tbody.insertAdjacentHTML('beforeend', row);
    });

    renderPaginationControls(currentTableData.length);
}

function renderPaginationControls(totalItems) {
    const infoEl = document.getElementById('tablePaginationInfo');
    const navEl = document.getElementById('tablePaginationNav');
    if (!infoEl || !navEl) return;

    if (totalItems === 0) {
        infoEl.textContent = 'Showing 0 entries';
        navEl.innerHTML = '';
        return;
    }

    const totalPages = Math.ceil(totalItems / rowsPerPage);
    const startNum = ((currentPage - 1) * rowsPerPage) + 1;
    const endNum = Math.min(currentPage * rowsPerPage, totalItems);

    infoEl.textContent = `Showing ${startNum} to ${endNum} of ${totalItems} records`;

    let paginationHtml = `
        <li class="page-item ${currentPage === 1 ? 'disabled' : ''}">
            <a class="page-link" href="javascript:void(0)" onclick="changeTablePage(${currentPage - 1})">&laquo;</a>
        </li>
    `;

    for (let i = 1; i <= totalPages; i++) {
        paginationHtml += `
            <li class="page-item ${i === currentPage ? 'active' : ''}">
                <a class="page-link" href="javascript:void(0)" onclick="changeTablePage(${i})">${i}</a>
            </li>
        `;
    }

    paginationHtml += `
        <li class="page-item ${currentPage === totalPages ? 'disabled' : ''}">
            <a class="page-link" href="javascript:void(0)" onclick="changeTablePage(${currentPage + 1})">&raquo;</a>
        </li>
    `;

    navEl.innerHTML = paginationHtml;
}

function changeTablePage(page) {
    const totalPages = Math.ceil(currentTableData.length / rowsPerPage);
    if (page < 1 || page > totalPages) return;
    currentPage = page;
    renderTableRows();
}

function resetTableFilters() {
    const searchInput = document.getElementById('tableSearchInput');
    const locFilter = document.getElementById('tableFilterLocation');
    const congFilter = document.getElementById('tableFilterCongestion');

    if (searchInput) searchInput.value = '';
    if (locFilter) locFilter.value = 'ALL';
    if (congFilter) congFilter.value = 'ALL';

    currentTableData = [...HISTORICAL_DATA_STORE];
    currentPage = 1;
    renderTableRows();
    showGenericToast('Historical table filters reset.');
}

function sortTable(columnIndex) {
    if (sortColumn === columnIndex) {
        sortAscending = !sortAscending;
    } else {
        sortColumn = columnIndex;
        sortAscending = true;
    }

    currentTableData.sort((a, b) => {
        let valA, valB;
        if (columnIndex === 0) { valA = a.date; valB = b.date; }
        else if (columnIndex === 1) { valA = a.time; valB = b.time; }
        else if (columnIndex === 2) { valA = a.location; valB = b.location; }
        else if (columnIndex === 3) { valA = a.vehicles; valB = b.vehicles; }
        else if (columnIndex === 4) { valA = a.speed; valB = b.speed; }

        if (valA < valB) return sortAscending ? -1 : 1;
        if (valA > valB) return sortAscending ? 1 : -1;
        return 0;
    });

    renderTableRows();
}

function exportHistoricalData() {
    let csvContent = 'data:text/csv;charset=utf-8,';
    csvContent += 'Date,Time,Location,Vehicle Count,Average Speed,Weather,Congestion\n';

    currentTableData.forEach(row => {
        csvContent += `${row.date},${row.time},"${row.location}",${row.vehicles},${row.speed},"${row.weather}",${row.congestion}\n`;
    });

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `smarttraffic_historical_logs_${new Date().toISOString().slice(0,10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    showGenericToast('Historical traffic dataset exported to CSV.');
}

/* ==========================================================================
   7. Map Simulation Controls & Alerts Feed
   ========================================================================== */
function simulateMapZoom(direction) {
    showGenericToast(`Simulated map zoom ${direction.toUpperCase()} (${direction === 'in' ? '14x Street Level' : '10x City Overview'})`);
}

let heatmapEnabled = false;
function toggleMapHeatmap() {
    heatmapEnabled = !heatmapEnabled;
    const btn = document.getElementById('btnToggleHeatmap');
    if (btn) {
        btn.classList.toggle('btn-primary', heatmapEnabled);
        btn.classList.toggle('btn-dark-glass', !heatmapEnabled);
    }
    showGenericToast(heatmapEnabled ? 'Congestion density heatmap layer activated' : 'Standard vector corridor layer activated');
}

function simulateNewAlert() {
    const alertsContainer = document.getElementById('alertsContainer');
    if (!alertsContainer) return;

    const sampleLocations = ['Guindy Flyover', 'Koyambedu Hub', 'Velachery Bypass', 'Poonamallee High Rd'];
    const randomLoc = sampleLocations[Math.floor(Math.random() * sampleLocations.length)];
    
    const newAlertHtml = `
        <div class="alert-feed-item alert-high p-3 rounded-3 mb-3 border position-relative" style="animation: alertBlink 1s 1;">
            <div class="d-flex gap-3">
                <div class="alert-icon-box text-danger">
                    <i class="bi bi-exclamation-diamond-fill fs-4"></i>
                </div>
                <div class="flex-grow-1">
                    <div class="d-flex justify-content-between align-items-center mb-1">
                        <span class="badge bg-danger text-white rounded-pill smaller">HIGH (LIVE)</span>
                        <span class="smaller text-muted">Just now</span>
                    </div>
                    <h6 class="fw-bold text-primary-theme mb-1">Sudden Queue Surge at ${randomLoc}</h6>
                    <p class="smaller text-muted mb-0">Vehicle volume spiked abruptly. Rerouting algorithms calculating alternatives.</p>
                </div>
            </div>
        </div>
    `;

    alertsContainer.insertAdjacentHTML('afterbegin', newAlertHtml);
    showGenericToast(`New live alert received for ${randomLoc}!`);
}

/* ==========================================================================
   8. Route Selection & Toast Notifications
   ========================================================================== */
function selectRouteToast(routeName) {
    const modalEl = document.getElementById('alternativeRoutesModal');
    if (modalEl) {
        const modalInstance = bootstrap.Modal.getInstance(modalEl);
        if (modalInstance) modalInstance.hide();
    }
    showGenericToast(`Route selected: ${routeName}. GPS guidance active.`);
}

function showGenericToast(message) {
    const toastEl = document.getElementById('appToast');
    const toastMsgEl = document.getElementById('toastMessage');
    if (!toastEl || !toastMsgEl) return;

    toastMsgEl.innerHTML = `
        <i class="bi bi-info-circle-fill text-info fs-5"></i>
        <span>${message}</span>
    `;

    const bsToast = new bootstrap.Toast(toastEl, { delay: 3500 });
    bsToast.show();
}

function resetDashboardDemo() {
    const citySelector = document.getElementById('citySelector');
    if (citySelector) citySelector.value = 'Chennai';
    updateCityTelemetry('Chennai');
    resetTableFilters();
    showGenericToast('SmartTraffic AI demo state reset to baseline.');
}

/* ==========================================================================
   9. Mobile Sidebar Drawer & Nav Highlighting
   ========================================================================== */
function initMobileSidebar() {
    const sidebar = document.getElementById('appSidebar');
    const backdrop = document.getElementById('sidebarBackdrop');
    const openBtn = document.getElementById('openSidebarBtn');
    const closeBtn = document.getElementById('closeSidebarBtn');

    if (openBtn) {
        openBtn.addEventListener('click', () => {
            sidebar?.classList.add('show');
            backdrop?.classList.add('show');
        });
    }

    const closeSidebar = () => {
        sidebar?.classList.remove('show');
        backdrop?.classList.remove('show');
    };

    if (closeBtn) closeBtn.addEventListener('click', closeSidebar);
    if (backdrop) backdrop.addEventListener('click', closeSidebar);
}

function initNavigationHighlighting() {
    const navLinks = document.querySelectorAll('.sidebar-nav .nav-link:not([data-bs-toggle])');
    navLinks.forEach(link => {
        link.addEventListener('click', function() {
            navLinks.forEach(l => l.classList.remove('active'));
            this.classList.add('active');

            // Close sidebar on mobile after clicking link
            if (window.innerWidth < 992) {
                document.getElementById('appSidebar')?.classList.remove('show');
                document.getElementById('sidebarBackdrop')?.classList.remove('show');
            }
        });
    });
}
