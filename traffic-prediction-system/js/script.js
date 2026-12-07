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
    initPageRouter();
    // 2. Initialize active city telemetry across all features
    updateCityTelemetry('Chennai');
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
        locations: [
            'Anna Salai',
            'OMR (IT Corridor)',
            'ECR (Coastal Road)',
            'Mount Road',
            'Guindy Junction',
            'GST Road',
            'Velachery Main Road',
            'Outer Ring Road'
        ],
        roads: [
            { name: 'Anna Salai', type: 'Central Arterial', status: 'HIGH', speed: 18, veh: 1520, progress: 88, note: 'Heavy bottleneck near Gemini junction' },
            { name: 'OMR', type: 'IT Expressway', status: 'MODERATE', speed: 31, veh: 980, progress: 55, note: 'Moderate flow near Sholinganallur' },
            { name: 'ECR', type: 'East Coast Road', status: 'LOW', speed: 48, veh: 620, progress: 25, note: 'Free flowing coastal highway' },
            { name: 'Mount Road', type: 'Inner Radial Sector', status: 'HIGH', speed: 20, veh: 1430, progress: 82, note: 'Heavy density at Guindy flyover' }
        ],
        chartData: [450, 890, 1580, 1100, 720, 1150, 1720, 1420, 850],
        peakStats: {
            morning: '1,580 veh/hr',
            midday: '720 veh/hr',
            evening: '1,720 veh/hr'
        },
        route: {
            current: 'Anna Salai → Guindy',
            currentStatus: 'HIGH',
            currentTime: '42 mins',
            currentSpeed: '18 km/h',
            recommended: 'OMR → Velachery',
            recStatus: 'MODERATE',
            recTime: '24 mins',
            recSpeed: '36 km/h',
            savedTime: '18 minutes'
        },
        alternativeRoutes: [
            {
                rank: 'Rank #1 (Fastest)',
                time: '24 mins (Save 18 mins)',
                title: 'OMR Expressway → Velachery Radial Road',
                desc: 'Via Taramani Link Rd • Distance: 13.8 km • Avg Speed: 36 km/h • Smooth flow',
                badgeClass: 'bg-success text-white',
                btnClass: 'btn-success',
                target: 'OMR -> Velachery'
            },
            {
                rank: 'Rank #2',
                time: '27 mins (Save 15 mins)',
                title: 'Outer Ring Road Express Corridor',
                desc: 'Via Tambaram Bypass • Distance: 18.6 km • Avg Speed: 52 km/h • Toll ₹45',
                badgeClass: 'bg-primary text-white',
                btnClass: 'btn-outline-primary',
                target: 'Outer Ring Road Bypass'
            },
            {
                rank: 'Rank #3',
                time: '38 mins (Save 4 mins)',
                title: 'Mount-Poonamallee High Road Link',
                desc: 'Via Kathipara Hub • Distance: 13.2 km • Avg Speed: 28 km/h • Moderate queues',
                badgeClass: 'bg-secondary text-white',
                btnClass: 'btn-outline-secondary',
                target: 'Mount-Poonamallee Road'
            },
            {
                rank: 'Original (Congested)',
                time: '42 mins',
                title: 'Direct Anna Salai Arterial',
                desc: 'Direct route • Distance: 9.8 km • Avg Speed: 18 km/h • Heavy bottleneck near Nandanam',
                badgeClass: 'bg-danger text-white',
                btnClass: '',
                isOriginal: true
            }
        ],
        mapSpots: [
            { name: 'Anna Salai (18 km/h)', status: 'HIGH', delay: '18 mins delay', top: '24%', left: '24%', color: 'red' },
            { name: 'OMR Expressway', status: 'MODERATE', delay: '6 mins delay', top: '68%', left: '66%', color: 'yellow' },
            { name: 'ECR Coastal', status: 'LOW', delay: 'Smooth flow', top: '75%', left: '88%', color: 'green' },
            { name: 'Mount Road Junction', status: 'HIGH', delay: '12 mins delay', top: '52%', left: '56%', color: 'red' },
            { name: 'Outer Ring Road Flyover', status: 'LOW', delay: 'Free flow', top: '80%', left: '40%', color: 'green' },
            { name: 'Guindy Overpass', status: 'HIGH', delay: '14 mins delay', top: '38%', left: '46%', color: 'red' }
        ],
        mapCorridors: [
            { d: 'M 120 80 Q 300 220 480 250 T 700 290', stroke: '#ef4444', width: 8, filter: 'redGlow', cls: 'traffic-corridor-flow-red' },
            { d: 'M 480 250 Q 520 340 580 430', stroke: '#f59e0b', width: 7, filter: 'yellowGlow', cls: 'traffic-corridor-flow-yellow' },
            { d: 'M 700 290 Q 740 360 760 440', stroke: '#10b981', width: 6, filter: 'greenGlow', cls: 'traffic-corridor-flow-green' },
            { d: 'M 120 80 L 150 400', stroke: '#ef4444', width: 7, filter: 'redGlow', cls: '' },
            { d: 'M 300 165 Q 400 80 580 90', stroke: '#10b981', width: 5, filter: 'greenGlow', cls: '' }
        ],
        alerts: [
            { severity: 'HIGH', title: 'Heavy congestion detected on Anna Salai', timestamp: '5 minutes ago', description: 'Vehicle volume spiked 35% above average near Gemini junction.', corridor: 'Anna Salai' },
            { severity: 'MEDIUM', title: 'Traffic increasing near OMR', timestamp: '12 minutes ago', description: 'Gradual queue formation near Tidel Park IT corridor.', corridor: 'OMR' },
            { severity: 'LOW', title: 'Traffic flow normal on ECR', timestamp: '25 minutes ago', description: 'Vehicles moving smoothly at ~48 km/h along coastal corridor.', corridor: 'ECR' },
            { severity: 'HIGH', title: 'Vehicle breakdown near Guindy Flyover', timestamp: '2 minutes ago', description: 'Lane 2 blocked. Traffic patrol response unit en route.', corridor: 'Guindy' }
        ]
    },
    'Bangalore': {
        traffic: '1,890',
        avgSpeed: '21',
        speedDiff: '↓ 24% from normal',
        congestion: 'HIGH',
        accuracy: '95.2%',
        locations: [
            'Silk Board Junction',
            'Outer Ring Road (ORR)',
            'Electronic City Flyover',
            'Old Airport Road',
            'Hosur Road',
            'Whitefield Main Road',
            'BTM Layout Inner Ring',
            'NICE Ring Road'
        ],
        roads: [
            { name: 'Silk Board', type: 'Outer Ring Rd Junction', status: 'HIGH', speed: 12, veh: 2100, progress: 96, note: 'Severe gridlock at central interchange' },
            { name: 'Outer Ring Road', type: 'IT Corridor', status: 'HIGH', speed: 19, veh: 1750, progress: 86, note: 'Heavy peak queue along Marathahalli' },
            { name: 'Electronic City Flyover', type: 'Express Elevated', status: 'MODERATE', speed: 42, veh: 1120, progress: 58, note: 'Steady commuter movement towards Phase 1' },
            { name: 'NICE Ring Road', type: 'Peripheral Tollway', status: 'LOW', speed: 68, veh: 490, progress: 24, note: 'High speed outer bypass flow' }
        ],
        chartData: [520, 1100, 1890, 1350, 950, 1420, 2050, 1680, 980],
        peakStats: {
            morning: '1,890 veh/hr',
            midday: '950 veh/hr',
            evening: '2,050 veh/hr'
        },
        route: {
            current: 'Silk Board → Koramangala',
            currentStatus: 'HIGH',
            currentTime: '55 mins',
            currentSpeed: '12 km/h',
            recommended: 'BTM 2nd Stage → Inner Ring Bypass',
            recStatus: 'MODERATE',
            recTime: '32 mins',
            recSpeed: '32 km/h',
            savedTime: '23 minutes'
        },
        alternativeRoutes: [
            {
                rank: 'Rank #1 (Fastest)',
                time: '32 mins (Save 23 mins)',
                title: 'BTM 2nd Stage → Inner Ring Bypass',
                desc: 'Via Madiwala Underpass • Distance: 10.5 km • Avg Speed: 32 km/h • Smooth flow',
                badgeClass: 'bg-success text-white',
                btnClass: 'btn-success',
                target: 'BTM -> Inner Ring Bypass'
            },
            {
                rank: 'Rank #2',
                time: '22 mins (Save 33 mins)',
                title: 'NICE Ring Road Elevated Expressway',
                desc: 'Via Bannerghatta Link • Distance: 16.2 km • Avg Speed: 65 km/h • Toll ₹60',
                badgeClass: 'bg-primary text-white',
                btnClass: 'btn-outline-primary',
                target: 'NICE Ring Road Express'
            },
            {
                rank: 'Rank #3',
                time: '45 mins (Save 10 mins)',
                title: 'Old Airport Road → Domlur Flyover Link',
                desc: 'Via Indiranagar 100ft Rd • Distance: 9.8 km • Avg Speed: 24 km/h • Steady traffic',
                badgeClass: 'bg-secondary text-white',
                btnClass: 'btn-outline-secondary',
                target: 'Old Airport -> Domlur'
            },
            {
                rank: 'Original (Congested)',
                time: '55 mins',
                title: 'Silk Board → Koramangala Outer Ring',
                desc: 'Direct junction crawl • Distance: 8.2 km • Avg Speed: 12 km/h • Severe gridlock',
                badgeClass: 'bg-danger text-white',
                btnClass: '',
                isOriginal: true
            }
        ],
        mapSpots: [
            { name: 'Silk Board Junction (12 km/h)', status: 'HIGH', delay: '28 mins delay', top: '65%', left: '52%', color: 'red' },
            { name: 'ORR Bellandur Tech Park', status: 'HIGH', delay: '21 mins delay', top: '38%', left: '68%', color: 'red' },
            { name: 'Electronic City Flyover', status: 'MODERATE', delay: '9 mins delay', top: '78%', left: '72%', color: 'yellow' },
            { name: 'NICE Ring Road Expressway', status: 'LOW', delay: 'Free flow', top: '24%', left: '28%', color: 'green' },
            { name: 'Old Airport Road', status: 'HIGH', delay: '16 mins delay', top: '44%', left: '40%', color: 'red' },
            { name: 'Hosur Road Expressway', status: 'MODERATE', delay: '8 mins delay', top: '70%', left: '60%', color: 'yellow' }
        ],
        mapCorridors: [
            { d: 'M 140 100 Q 320 260 520 280 T 720 320', stroke: '#ef4444', width: 9, filter: 'redGlow', cls: 'traffic-corridor-flow-red' },
            { d: 'M 520 280 Q 560 360 620 440', stroke: '#ef4444', width: 8, filter: 'redGlow', cls: 'traffic-corridor-flow-red' },
            { d: 'M 220 50 Q 250 200 270 420', stroke: '#f59e0b', width: 7, filter: 'yellowGlow', cls: 'traffic-corridor-flow-yellow' },
            { d: 'M 80 180 Q 200 350 480 390', stroke: '#10b981', width: 6, filter: 'greenGlow', cls: 'traffic-corridor-flow-green' }
        ],
        alerts: [
            { severity: 'HIGH', title: 'Critical gridlock at Central Silk Board', timestamp: '4 minutes ago', description: 'Speeds reduced to 12 km/h. Bottleneck clearance delay estimated at 28 mins.', corridor: 'Silk Board Junction' },
            { severity: 'HIGH', title: 'Major slowdown along ORR Bellandur', timestamp: '11 minutes ago', description: 'Tech park commuter surge (+420 veh/hr). Average speed slowed to 16 km/h.', corridor: 'Outer Ring Road (ORR)' },
            { severity: 'MEDIUM', title: 'Moderate movement on Electronic City Flyover', timestamp: '20 minutes ago', description: 'Vehicles moving steadily at 42 km/h. Fastag toll lanes free-flowing.', corridor: 'Electronic City Flyover' },
            { severity: 'LOW', title: 'Clear transit on NICE Ring Road Expressway', timestamp: '30 minutes ago', description: 'Free flow cruising recorded at 68 km/h. Zero incidents reported.', corridor: 'NICE Ring Road' }
        ]
    },
    'Hyderabad': {
        traffic: '1,310',
        avgSpeed: '36',
        speedDiff: '↓ 5% from normal',
        congestion: 'MODERATE',
        accuracy: '93.8%',
        locations: [
            'HITEC City Main Rd',
            'Gachibowli Junction',
            'PVNR Expressway',
            'Banjara Hills Rd No. 1',
            'Jubilee Hills Checkpost',
            'Madhapur Cyber Towers',
            'Financial District',
            'Nehru Outer Ring Rd'
        ],
        roads: [
            { name: 'HITEC City Main', type: 'Cyber Corridor', status: 'HIGH', speed: 21, veh: 1380, progress: 82, note: 'Tech park commuter surge towards Mindspace' },
            { name: 'Gachibowli Junction', type: 'Ring Connector', status: 'MODERATE', speed: 28, veh: 1110, progress: 62, note: 'Steady movement towards ORR toll plaza' },
            { name: 'PVNR Expressway', type: 'Airport Elevated', status: 'LOW', speed: 58, veh: 740, progress: 32, note: 'Free-flowing transit to Airport' },
            { name: 'Jubilee Hills Checkpost', type: 'Urban Commercial', status: 'HIGH', speed: 24, veh: 1290, progress: 76, note: 'Queue formation at Road No. 36 merge' }
        ],
        chartData: [410, 820, 1420, 990, 680, 1050, 1560, 1280, 760],
        peakStats: {
            morning: '1,420 veh/hr',
            midday: '680 veh/hr',
            evening: '1,560 veh/hr'
        },
        route: {
            current: 'Gachibowli → HITEC City',
            currentStatus: 'HIGH',
            currentTime: '40 mins',
            currentSpeed: '21 km/h',
            recommended: 'Financial District Arterial → Bio Diversity',
            recStatus: 'LOW',
            recTime: '24 mins',
            recSpeed: '45 km/h',
            savedTime: '16 minutes'
        },
        alternativeRoutes: [
            {
                rank: 'Rank #1 (Fastest)',
                time: '24 mins (Save 16 mins)',
                title: 'Financial District Arterial → Bio Diversity',
                desc: 'Via Knowledge City Flyover • Distance: 8.1 km • Avg Speed: 45 km/h • Smooth transit',
                badgeClass: 'bg-success text-white',
                btnClass: 'btn-success',
                target: 'Financial District -> Bio Diversity'
            },
            {
                rank: 'Rank #2',
                time: '18 mins (Save 22 mins)',
                title: 'Nehru Outer Ring Road (ORR) Express',
                desc: 'Via Nanakramguda Toll • Distance: 14.5 km • Avg Speed: 72 km/h • Toll ₹30',
                badgeClass: 'bg-primary text-white',
                btnClass: 'btn-outline-primary',
                target: 'Nehru ORR Express'
            },
            {
                rank: 'Rank #3',
                time: '35 mins (Save 5 mins)',
                title: 'Banjara Hills Rd No. 1 → Jubilee Checkpost',
                desc: 'Via Road No. 12 • Distance: 9.2 km • Avg Speed: 29 km/h • Moderate urban flow',
                badgeClass: 'bg-secondary text-white',
                btnClass: 'btn-outline-secondary',
                target: 'Banjara Hills -> Jubilee'
            },
            {
                rank: 'Original (Congested)',
                time: '40 mins',
                title: 'Gachibowli → HITEC City Main Rd',
                desc: 'Cyber Towers direct bottle neck • Distance: 6.8 km • Avg Speed: 21 km/h',
                badgeClass: 'bg-danger text-white',
                btnClass: '',
                isOriginal: true
            }
        ],
        mapSpots: [
            { name: 'HITEC Cyber Towers (21 km/h)', status: 'HIGH', delay: '22 mins delay', top: '42%', left: '48%', color: 'red' },
            { name: 'Gachibowli ORR Flyover', status: 'MODERATE', delay: '8 mins delay', top: '68%', left: '32%', color: 'yellow' },
            { name: 'PVNR Elevated Expressway', status: 'LOW', delay: 'Smooth flow', top: '75%', left: '78%', color: 'green' },
            { name: 'Jubilee Hills Checkpost', status: 'HIGH', delay: '15 mins delay', top: '28%', left: '62%', color: 'red' },
            { name: 'Banjara Hills Rd No. 1', status: 'MODERATE', delay: '7 mins delay', top: '34%', left: '38%', color: 'yellow' },
            { name: 'Nehru Outer Ring Rd', status: 'LOW', delay: 'Free flow', top: '82%', left: '55%', color: 'green' }
        ],
        mapCorridors: [
            { d: 'M 100 120 Q 350 200 460 220 T 680 260', stroke: '#ef4444', width: 8, filter: 'redGlow', cls: 'traffic-corridor-flow-red' },
            { d: 'M 460 220 Q 490 320 540 420', stroke: '#f59e0b', width: 7, filter: 'yellowGlow', cls: 'traffic-corridor-flow-yellow' },
            { d: 'M 200 80 Q 420 120 620 140', stroke: '#10b981', width: 6, filter: 'greenGlow', cls: 'traffic-corridor-flow-green' },
            { d: 'M 80 250 Q 320 380 650 390', stroke: '#10b981', width: 6, filter: 'greenGlow', cls: 'traffic-corridor-flow-green' }
        ],
        alerts: [
            { severity: 'HIGH', title: 'Severe bottleneck at HITEC Cyber Towers', timestamp: '3 minutes ago', description: 'Average crawl speed 21 km/h. Delays of 22 mins reported towards Mindspace.', corridor: 'HITEC City Main Rd' },
            { severity: 'MEDIUM', title: 'Heavy commuter volume near Gachibowli Junction', timestamp: '10 minutes ago', description: 'Dense traffic flow at 28 km/h. Automated adaptive signal extension active.', corridor: 'Gachibowli Junction' },
            { severity: 'LOW', title: 'Smooth transit on PVNR Elevated Expressway', timestamp: '18 minutes ago', description: 'High-speed free flow at 58 km/h towards Rajiv Gandhi International Airport.', corridor: 'PVNR Expressway' },
            { severity: 'HIGH', title: 'Congestion spike near Jubilee Hills Checkpost', timestamp: '7 minutes ago', description: 'Vehicles queuing at 24 km/h. Traffic wardens adjusting lane flow.', corridor: 'Jubilee Hills Checkpost' }
        ]
    },
    'Coimbatore': {
        traffic: '780',
        avgSpeed: '42',
        speedDiff: '↑ 2% from normal',
        congestion: 'LOW',
        accuracy: '96.1%',
        locations: [
            'Avinashi Road',
            'Trichy Road',
            'Sathy Road',
            'Mettupalayam Road',
            'Gandhipuram Cross Cut',
            'Peelamedu Main Road',
            'Ramanathapuram Junction',
            'L&T Bypass Road'
        ],
        roads: [
            { name: 'Avinashi Road', type: 'Airport Corridor', status: 'MODERATE', speed: 36, veh: 890, progress: 48, note: 'Elevated flyover construction lane merge' },
            { name: 'Trichy Road', type: 'Arterial Link', status: 'LOW', speed: 46, veh: 610, progress: 28, note: 'Smooth progression along bypass' },
            { name: 'Mettupalayam Road', type: 'Northern Arterial', status: 'MODERATE', speed: 33, veh: 790, progress: 45, note: 'Steady commercial flow' },
            { name: 'Gandhipuram Cross Cut', type: 'Central Ring', status: 'HIGH', speed: 19, veh: 1040, progress: 75, note: 'Commercial and bus terminal rush' }
        ],
        chartData: [260, 480, 840, 990, 780, 620, 880, 1080, 460],
        peakStats: {
            morning: '840 veh/hr',
            midday: '560 veh/hr',
            evening: '1,080 veh/hr'
        },
        route: {
            current: 'Gandhipuram → Peelamedu',
            currentStatus: 'MODERATE',
            currentTime: '28 mins',
            currentSpeed: '24 km/h',
            recommended: 'Sathy Road → Circuit Bypass',
            recStatus: 'LOW',
            recTime: '18 mins',
            recSpeed: '44 km/h',
            savedTime: '10 minutes'
        },
        alternativeRoutes: [
            {
                rank: 'Rank #1 (Fastest)',
                time: '18 mins (Save 10 mins)',
                title: 'Sathy Road → Circuit Bypass',
                desc: 'Via Ganapathy Link • Distance: 8.9 km • Avg Speed: 44 km/h • Smooth low traffic',
                badgeClass: 'bg-success text-white',
                btnClass: 'btn-success',
                target: 'Sathy Road -> Circuit Bypass'
            },
            {
                rank: 'Rank #2',
                time: '15 mins (Save 13 mins)',
                title: 'L&T Bypass Expressway Corridor',
                desc: 'Via Eachanari • Distance: 13.4 km • Avg Speed: 62 km/h • Toll ₹35',
                badgeClass: 'bg-primary text-white',
                btnClass: 'btn-outline-primary',
                target: 'L&T Bypass Expressway'
            },
            {
                rank: 'Rank #3',
                time: '26 mins (Save 2 mins)',
                title: 'Trichy Road → Ramanathapuram Link',
                desc: 'Via Sungam Flyover • Distance: 8.1 km • Avg Speed: 34 km/h • Steady flow',
                badgeClass: 'bg-secondary text-white',
                btnClass: 'btn-outline-secondary',
                target: 'Trichy Road -> Ramanathapuram'
            },
            {
                rank: 'Original (Congested)',
                time: '28 mins',
                title: 'Gandhipuram → Peelamedu Main Rd',
                desc: 'Commercial market congestion • Distance: 7.5 km • Avg Speed: 24 km/h',
                badgeClass: 'bg-warning text-dark',
                btnClass: '',
                isOriginal: true
            }
        ],
        mapSpots: [
            { name: 'Gandhipuram Cross Cut (19 km/h)', status: 'HIGH', delay: '15 mins delay', top: '45%', left: '48%', color: 'red' },
            { name: 'Avinashi Road Flyover', status: 'MODERATE', delay: '7 mins delay', top: '32%', left: '65%', color: 'yellow' },
            { name: 'Trichy Road Expressway', status: 'LOW', delay: 'Smooth flow', top: '68%', left: '76%', color: 'green' },
            { name: 'L&T Bypass Expressway', status: 'LOW', delay: 'No delay', top: '74%', left: '30%', color: 'green' },
            { name: 'Sathy Road Link', status: 'LOW', delay: 'Free flow', top: '22%', left: '40%', color: 'green' },
            { name: 'Mettupalayam Junction', status: 'MODERATE', delay: '6 mins delay', top: '55%', left: '35%', color: 'yellow' }
        ],
        mapCorridors: [
            { d: 'M 160 120 Q 340 180 480 200 T 690 240', stroke: '#f59e0b', width: 7, filter: 'yellowGlow', cls: 'traffic-corridor-flow-yellow' },
            { d: 'M 480 200 L 510 390', stroke: '#ef4444', width: 7, filter: 'redGlow', cls: 'traffic-corridor-flow-red' },
            { d: 'M 100 280 Q 300 360 620 370', stroke: '#10b981', width: 6, filter: 'greenGlow', cls: 'traffic-corridor-flow-green' },
            { d: 'M 250 60 Q 420 80 580 90', stroke: '#10b981', width: 5, filter: 'greenGlow', cls: 'traffic-corridor-flow-green' }
        ],
        alerts: [
            { severity: 'HIGH', title: 'Commercial congestion at Gandhipuram Cross Cut', timestamp: '8 minutes ago', description: 'Vehicles slowed to 19 km/h. Local traffic wardens assisting pedestrian crossings.', corridor: 'Gandhipuram Cross Cut' },
            { severity: 'MEDIUM', title: 'Moderate movement on Avinashi Road corridor', timestamp: '15 minutes ago', description: 'Speed averaged at 36 km/h. Signal timings optimized for airport corridor.', corridor: 'Avinashi Road' },
            { severity: 'LOW', title: 'Clear transit on Trichy Road bypass', timestamp: '28 minutes ago', description: 'Steady free flow at 46 km/h across both directions.', corridor: 'Trichy Road' },
            { severity: 'LOW', title: 'Free flow on L&T Bypass Expressway', timestamp: '35 minutes ago', description: 'Optimal speed at 64 km/h with zero hold-ups.', corridor: 'L&T Bypass Road' }
        ]
    },
    'Madurai': {
        traffic: '640',
        avgSpeed: '40',
        speedDiff: '↑ 5% from normal',
        congestion: 'LOW',
        accuracy: '95.5%',
        locations: [
            'Goripalayam Junction',
            'Simmakkal Circle',
            'Ring Road Bypass',
            'TPK Road',
            'Alagarkoil Road',
            'Kalavasal Junction',
            'Mattuthavani Hub',
            'Vaigai River North Bank'
        ],
        roads: [
            { name: 'Goripalayam Junction', type: 'Bridge Convergence', status: 'HIGH', speed: 17, veh: 990, progress: 74, note: 'Vaigai bridge intersection slow movement' },
            { name: 'Simmakkal Circle', type: 'Old City Hub', status: 'MODERATE', speed: 25, veh: 750, progress: 52, note: 'Market area pedestrian density' },
            { name: 'Ring Road Bypass', type: 'National Highway', status: 'LOW', speed: 55, veh: 410, progress: 20, note: 'High speed outer bypass flow' },
            { name: 'Kalavasal Junction', type: 'Radial Intersection', status: 'MODERATE', speed: 30, veh: 710, progress: 48, note: 'Steady movement towards Theni highway' }
        ],
        chartData: [210, 390, 710, 850, 670, 530, 760, 930, 390],
        peakStats: {
            morning: '710 veh/hr',
            midday: '490 veh/hr',
            evening: '930 veh/hr'
        },
        route: {
            current: 'Goripalayam → Mattuthavani',
            currentStatus: 'HIGH',
            currentTime: '32 mins',
            currentSpeed: '19 km/h',
            recommended: 'Vaigai River North Bank Road',
            recStatus: 'LOW',
            recTime: '19 mins',
            recSpeed: '42 km/h',
            savedTime: '13 minutes'
        },
        alternativeRoutes: [
            {
                rank: 'Rank #1 (Fastest)',
                time: '19 mins (Save 13 mins)',
                title: 'Vaigai River North Bank Road',
                desc: 'Along River Bund • Distance: 7.1 km • Avg Speed: 42 km/h • Low traffic',
                badgeClass: 'bg-success text-white',
                btnClass: 'btn-success',
                target: 'Vaigai River North Bank'
            },
            {
                rank: 'Rank #2',
                time: '16 mins (Save 16 mins)',
                title: 'Madurai Ring Road Bypass',
                desc: 'Via Viraganoor • Distance: 11.8 km • Avg Speed: 58 km/h • Toll ₹25',
                badgeClass: 'bg-primary text-white',
                btnClass: 'btn-outline-primary',
                target: 'Madurai Ring Road Bypass'
            },
            {
                rank: 'Rank #3',
                time: '27 mins (Save 5 mins)',
                title: 'Alagarkoil Road Link',
                desc: 'Via K.Pudur • Distance: 6.8 km • Avg Speed: 32 km/h • Normal municipal flow',
                badgeClass: 'bg-secondary text-white',
                btnClass: 'btn-outline-secondary',
                target: 'Alagarkoil Road'
            },
            {
                rank: 'Original (Congested)',
                time: '32 mins',
                title: 'Goripalayam → Mattuthavani Junction',
                desc: 'Heavy city bus traffic crawl • Distance: 6.2 km • Avg Speed: 19 km/h',
                badgeClass: 'bg-danger text-white',
                btnClass: '',
                isOriginal: true
            }
        ],
        mapSpots: [
            { name: 'Goripalayam Junction (17 km/h)', status: 'HIGH', delay: '17 mins delay', top: '46%', left: '50%', color: 'red' },
            { name: 'Simmakkal Circle', status: 'MODERATE', delay: '8 mins delay', top: '62%', left: '42%', color: 'yellow' },
            { name: 'Ring Road Bypass', status: 'LOW', delay: 'No delay', top: '74%', left: '78%', color: 'green' },
            { name: 'Kalavasal Junction', status: 'MODERATE', delay: '6 mins delay', top: '30%', left: '32%', color: 'yellow' },
            { name: 'TPK Road Arterial', status: 'LOW', delay: 'Smooth flow', top: '68%', left: '60%', color: 'green' },
            { name: 'Alagarkoil Corridor', status: 'LOW', delay: 'Free flow', top: '25%', left: '58%', color: 'green' }
        ],
        mapCorridors: [
            { d: 'M 150 140 Q 300 240 450 250 T 670 290', stroke: '#ef4444', width: 7, filter: 'redGlow', cls: 'traffic-corridor-flow-red' },
            { d: 'M 450 250 Q 480 340 520 420', stroke: '#f59e0b', width: 6, filter: 'yellowGlow', cls: 'traffic-corridor-flow-yellow' },
            { d: 'M 90 280 Q 280 360 620 370', stroke: '#10b981', width: 6, filter: 'greenGlow', cls: 'traffic-corridor-flow-green' },
            { d: 'M 220 70 Q 380 90 540 100', stroke: '#10b981', width: 5, filter: 'greenGlow', cls: 'traffic-corridor-flow-green' }
        ],
        alerts: [
            { severity: 'HIGH', title: 'High traffic density near Goripalayam Junction', timestamp: '6 minutes ago', description: 'Bridge intersection delays recorded with vehicles moving at 17 km/h.', corridor: 'Goripalayam Junction' },
            { severity: 'MEDIUM', title: 'Market crowd rush at Simmakkal Circle', timestamp: '14 minutes ago', description: 'Pedestrian influx and slow moving transit at 25 km/h.', corridor: 'Simmakkal Circle' },
            { severity: 'LOW', title: 'High speed flow on Ring Road Bypass', timestamp: '22 minutes ago', description: 'Optimal travel speed at 55 km/h. Clear across all lanes.', corridor: 'Ring Road Bypass' },
            { severity: 'MEDIUM', title: 'Junction queue at Kalavasal intersection', timestamp: '30 minutes ago', description: 'Traffic moving steadily with 6 minutes signal wait.', corridor: 'Kalavasal Junction' }
        ]
    }
};

// Historical traffic log records spanning monitored cities
const HISTORICAL_DATA_STORE = [
    // Chennai
    { id: 1, city: 'Chennai', date: '2026-08-25', time: '08:30', location: 'Anna Salai', vehicles: 1540, speed: 17, weather: 'Clear', congestion: 'HIGH' },
    { id: 2, city: 'Chennai', date: '2026-08-25', time: '09:15', location: 'OMR', vehicles: 1210, speed: 26, weather: 'Cloudy', congestion: 'MODERATE' },
    { id: 3, city: 'Chennai', date: '2026-08-25', time: '10:00', location: 'ECR', vehicles: 590, speed: 50, weather: 'Clear', congestion: 'LOW' },
    { id: 4, city: 'Chennai', date: '2026-08-25', time: '11:30', location: 'Mount Road', vehicles: 1390, speed: 21, weather: 'Clear', congestion: 'HIGH' },
    { id: 5, city: 'Chennai', date: '2026-08-25', time: '13:00', location: 'Guindy Junction', vehicles: 710, speed: 42, weather: 'Cloudy', congestion: 'LOW' },
    { id: 6, city: 'Chennai', date: '2026-08-24', time: '18:45', location: 'Anna Salai', vehicles: 1680, speed: 14, weather: 'Rain', congestion: 'HIGH' },
    { id: 7, city: 'Chennai', date: '2026-08-24', time: '19:30', location: 'OMR', vehicles: 1450, speed: 22, weather: 'Rain', congestion: 'HIGH' },
    { id: 8, city: 'Chennai', date: '2026-08-24', time: '20:15', location: 'Velachery Main Road', vehicles: 1100, speed: 29, weather: 'Heavy Rain', congestion: 'MODERATE' },

    // Bangalore
    { id: 9, city: 'Bangalore', date: '2026-08-25', time: '08:45', location: 'Silk Board Junction', vehicles: 2100, speed: 12, weather: 'Clear', congestion: 'HIGH' },
    { id: 10, city: 'Bangalore', date: '2026-08-25', time: '09:30', location: 'Outer Ring Road (ORR)', vehicles: 1820, speed: 18, weather: 'Cloudy', congestion: 'HIGH' },
    { id: 11, city: 'Bangalore', date: '2026-08-25', time: '10:15', location: 'Electronic City Flyover', vehicles: 1120, speed: 42, weather: 'Clear', congestion: 'MODERATE' },
    { id: 12, city: 'Bangalore', date: '2026-08-25', time: '12:00', location: 'Old Airport Road', vehicles: 1350, speed: 22, weather: 'Clear', congestion: 'HIGH' },
    { id: 13, city: 'Bangalore', date: '2026-08-24', time: '18:30', location: 'Silk Board Junction', vehicles: 2280, speed: 10, weather: 'Rain', congestion: 'HIGH' },
    { id: 14, city: 'Bangalore', date: '2026-08-24', time: '19:15', location: 'NICE Ring Road', vehicles: 520, speed: 68, weather: 'Rain', congestion: 'LOW' },
    { id: 15, city: 'Bangalore', date: '2026-08-24', time: '20:00', location: 'Hosur Road', vehicles: 1290, speed: 30, weather: 'Cloudy', congestion: 'MODERATE' },
    { id: 16, city: 'Bangalore', date: '2026-08-24', time: '21:00', location: 'Whitefield Main Road', vehicles: 1420, speed: 20, weather: 'Clear', congestion: 'HIGH' },

    // Hyderabad
    { id: 17, city: 'Hyderabad', date: '2026-08-25', time: '08:30', location: 'HITEC City Main Rd', vehicles: 1480, speed: 21, weather: 'Clear', congestion: 'HIGH' },
    { id: 18, city: 'Hyderabad', date: '2026-08-25', time: '09:20', location: 'Gachibowli Junction', vehicles: 1110, speed: 28, weather: 'Clear', congestion: 'MODERATE' },
    { id: 19, city: 'Hyderabad', date: '2026-08-25', time: '10:45', location: 'PVNR Expressway', vehicles: 740, speed: 58, weather: 'Clear', congestion: 'LOW' },
    { id: 20, city: 'Hyderabad', date: '2026-08-25', time: '12:30', location: 'Banjara Hills Rd No. 1', vehicles: 920, speed: 34, weather: 'Cloudy', congestion: 'MODERATE' },
    { id: 21, city: 'Hyderabad', date: '2026-08-24', time: '18:15', location: 'Jubilee Hills Checkpost', vehicles: 1390, speed: 23, weather: 'Rain', congestion: 'HIGH' },
    { id: 22, city: 'Hyderabad', date: '2026-08-24', time: '19:00', location: 'HITEC City Main Rd', vehicles: 1620, speed: 19, weather: 'Rain', congestion: 'HIGH' },
    { id: 23, city: 'Hyderabad', date: '2026-08-24', time: '20:10', location: 'Nehru Outer Ring Rd', vehicles: 480, speed: 75, weather: 'Clear', congestion: 'LOW' },
    { id: 24, city: 'Hyderabad', date: '2026-08-24', time: '21:30', location: 'Madhapur Cyber Towers', vehicles: 1250, speed: 25, weather: 'Clear', congestion: 'MODERATE' },

    // Coimbatore
    { id: 25, city: 'Coimbatore', date: '2026-08-25', time: '08:40', location: 'Avinashi Road', vehicles: 890, speed: 36, weather: 'Clear', congestion: 'MODERATE' },
    { id: 26, city: 'Coimbatore', date: '2026-08-25', time: '09:30', location: 'Gandhipuram Cross Cut', vehicles: 1040, speed: 19, weather: 'Clear', congestion: 'HIGH' },
    { id: 27, city: 'Coimbatore', date: '2026-08-25', time: '10:50', location: 'Trichy Road', vehicles: 610, speed: 46, weather: 'Cloudy', congestion: 'LOW' },
    { id: 28, city: 'Coimbatore', date: '2026-08-25', time: '13:00', location: 'Sathy Road', vehicles: 580, speed: 44, weather: 'Clear', congestion: 'LOW' },
    { id: 29, city: 'Coimbatore', date: '2026-08-24', time: '18:20', location: 'Gandhipuram Cross Cut', vehicles: 1180, speed: 17, weather: 'Rain', congestion: 'HIGH' },
    { id: 30, city: 'Coimbatore', date: '2026-08-24', time: '19:40', location: 'L&T Bypass Road', vehicles: 420, speed: 64, weather: 'Clear', congestion: 'LOW' },
    { id: 31, city: 'Coimbatore', date: '2026-08-24', time: '20:30', location: 'Mettupalayam Road', vehicles: 790, speed: 33, weather: 'Clear', congestion: 'MODERATE' },

    // Madurai
    { id: 32, city: 'Madurai', date: '2026-08-25', time: '08:30', location: 'Goripalayam Junction', vehicles: 990, speed: 17, weather: 'Clear', congestion: 'HIGH' },
    { id: 33, city: 'Madurai', date: '2026-08-25', time: '09:45', location: 'Simmakkal Circle', vehicles: 750, speed: 25, weather: 'Clear', congestion: 'MODERATE' },
    { id: 34, city: 'Madurai', date: '2026-08-25', time: '11:15', location: 'Ring Road Bypass', vehicles: 410, speed: 55, weather: 'Clear', congestion: 'LOW' },
    { id: 35, city: 'Madurai', date: '2026-08-25', time: '13:30', location: 'TPK Road', vehicles: 490, speed: 45, weather: 'Cloudy', congestion: 'LOW' },
    { id: 36, city: 'Madurai', date: '2026-08-24', time: '18:00', location: 'Goripalayam Junction', vehicles: 1080, speed: 15, weather: 'Rain', congestion: 'HIGH' },
    { id: 37, city: 'Madurai', date: '2026-08-24', time: '19:15', location: 'Kalavasal Junction', vehicles: 780, speed: 28, weather: 'Clear', congestion: 'MODERATE' },
    { id: 38, city: 'Madurai', date: '2026-08-24', time: '20:30', location: 'Alagarkoil Road', vehicles: 430, speed: 48, weather: 'Clear', congestion: 'LOW' }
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

    // Update peak stat cards below chart
    updatePeakForecastStats(city);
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
                statusLabel.textContent = 'ML Online • 8000';
                statusLabel.parentElement?.setAttribute('title', 'System Online • ML Backend connected on Port 8000');
            }
            console.log('SmartTraffic AI: Connected to Python FastAPI backend.');
        }
    } catch (err) {
        isBackendLive = false;
        console.log('SmartTraffic AI: Backend not detected, running in client-side heuristic mode.');
    }
}
checkBackendHealth();

const predLocationInput = document.getElementById('predLocation');
if (predLocationInput) {
    predLocationInput.addEventListener('change', (e) => {
        const newLoc = e.target.value;
        const resTitle = document.getElementById('resLocationTitle');
        if (resTitle) resTitle.textContent = newLoc;
    });
}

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
                const advisoryDesc = data.smart_advisory || (data.advisory ? data.advisory.description : `Traffic flow advisory active for ${location}.`);
                const advisoryTitle = (data.advisory && data.advisory.title) ? data.advisory.title : (data.congestion_level === 'HIGH' ? 'High Congestion Warning:' : data.congestion_level === 'MODERATE' ? 'Moderate Flow Alert:' : 'Smooth Flow Projected:');
                const riskPct = data.risk_percentage || (data.congestion_level === 'HIGH' ? 88 : data.congestion_level === 'MODERATE' ? 55 : 24);
                const modelStr = (data.model_metadata && data.model_metadata.architecture) ? data.model_metadata.architecture : 'Ensemble ML Pipeline';

                predictionResult = {
                    volume: data.predicted_volume,
                    speed: data.expected_speed,
                    congestionLevel: data.congestion_level,
                    riskPercentage: riskPct,
                    confidenceScore: data.confidence_score,
                    insightTitle: advisoryTitle,
                    insightDesc: advisoryDesc,
                    isLiveBackend: true,
                    modelName: modelStr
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
    let riskPercentage = 24;
    let insightDesc = `Traffic volume is within optimal capacity along ${location}. Steady throughput expected.`;
    let insightTitle = 'Smooth Flow Projected:';

    if (baseVolume >= 1350 || baseSpeed <= 22) {
        congestionLevel = 'HIGH';
        riskPercentage = Math.min(96, Math.floor(75 + (baseVolume / 70)));
        insightDesc = `Severe arterial load forecasted for ${location}. AI recommends extending signal green wave by +25s and diverting vehicles to outer bypass.`;
        insightTitle = 'High Congestion Warning:';
    } else if (baseVolume >= 850 || baseSpeed <= 33) {
        congestionLevel = 'MODERATE';
        riskPercentage = Math.floor(45 + (baseVolume / 100));
        insightDesc = `Moderate vehicle queueing building up along ${location}. Synchronize arterial signal corridors to maintain uniform throughput.`;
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
    const topbarSelector = document.getElementById('topbarCitySelector');

    function handleCityChange(selectedCity) {
        if (selector && selector.value !== selectedCity) selector.value = selectedCity;
        if (topbarSelector && topbarSelector.value !== selectedCity) topbarSelector.value = selectedCity;
        updateCityTelemetry(selectedCity);
        showGenericToast(`Switched active monitoring zone to ${selectedCity}`);
    }

    if (selector) {
        selector.addEventListener('change', (e) => handleCityChange(e.target.value));
    }
    if (topbarSelector) {
        topbarSelector.addEventListener('change', (e) => handleCityChange(e.target.value));
    }
}

function updateCityTelemetry(city) {
    const profile = CITY_PROFILES[city] || CITY_PROFILES['Chennai'];

    // Sync select dropdowns
    const selector = document.getElementById('citySelector');
    const topbarSelector = document.getElementById('topbarCitySelector');
    if (selector && selector.value !== city) selector.value = city;
    if (topbarSelector && topbarSelector.value !== city) topbarSelector.value = city;

    // 1. Update Summary stats cards
    const statTraffic = document.getElementById('statCurrentTraffic');
    const statSpeed = document.getElementById('statAvgSpeed');
    const statSpeedStatus = document.getElementById('statSpeedStatus');
    const statCongestion = document.getElementById('statCongestionLevel');
    const statAccuracy = document.getElementById('statAccuracy');

    if (statTraffic) statTraffic.innerHTML = `${profile.traffic} <span class="stat-unit">vehicles/hr</span>`;
    if (statSpeed) statSpeed.innerHTML = `${profile.avgSpeed} <span class="stat-unit">km/h</span>`;
    if (statSpeedStatus) statSpeedStatus.innerHTML = `<i class="bi bi-speedometer me-1"></i>${profile.speedDiff}`;
    if (statCongestion) statCongestion.textContent = profile.congestion;
    if (statAccuracy) statAccuracy.textContent = profile.accuracy;

    // 2. Update Road Status Overview Cards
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

    // 3. Update AI Traffic Prediction Locations Dropdown & Forecast Result
    updatePredictionLocationsForCity(city);

    // 4. Update Volume Forecast Chart & Peak Stats
    initTrafficChart(city);
    updatePeakForecastStats(city);

    // 5. Update Smart Route Recommendation & Alternative Routes Modal
    updateRouteRecommendationsForCity(city);

    // 6. Update Traffic Map (Pins, Corridors, Title)
    updateTrafficMapForCity(city);

    // 7. Update Recent Congestion Alerts & Notifications
    updateCongestionAlertsForCity(city);

    // 8. Update Historical Data Table & Location Filter
    updateHistoricalTableForCity(city);

    // 9. Sync with backend if available
    syncCityWithBackend(city);
}

function updatePredictionLocationsForCity(city) {
    const profile = CITY_PROFILES[city] || CITY_PROFILES['Chennai'];
    const locSelect = document.getElementById('predLocation');
    if (!locSelect) return;

    const locations = profile.locations || [];
    locSelect.innerHTML = locations.map((loc, idx) => `
        <option value="${loc}" ${idx === 0 ? 'selected' : ''}>${loc}</option>
    `).join('');

    const defaultLoc = locations[0] || city;
    const resTitle = document.getElementById('resLocationTitle');
    if (resTitle) resTitle.textContent = defaultLoc;

    // Re-simulate initial forecast card values for defaultLoc
    const timeVal = document.getElementById('predTime')?.value || '18:30';
    const weatherVal = document.getElementById('predWeather')?.value || 'Clear';
    const dayTypeVal = document.getElementById('predDayType')?.value || 'Weekday';
    const roadTypeVal = document.getElementById('predRoadType')?.value || 'Main Road';

    const defaultResult = calculateRealisticTrafficPrediction(defaultLoc, timeVal, weatherVal, dayTypeVal, roadTypeVal);
    renderPredictionResults(defaultLoc, timeVal, dayTypeVal, defaultResult);
}

function updatePeakForecastStats(city) {
    const profile = CITY_PROFILES[city] || CITY_PROFILES['Chennai'];
    const stats = profile.peakStats || { morning: '1,580 veh/hr', midday: '720 veh/hr', evening: '1,720 veh/hr' };

    const morningEl = document.getElementById('chartMorningPeak');
    const middayEl = document.getElementById('chartMiddayPeak');
    const eveningEl = document.getElementById('chartEveningPeak');

    if (morningEl) morningEl.textContent = stats.morning;
    if (middayEl) middayEl.textContent = stats.midday;
    if (eveningEl) eveningEl.textContent = stats.evening;
}

function updateRouteRecommendationsForCity(city) {
    const profile = CITY_PROFILES[city] || CITY_PROFILES['Chennai'];
    const route = profile.route;
    if (!route) return;

    // Current route card
    const curTitle = document.getElementById('smartRouteCurrentTitle');
    const curStatus = document.getElementById('smartRouteCurrentStatus');
    const curTime = document.getElementById('smartRouteCurrentTime');
    const curSpeed = document.getElementById('smartRouteCurrentSpeed');

    if (curTitle) curTitle.innerHTML = `<i class="bi bi-geo-alt-fill text-danger me-1"></i>${route.current}`;
    if (curStatus) {
        curStatus.textContent = route.currentStatus;
        curStatus.className = `badge ${route.currentStatus === 'HIGH' ? 'bg-danger text-white' : 'bg-warning text-dark'} rounded-pill smaller`;
    }
    if (curTime) curTime.textContent = route.currentTime;
    if (curSpeed) curSpeed.textContent = route.currentSpeed;

    // Recommended route card
    const recTitle = document.getElementById('smartRouteRecTitle');
    const recStatus = document.getElementById('smartRouteRecStatus');
    const recTime = document.getElementById('smartRouteRecTime');
    const recSpeed = document.getElementById('smartRouteRecSpeed');

    if (recTitle) recTitle.innerHTML = `<i class="bi bi-sign-turn-slight-right-fill text-success me-1"></i>${route.recommended}`;
    if (recStatus) {
        recStatus.textContent = route.recStatus;
        recStatus.className = `badge ${route.recStatus === 'LOW' ? 'bg-success text-white' : 'bg-success-subtle text-success'} fw-bold rounded-pill smaller`;
    }
    if (recTime) recTime.textContent = route.recTime;
    if (recSpeed) recSpeed.textContent = route.recSpeed;

    // Saved time pill
    const savedTimeEl = document.getElementById('smartRouteSavedTime');
    if (savedTimeEl) savedTimeEl.textContent = route.savedTime;

    // Alternative Routes Modal
    const modalTitle = document.getElementById('alternativeRoutesModalLabel');
    if (modalTitle) modalTitle.innerHTML = `Alternative Routes: ${route.current}`;

    const modalList = document.getElementById('alternativeRoutesList');
    if (modalList && profile.alternativeRoutes) {
        modalList.innerHTML = profile.alternativeRoutes.map(item => {
            if (item.isOriginal) {
                return `
                    <div class="col-12">
                        <div class="p-3 rounded-3 border bg-light route-modal-item opacity-75">
                            <div class="d-flex justify-content-between align-items-center mb-2">
                                <span class="badge ${item.badgeClass} px-2 py-1 rounded-pill smaller">${item.rank}</span>
                                <span class="fw-bold text-danger">${item.time}</span>
                            </div>
                            <h6 class="fw-bold text-dark mb-1">${item.title}</h6>
                            <p class="smaller text-muted mb-0">${item.desc}</p>
                        </div>
                    </div>
                `;
            }
            return `
                <div class="col-12">
                    <div class="p-3 rounded-3 border ${item.btnClass === 'btn-success' ? 'border-success bg-success-subtle bg-opacity-25' : 'bg-light'} route-modal-item">
                        <div class="d-flex justify-content-between align-items-center mb-2">
                            <span class="badge ${item.badgeClass} px-2 py-1 rounded-pill smaller">
                                <i class="bi ${item.btnClass === 'btn-success' ? 'bi-trophy-fill' : 'bi-shuffle'} me-1"></i>${item.rank}
                            </span>
                            <span class="fw-bold ${item.btnClass === 'btn-success' ? 'text-success' : 'text-primary'}">${item.time}</span>
                        </div>
                        <h6 class="fw-bold text-dark mb-1">${item.title}</h6>
                        <p class="smaller text-muted mb-2">${item.desc}</p>
                        <button class="btn btn-sm ${item.btnClass} px-3 rounded-pill" onclick="selectRouteToast('${item.target}')">
                            <i class="bi bi-check2 me-1"></i>Select This Route
                        </button>
                    </div>
                </div>
            `;
        }).join('');
    }
}

function updateTrafficMapForCity(city) {
    const profile = CITY_PROFILES[city] || CITY_PROFILES['Chennai'];

    // Update overlay title
    const overlayTitle = document.getElementById('mapOverlayTitle');
    if (overlayTitle) {
        overlayTitle.innerHTML = `<strong>Interactive Traffic Map</strong> &bull; Live telemetry for <strong>${city}</strong> active.`;
    }

    // Update markers container
    const markersContainer = document.getElementById('mapMarkersContainer');
    if (markersContainer && profile.mapSpots) {
        markersContainer.innerHTML = profile.mapSpots.map(spot => `
            <div class="map-marker-pin pin-${spot.color}" style="top: ${spot.top}; left: ${spot.left};" data-bs-toggle="tooltip" title="${spot.name}: ${spot.status} (${spot.delay})">
                <div class="pin-radar"></div>
                <div class="pin-dot"></div>
                <div class="pin-label">${spot.name}</div>
            </div>
        `).join('');

        // Re-initialize Bootstrap tooltips
        const tooltipTriggerList = [].slice.call(markersContainer.querySelectorAll('[data-bs-toggle="tooltip"]'));
        tooltipTriggerList.forEach(el => new bootstrap.Tooltip(el));
    }

    // Update dynamic SVG corridors
    const corridorsG = document.getElementById('mapDynamicCorridors');
    if (corridorsG && profile.mapCorridors) {
        corridorsG.innerHTML = profile.mapCorridors.map(c => `
            <path d="${c.d}" stroke="${c.stroke}" stroke-width="${c.width}" stroke-linecap="round" fill="none" filter="url(#${c.filter})" class="${c.cls}" />
        `).join('');
    }
}

function updateCongestionAlertsForCity(city) {
    const profile = CITY_PROFILES[city] || CITY_PROFILES['Chennai'];
    const alerts = profile.alerts || [];

    // Update alerts container
    const alertsContainer = document.getElementById('alertsContainer');
    if (alertsContainer) {
        alertsContainer.innerHTML = alerts.map((a, i) => {
            const isHigh = a.severity === 'HIGH' || a.severity === 'CRITICAL';
            const isMed = a.severity === 'MEDIUM';
            const alertClass = isHigh ? 'alert-high' : isMed ? 'alert-medium' : 'alert-low';
            const iconClass = isHigh ? 'bi-exclamation-octagon-fill text-danger' : isMed ? 'bi-exclamation-triangle-fill text-warning-emphasis' : 'bi-check-circle-fill text-success';
            const badgeClass = isHigh ? 'bg-danger text-white' : isMed ? 'bg-warning text-dark' : 'bg-success text-white';

            return `
                <div class="alert-feed-item ${alertClass} p-3 rounded-3 mb-3 border position-relative" id="alert-${i + 1}">
                    <div class="d-flex gap-3">
                        <div class="alert-icon-box">
                            <i class="bi ${iconClass} fs-4"></i>
                        </div>
                        <div class="flex-grow-1">
                            <div class="d-flex justify-content-between align-items-center mb-1">
                                <span class="badge ${badgeClass} rounded-pill smaller">${a.severity}</span>
                                <span class="smaller text-muted">${a.timestamp}</span>
                            </div>
                            <h6 class="fw-bold text-primary-theme mb-1">${a.title}</h6>
                            <p class="smaller text-muted mb-0">${a.description}</p>
                        </div>
                    </div>
                </div>
            `;
        }).join('');
    }

    // Update badges
    const badgeCount = `${alerts.length} Active`;
    const activeBadge = document.getElementById('activeAlertBadge');
    if (activeBadge) activeBadge.textContent = badgeCount;

    const sidebarBadge = document.getElementById('sidebarAlertCount');
    if (sidebarBadge) sidebarBadge.textContent = `${alerts.length}`;

    const navbarCount = document.getElementById('navbarAlertCount');
    if (navbarCount) navbarCount.textContent = `${alerts.length} New`;

    // Update navbar notification items
    const navbarList = document.getElementById('navbarNotificationList');
    if (navbarList) {
        navbarList.innerHTML = alerts.slice(0, 3).map(a => {
            const isHigh = a.severity === 'HIGH' || a.severity === 'CRITICAL';
            const isMed = a.severity === 'MEDIUM';
            const icon = isHigh ? 'bi-exclamation-octagon-fill text-danger' : isMed ? 'bi-exclamation-triangle-fill text-warning' : 'bi-info-circle-fill text-info';
            return `
                <a href="#alerts-section" class="dropdown-item d-flex gap-2 p-2 rounded-2">
                    <i class="bi ${icon} fs-5"></i>
                    <div>
                        <div class="fw-semibold small">${a.title}</div>
                        <div class="text-muted smaller">${a.timestamp}</div>
                    </div>
                </a>
            `;
        }).join('');
    }
}

function updateHistoricalTableForCity(city) {
    const profile = CITY_PROFILES[city] || CITY_PROFILES['Chennai'];
    const locFilter = document.getElementById('tableFilterLocation');
    if (locFilter && profile.locations) {
        locFilter.innerHTML = '<option value="ALL">All Locations</option>' +
            profile.locations.map(loc => `<option value="${loc}">${loc}</option>`).join('');
    }

    // Filter historical data to this city
    currentTableData = HISTORICAL_DATA_STORE.filter(item => !item.city || item.city === city);
    currentPage = 1;
    renderTableRows();
}

function syncCityWithBackend(city) {
    // If backend is live, try fetching latest city summary
    fetch(`${API_BASE_URL}/api/city/${encodeURIComponent(city)}/summary`)
        .then(res => res.ok ? res.json() : null)
        .then(data => {
            if (data && data.stats) {
                const statTraffic = document.getElementById('statCurrentTraffic');
                const statSpeed = document.getElementById('statAvgSpeed');
                const statSpeedStatus = document.getElementById('statSpeedStatus');
                if (statTraffic && data.stats.volume) statTraffic.innerHTML = `${data.stats.volume} <span class="stat-unit">vehicles/hr</span>`;
                if (statSpeed && data.stats.speed) statSpeed.innerHTML = `${data.stats.speed}`;
                if (statSpeedStatus && data.stats.speedTrend) statSpeedStatus.innerHTML = `<i class="bi bi-speedometer me-1"></i>${data.stats.speedTrend}`;
            }
        })
        .catch(() => {});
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
    const city = document.getElementById('citySelector')?.value || 'Chennai';
    const searchTerm = (document.getElementById('tableSearchInput')?.value || '').toLowerCase();
    const locValue = document.getElementById('tableFilterLocation')?.value || 'ALL';
    const congValue = document.getElementById('tableFilterCongestion')?.value || 'ALL';

    currentTableData = HISTORICAL_DATA_STORE.filter(item => {
        const matchesCity = !item.city || item.city === city;
        const matchesSearch = 
            item.date.toLowerCase().includes(searchTerm) ||
            item.time.toLowerCase().includes(searchTerm) ||
            item.location.toLowerCase().includes(searchTerm) ||
            item.weather.toLowerCase().includes(searchTerm) ||
            item.congestion.toLowerCase().includes(searchTerm);

        const matchesLoc = (locValue === 'ALL') || (item.location.toLowerCase().includes(locValue.toLowerCase()));
        const matchesCong = (congValue === 'ALL') || (item.congestion === congValue);

        return matchesCity && matchesSearch && matchesLoc && matchesCong;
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
    const city = document.getElementById('citySelector')?.value || 'Chennai';

    if (searchInput) searchInput.value = '';
    if (locFilter) locFilter.value = 'ALL';
    if (congFilter) congFilter.value = 'ALL';

    currentTableData = HISTORICAL_DATA_STORE.filter(item => !item.city || item.city === city);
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

    const city = document.getElementById('citySelector')?.value || 'Chennai';
    const profile = CITY_PROFILES[city] || CITY_PROFILES['Chennai'];
    const sampleLocations = profile.locations || ['Central Flyover', 'Ring Road Bypass', 'Tech Corridor'];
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
                    <p class="smaller text-muted mb-0">Vehicle volume spiked abruptly in ${city}. Dynamic rerouting algorithms calculating alternatives.</p>
                </div>
            </div>
        </div>
    `;

    alertsContainer.insertAdjacentHTML('afterbegin', newAlertHtml);
    showGenericToast(`New live alert received for ${randomLoc} (${city})!`);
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

/* ==========================================================================
   Multi-Page SPA Router & Feature View Navigation
   ========================================================================== */
const PAGE_CONFIG = {
    'dashboard': { title: 'Dashboard', id: 'page-dashboard' },
    'prediction': { title: 'AI Traffic Prediction', id: 'page-prediction' },
    'classification': { title: 'Traffic Classification', id: 'page-classification' },
    'analytics': { title: 'Traffic Analytics', id: 'page-analytics' },
    'junction-analysis': { title: 'Junction Analysis', id: 'page-junction-analysis' },
    'vehicle-breakdown': { title: 'Vehicle Breakdown', id: 'page-vehicle-breakdown' },
    'overview': { title: 'Live Road Status', id: 'page-overview' },
    'map': { title: 'Traffic Map', id: 'page-map' },
    'alerts': { title: 'Congestion Alerts', id: 'page-alerts' },
    'routes': { title: 'Route Recommendation', id: 'page-routes' },
    'historical': { title: 'Historical Data', id: 'page-historical' },
    'settings': { title: 'Settings', id: 'page-settings' }
};

function navigateToPage(pageKey, updateHash = true) {
    if (!PAGE_CONFIG[pageKey]) {
        // Fallback for aliases or fragment variations
        const cleanKey = String(pageKey).replace(/^(#\/|#)/, '').replace(/-section$/, '');
        pageKey = PAGE_CONFIG[cleanKey] ? cleanKey : 'dashboard';
    }

    // Hide all feature pages
    document.querySelectorAll('.feature-page').forEach(page => {
        page.classList.remove('active');
    });

    // Show target page
    const targetEl = document.getElementById(PAGE_CONFIG[pageKey].id);
    if (targetEl) {
        targetEl.classList.add('active');
    }

    // Update active state in sidebar nav
    document.querySelectorAll('.sidebar-nav .nav-link').forEach(link => {
        link.classList.remove('active');
        if (link.getAttribute('data-nav') === pageKey) {
            link.classList.add('active');
        }
    });

    // Update topbar title
    const topbarTitle = document.querySelector('.topbar-title');
    if (topbarTitle) {
        topbarTitle.textContent = pageKey === 'dashboard'
            ? 'Traffic Prediction Dashboard'
            : PAGE_CONFIG[pageKey].title;
    }

    // Update URL hash
    if (updateHash) {
        window.location.hash = '/' + pageKey;
    }

    // Scroll smoothly to top of main content
    window.scrollTo({ top: 0, behavior: 'instant' });

    // Trigger resize event for Chart.js canvases in newly shown views
    setTimeout(() => {
        window.dispatchEvent(new Event('resize'));
        if (pageKey === 'analytics' && typeof trafficForecastChart !== 'undefined' && trafficForecastChart) {
            trafficForecastChart.resize();
        }
    }, 60);
}

// Make navigateToPage globally accessible
window.navigateToPage = navigateToPage;

function initPageRouter() {
    // Intercept clicks on any element with data-nav
    document.querySelectorAll('[data-nav]').forEach(el => {
        el.addEventListener('click', function(e) {
            const pageKey = this.getAttribute('data-nav');
            if (pageKey && PAGE_CONFIG[pageKey]) {
                e.preventDefault();
                navigateToPage(pageKey);
                // Close mobile sidebar if open
                if (window.innerWidth < 992) {
                    document.getElementById('appSidebar')?.classList.remove('show');
                    document.getElementById('sidebarBackdrop')?.classList.remove('show');
                }
            }
        });
    });

    // Listen for hash changes (browser back/forward buttons or anchor clicks)
    window.addEventListener('hashchange', () => {
        const hash = window.location.hash.replace(/^#\/?/, '').split('?')[0];
        if (hash) {
            const cleanKey = hash.replace(/-section$/, '');
            if (PAGE_CONFIG[cleanKey]) {
                navigateToPage(cleanKey, false);
            }
        }
    });

    // Handle initial route on page load from current window.location.hash
    const initialHash = window.location.hash.replace(/^#\/?/, '').split('?')[0];
    if (initialHash) {
        const cleanKey = initialHash.replace(/-section$/, '');
        if (PAGE_CONFIG[cleanKey]) {
            navigateToPage(cleanKey, false);
            return;
        }
    }
    navigateToPage('dashboard', false);
}
