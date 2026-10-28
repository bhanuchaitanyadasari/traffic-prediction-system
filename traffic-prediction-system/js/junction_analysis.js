/**
 * SmartTraffic AI — Route Junction Analysis Module
 * Dedicated Vanilla JS Controller for Feature 1: Route Junction Analysis
 * 
 * Features:
 * 1. Road junction & corridor telemetry exploration (Volume, Speed, Congestion)
 * 2. Cross-junction volume comparison with dual-axis Chart.js visualization
 * 3. Directional traffic distribution (with genuine data source verification & honest unavailable handling)
 * 4. Junction comparison telemetry table with quick focus actions
 * 5. Congestion Hotspot ranking using clearly defined formula
 * 6. Multi-filter toolbar (Location, Junction, Date, Hour)
 * 7. Loading, empty-data, and error states
 * 8. Explicit data provenance attribution (Historical dataset vs demonstration)
 */

(function () {
    'use strict';

    // Module State
    const JA_STATE = {
        city: 'Chennai',
        junction: 'All',
        date: 'All',
        hour: 'All',
        sensorLocation: null,
        data: null,
        chartInstance: null,
        directionalChartInstance: null,
        isLoading: false
    };

    document.addEventListener('DOMContentLoaded', () => {
        initJunctionAnalysis();
    });

    /**
     * Initializes the Junction Analysis component
     */
    function initJunctionAnalysis() {
        const section = document.getElementById('junction-analysis-section');
        if (!section) return;

        bindFilterEvents();
        syncWithGlobalCitySelector();
        fetchJunctionData();
    }

    /**
     * Binds events for the filter toolbar controls
     */
    function bindFilterEvents() {
        const cityFilter = document.getElementById('jaCityFilter');
        const junctionFilter = document.getElementById('jaJunctionFilter');
        const dateFilter = document.getElementById('jaDateFilter');
        const hourFilter = document.getElementById('jaHourFilter');
        const resetBtn = document.getElementById('jaResetFiltersBtn');
        const refreshBtn = document.getElementById('jaRefreshBtn');

        if (cityFilter) {
            cityFilter.addEventListener('change', (e) => {
                JA_STATE.city = e.target.value;
                JA_STATE.junction = 'All'; // reset junction on city change
                fetchJunctionData(true);
            });
        }

        if (junctionFilter) {
            junctionFilter.addEventListener('change', (e) => {
                JA_STATE.junction = e.target.value;
                fetchJunctionData(false);
            });
        }

        if (dateFilter) {
            dateFilter.addEventListener('change', (e) => {
                JA_STATE.date = e.target.value;
                fetchJunctionData(false);
            });
        }

        if (hourFilter) {
            hourFilter.addEventListener('change', (e) => {
                JA_STATE.hour = e.target.value;
                fetchJunctionData(false);
            });
        }

        if (resetBtn) {
            resetBtn.addEventListener('click', () => {
                resetFilters();
            });
        }

        if (refreshBtn) {
            refreshBtn.addEventListener('click', () => {
                fetchJunctionData(false);
            });
        }
    }

    /**
     * Listens to the global top-level city selector to keep the dashboard cohesive
     */
    function syncWithGlobalCitySelector() {
        const globalCity = document.getElementById('citySelector');
        if (globalCity) {
            globalCity.addEventListener('change', (e) => {
                const newCity = e.target.value;
                if (newCity && newCity !== JA_STATE.city) {
                    JA_STATE.city = newCity;
                    JA_STATE.junction = 'All';
                    const jaCityFilter = document.getElementById('jaCityFilter');
                    if (jaCityFilter) jaCityFilter.value = newCity;
                    fetchJunctionData(true);
                }
            });
        }
    }

    /**
     * Resets all filters back to defaults
     */
    function resetFilters() {
        JA_STATE.city = 'Chennai';
        JA_STATE.junction = 'All';
        JA_STATE.date = 'All';
        JA_STATE.hour = 'All';

        const cityFilter = document.getElementById('jaCityFilter');
        const junctionFilter = document.getElementById('jaJunctionFilter');
        const dateFilter = document.getElementById('jaDateFilter');
        const hourFilter = document.getElementById('jaHourFilter');

        if (cityFilter) cityFilter.value = 'Chennai';
        if (junctionFilter) junctionFilter.value = 'All';
        if (dateFilter) dateFilter.value = 'All';
        if (hourFilter) hourFilter.value = 'All';

        fetchJunctionData(true);
    }

    /**
     * Fetches junction analysis data from backend REST API
     */
    async function fetchJunctionData(isCityChange = false) {
        JA_STATE.isLoading = true;
        setLoadingState(true);

        try {
            const params = new URLSearchParams({
                city: JA_STATE.city,
                junction: JA_STATE.junction,
                date: JA_STATE.date,
                hour: JA_STATE.hour
            });

            const response = await fetch(`/api/junctions/analysis?${params.toString()}`);
            if (!response.ok) {
                throw new Error(`Server returned HTTP ${response.status}`);
            }

            const data = await response.json();
            JA_STATE.data = data;
            JA_STATE.isLoading = false;
            setLoadingState(false);

            if (data.status === 'empty') {
                showEmptyState(data.message);
                return;
            }

            if (data.status === 'error') {
                showErrorState(data.message || 'Error processing junction analysis.');
                return;
            }

            // Normal success display
            hideStates();
            populateFilterDropdowns(data, isCityChange);
            renderProvenanceBadge(data);
            renderSummaryCards(data);
            renderVolumeComparisonChart(data);
            renderDirectionalFlowCard(data.directional_flow, data.selected_junction);
            renderJunctionTable(data);
            renderHotspotsList(data);

        } catch (error) {
            console.error('[Junction Analysis Error]', error);
            JA_STATE.isLoading = false;
            setLoadingState(false);
            showErrorState(`Unable to load junction analysis: ${error.message}. Ensure backend server is active.`);
        }
    }

    /**
     * Toggles the loading skeleton / spinner
     */
    function setLoadingState(loading) {
        const loader = document.getElementById('jaLoadingState');
        const content = document.getElementById('jaContentContainer');
        const emptyState = document.getElementById('jaEmptyState');
        const errorState = document.getElementById('jaErrorState');

        if (loader) loader.style.display = loading ? 'block' : 'none';
        if (loading) {
            if (content) content.style.display = 'none';
            if (emptyState) emptyState.style.display = 'none';
            if (errorState) errorState.style.display = 'none';
        }
    }

    /**
     * Displays empty-data state
     */
    function showEmptyState(msg) {
        const loader = document.getElementById('jaLoadingState');
        const content = document.getElementById('jaContentContainer');
        const emptyState = document.getElementById('jaEmptyState');
        const errorState = document.getElementById('jaErrorState');
        const msgEl = document.getElementById('jaEmptyMessage');

        if (loader) loader.style.display = 'none';
        if (content) content.style.display = 'none';
        if (errorState) errorState.style.display = 'none';
        if (emptyState) emptyState.style.display = 'block';
        if (msgEl) msgEl.textContent = msg || 'No traffic observations recorded for the selected filter combination.';
    }

    /**
     * Displays error state
     */
    function showErrorState(msg) {
        const loader = document.getElementById('jaLoadingState');
        const content = document.getElementById('jaContentContainer');
        const emptyState = document.getElementById('jaEmptyState');
        const errorState = document.getElementById('jaErrorState');
        const msgEl = document.getElementById('jaErrorMessage');

        if (loader) loader.style.display = 'none';
        if (content) content.style.display = 'none';
        if (emptyState) emptyState.style.display = 'none';
        if (errorState) errorState.style.display = 'block';
        if (msgEl) msgEl.textContent = msg || 'An unexpected error occurred while communicating with the server.';
    }

    /**
     * Hides all state banners and shows the content area
     */
    function hideStates() {
        const loader = document.getElementById('jaLoadingState');
        const emptyState = document.getElementById('jaEmptyState');
        const errorState = document.getElementById('jaErrorState');
        const content = document.getElementById('jaContentContainer');

        if (loader) loader.style.display = 'none';
        if (emptyState) emptyState.style.display = 'none';
        if (errorState) errorState.style.display = 'none';
        if (content) content.style.display = 'block';
    }

    /**
     * Populates Junction and Date select elements using dataset fields
     */
    function populateFilterDropdowns(data, isCityChange) {
        // Populate Junction dropdown
        const junctionFilter = document.getElementById('jaJunctionFilter');
        if (junctionFilter && (isCityChange || junctionFilter.options.length <= 1)) {
            const currentVal = JA_STATE.junction;
            junctionFilter.innerHTML = '<option value="All">All Corridors & Junctions (City Overview)</option>';
            if (Array.isArray(data.available_junctions)) {
                data.available_junctions.forEach(j => {
                    const opt = document.createElement('option');
                    opt.value = j.corridor;
                    opt.textContent = `${j.corridor} (${j.road_type} • ${j.lanes}L)`;
                    junctionFilter.appendChild(opt);
                });
            }
            junctionFilter.value = currentVal || 'All';
        }

        // Populate Date dropdown once
        const dateFilter = document.getElementById('jaDateFilter');
        if (dateFilter && dateFilter.options.length <= 1 && Array.isArray(data.available_dates)) {
            dateFilter.innerHTML = '<option value="All">All Observation Dates (Average)</option>';
            data.available_dates.forEach(d => {
                const opt = document.createElement('option');
                opt.value = d;
                opt.textContent = d;
                dateFilter.appendChild(opt);
            });
            dateFilter.value = JA_STATE.date || 'All';
        }
    }

    /**
     * Renders data origin and dataset source badges (Requirement 10)
     */
    function renderProvenanceBadge(data) {
        const badge = document.getElementById('jaDataOriginBadge');
        if (!badge) return;

        const isDemo = data.is_demonstration === true;
        const origin = data.data_origin || 'Historical Traffic Dataset (ml/data/traffic_data.csv)';
        const count = data.matching_records ? `${data.matching_records.toLocaleString()} records analyzed` : 'Genuine dataset observations';

        badge.className = `ja-badge-origin ${isDemo ? 'demo' : 'historical'}`;
        badge.innerHTML = `
            <i class="bi ${isDemo ? 'bi-broadcast' : 'bi-database-check'}"></i>
            <span>${isDemo ? 'Live Demonstration Stream' : 'Historical Traffic Observations'} (${count})</span>
        `;
    }

    /**
     * Renders the 4 key summary metrics cards
     */
    function renderSummaryCards(data) {
        const s = data.summary || {};

        // 1. Traffic Volume
        const volEl = document.getElementById('jaMetricVolume');
        const volSubEl = document.getElementById('jaMetricVolumeSub');
        if (volEl) volEl.textContent = Number(s.total_volume_hourly || 0).toLocaleString();
        if (volSubEl) volSubEl.textContent = `Peak Window: ${s.peak_hour || 'N/A'}`;

        // 2. Average Speed
        const spdEl = document.getElementById('jaMetricSpeed');
        const spdSubEl = document.getElementById('jaMetricSpeedSub');
        if (spdEl) spdEl.textContent = `${(s.average_speed_kmh || 0).toFixed(1)}`;
        if (spdSubEl) {
            const spd = s.average_speed_kmh || 0;
            const flowText = spd < 25 ? 'Bottleneck crawl' : (spd < 40 ? 'Moderate steady flow' : 'Free flowing speed');
            spdSubEl.textContent = flowText;
        }

        // 3. Congestion Level Pill
        const congPill = document.getElementById('jaMetricCongestion');
        const congSub = document.getElementById('jaMetricCongestionSub');
        const level = (s.congestion_level || 'MODERATE').toUpperCase();
        if (congPill) {
            congPill.className = `ja-pill ${level.toLowerCase()}`;
            congPill.innerHTML = `<i class="bi bi-circle-fill smaller me-1"></i>${level}`;
        }
        if (congSub && s.congestion_breakdown) {
            const b = s.congestion_breakdown;
            congSub.textContent = `High: ${b.HIGH || 0} • Mod: ${b.MODERATE || 0} • Low: ${b.LOW || 0} observations`;
        }

        // 4. Infrastructure & Fleet
        const roadEl = document.getElementById('jaMetricRoad');
        const roadSubEl = document.getElementById('jaMetricRoadSub');
        if (roadEl) roadEl.textContent = `${s.road_type || 'Main Road'} (${s.lanes || 4} Lanes)`;
        if (roadSubEl) roadSubEl.textContent = `Dominant Fleet: ${s.dominant_vehicle_type || 'Cars'}`;

        // Active Segment Header
        const segNameEl = document.getElementById('jaActiveSegmentName');
        if (segNameEl) segNameEl.textContent = data.selected_junction || 'Selected Segment';
    }

    /**
     * Renders the cross-junction volume comparison chart using Chart.js (Requirement 3)
     */
    function renderVolumeComparisonChart(data) {
        const canvas = document.getElementById('jaVolumeChart');
        if (!canvas) return;

        const list = Array.isArray(data.comparison) ? data.comparison : [];
        if (list.length === 0) return;

        const labels = list.map(item => item.corridor);
        const volumes = list.map(item => item.volume);
        const speeds = list.map(item => item.speed);

        // Highlight selected junction if specific one chosen
        const backgroundColors = list.map(item => {
            if (data.selected_junction && item.corridor.toLowerCase() === data.selected_junction.toLowerCase()) {
                return '#2563eb'; // vivid brand blue
            }
            return item.congestion === 'HIGH' ? 'rgba(239, 68, 68, 0.75)' : (item.congestion === 'MODERATE' ? 'rgba(245, 158, 11, 0.75)' : 'rgba(16, 185, 129, 0.75)');
        });

        const borderColors = list.map(item => {
            if (data.selected_junction && item.corridor.toLowerCase() === data.selected_junction.toLowerCase()) {
                return '#1d4ed8';
            }
            return item.congestion === 'HIGH' ? '#dc2626' : (item.congestion === 'MODERATE' ? '#d97706' : '#059669');
        });

        const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
        const axisLabelColor = isDark ? '#cbd5e1' : '#475569';
        const gridColor = isDark ? 'rgba(255, 255, 255, 0.08)' : '#f1f5f9';
        const textColor = isDark ? '#94a3b8' : '#64748b';

        // Destroy previous chart instance if present
        if (JA_STATE.chartInstance) {
            JA_STATE.chartInstance.destroy();
            JA_STATE.chartInstance = null;
        }

        const ctx = canvas.getContext('2d');
        JA_STATE.chartInstance = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: labels,
                datasets: [
                    {
                        label: 'Traffic Volume (veh/hr)',
                        data: volumes,
                        backgroundColor: backgroundColors,
                        borderColor: borderColors,
                        borderWidth: 1.5,
                        borderRadius: 6,
                        yAxisID: 'yVolume'
                    },
                    {
                        label: 'Average Speed (km/h)',
                        data: speeds,
                        type: 'line',
                        borderColor: '#6366f1',
                        backgroundColor: 'rgba(99, 102, 241, 0.1)',
                        pointBackgroundColor: '#4f46e5',
                        pointBorderColor: '#ffffff',
                        pointRadius: 5,
                        pointHoverRadius: 7,
                        borderWidth: 2.5,
                        tension: 0.3,
                        yAxisID: 'ySpeed'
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
                        position: 'top',
                        labels: {
                            font: { family: 'Plus Jakarta Sans', size: 12, weight: 600 },
                            color: axisLabelColor,
                            usePointStyle: true,
                            boxWidth: 8
                        }
                    },
                    tooltip: {
                        backgroundColor: isDark ? '#0b1120' : 'rgba(15, 23, 42, 0.9)',
                        titleColor: '#ffffff',
                        bodyColor: '#e2e8f0',
                        titleFont: { family: 'Plus Jakarta Sans', size: 13, weight: 700 },
                        bodyFont: { family: 'Plus Jakarta Sans', size: 12 },
                        padding: 10,
                        cornerRadius: 8,
                        callbacks: {
                            afterBody: function (context) {
                                const idx = context[0].dataIndex;
                                const item = list[idx];
                                return [
                                    `Congestion: ${item.congestion}`,
                                    `Road: ${item.road_type} (${item.lanes} Lanes)`,
                                    `Dominant Fleet: ${item.dominant_vehicle}`
                                ];
                            }
                        }
                    }
                },
                scales: {
                    x: {
                        grid: { display: false },
                        ticks: {
                            font: { family: 'Plus Jakarta Sans', size: 11, weight: 500 },
                            color: axisLabelColor,
                            maxRotation: 25,
                            minRotation: 0
                        }
                    },
                    yVolume: {
                        type: 'linear',
                        display: true,
                        position: 'left',
                        title: {
                            display: true,
                            text: 'Volume (Vehicles/Hour)',
                            font: { family: 'Plus Jakarta Sans', size: 11, weight: 600 },
                            color: textColor
                        },
                        grid: { color: gridColor },
                        ticks: {
                            font: { family: 'Plus Jakarta Sans', size: 11 },
                            color: textColor
                        }
                    },
                    ySpeed: {
                        type: 'linear',
                        display: true,
                        position: 'right',
                        title: {
                            display: true,
                            text: 'Speed (km/h)',
                            font: { family: 'Plus Jakarta Sans', size: 11, weight: 600 },
                            color: '#6366f1'
                        },
                        grid: { drawOnChartArea: false },
                        ticks: {
                            font: { family: 'Plus Jakarta Sans', size: 11 },
                            color: '#6366f1'
                        }
                    }
                }
            }
        });
    }

    /**
     * Renders directional traffic distribution or honest unavailable state (Requirement 4)
     */
    function renderDirectionalFlowCard(dirFlow, currentJunction) {
        const container = document.getElementById('jaDirectionalContainer');
        if (!container) return;

        // Destroy existing directional chart if any
        if (JA_STATE.directionalChartInstance) {
            JA_STATE.directionalChartInstance.destroy();
            JA_STATE.directionalChartInstance = null;
        }

        if (dirFlow && dirFlow.available && Array.isArray(dirFlow.directions) && dirFlow.directions.length > 0) {
            // DIRECTIONAL DATA IS AVAILABLE
            container.innerHTML = `
                <div class="ja-dir-available-banner mb-3">
                    <div class="d-flex align-items-center justify-content-between mb-1">
                        <span class="fw-bold small text-success"><i class="bi bi-compass-fill me-1"></i>Directional Telemetry Active</span>
                        <span class="badge bg-success-subtle text-success">${dirFlow.total_observed_vehicles?.toLocaleString() || 0} vehicles</span>
                    </div>
                    <p class="smaller text-muted mb-0">Location: <strong>${dirFlow.location}</strong> &bull; Source: ${dirFlow.data_source || 'Sensor Network'}</p>
                </div>
                <div class="ja-chart-box-donut mb-3">
                    <canvas id="jaDirectionalChart"></canvas>
                </div>
                <div class="row g-2" id="jaDirectionalPills">
                    ${dirFlow.directions.map(d => `
                        <div class="col-6">
                            <div class="ja-directional-pill">
                                <span class="dir-label"><i class="bi bi-arrow-up-right me-1 text-primary"></i>${d.direction}</span>
                                <span class="dir-val">${d.count.toLocaleString()} (${d.percentage}%)</span>
                            </div>
                        </div>
                    `).join('')}
                </div>
            `;

            // Draw Doughnut Chart
            setTimeout(() => {
                const canvas = document.getElementById('jaDirectionalChart');
                if (!canvas) return;
                const ctx = canvas.getContext('2d');
                const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
                const axisLabelColor = isDark ? '#cbd5e1' : '#475569';

                JA_STATE.directionalChartInstance = new Chart(ctx, {
                    type: 'doughnut',
                    data: {
                        labels: dirFlow.directions.map(d => d.direction),
                        datasets: [{
                            data: dirFlow.directions.map(d => d.count),
                            backgroundColor: ['#2563eb', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'],
                            borderWidth: 2,
                            borderColor: isDark ? '#172033' : '#ffffff'
                        }]
                    },
                    options: {
                        responsive: true,
                        maintainAspectRatio: false,
                        plugins: {
                            legend: {
                                position: 'bottom',
                                labels: { 
                                    font: { family: 'Plus Jakarta Sans', size: 11, weight: 600 }, 
                                    color: axisLabelColor,
                                    boxWidth: 10 
                                }
                            }
                        },
                        cutout: '62%'
                    }
                });
            }, 50);

        } else {
            // DIRECTIONAL DATA IS UNAVAILABLE
            const targetName = currentJunction && currentJunction !== 'All' ? currentJunction : 'the selected road network';
            container.innerHTML = `
                <div class="ja-dir-unavailable-banner">
                    <div class="mb-2">
                        <i class="bi bi-signpost-2 fs-2 text-muted"></i>
                    </div>
                    <h6 class="fw-bold mb-1 text-dark">Directional Data Unavailable</h6>
                    <p class="smaller text-muted mb-2">
                        Direction-specific inductive loop sensors are not deployed on <strong>${targetName}</strong>.
                        Bi-directional aggregate flow is monitored via arterial loop detectors.
                    </p>
                    <div class="p-2 rounded bg-light border text-start smaller text-muted mb-3">
                        <i class="bi bi-shield-lock-fill text-primary me-1"></i>
                        <strong>Data Integrity Principle:</strong> Actual field observations are preserved; no directional breakdown values are fabricated.
                    </div>
                    <div class="text-start">
                        <label class="smaller fw-bold text-muted mb-1 d-block"><i class="bi bi-broadcast text-primary me-1"></i>Explore Deployed Directional Sensors (Archive Network):</label>
                        <select class="form-select form-select-sm" id="jaSensorLocationSelector">
                            <option value="">-- Choose a sensor-equipped location --</option>
                            <option value="Jl. Sudirman - Bundaran HI">Jl. Sudirman - Bundaran HI (Inductive Loop)</option>
                            <option value="Jl. Thamrin - Monas">Jl. Thamrin - Monas (Radar Sensor)</option>
                            <option value="Jl. Gatot Subroto - Kuningan">Jl. Gatot Subroto - Kuningan (Multi-Lane)</option>
                            <option value="Jl. Rasuna Said - Setiabudi">Jl. Rasuna Said - Setiabudi</option>
                            <option value="Jl. HR Rasuna Said - Casablanca">Jl. HR Rasuna Said - Casablanca</option>
                        </select>
                    </div>
                </div>
            `;

            // Allow user to explore actual sensor records from archive/traffic_sensor_data.csv
            const sensorSelect = document.getElementById('jaSensorLocationSelector');
            if (sensorSelect) {
                sensorSelect.addEventListener('change', async (e) => {
                    const loc = e.target.value;
                    if (!loc) return;
                    try {
                        const sRes = await fetch(`/api/directional-flow?location=${encodeURIComponent(loc)}`);
                        if (sRes.ok) {
                            const sData = await sRes.json();
                            renderDirectionalFlowCard(sData, loc);
                        }
                    } catch (err) {
                        console.error('Failed to load sensor flow', err);
                    }
                });
            }
        }
    }

    /**
     * Renders the Junction Comparison Table with quick-select action (Requirement 5)
     */
    function renderJunctionTable(data) {
        const tbody = document.getElementById('jaTableBody');
        const countBadge = document.getElementById('jaTableCount');
        if (!tbody) return;

        const list = Array.isArray(data.comparison) ? data.comparison : [];
        if (countBadge) countBadge.textContent = `${list.length} Corridors`;

        if (list.length === 0) {
            tbody.innerHTML = `<tr><td colspan="7" class="text-center text-muted py-4">No corridor records found.</td></tr>`;
            return;
        }

        tbody.innerHTML = list.map(item => {
            const isSelected = data.selected_junction && item.corridor.toLowerCase() === data.selected_junction.toLowerCase();
            const cong = (item.congestion || 'MODERATE').toUpperCase();
            const pillClass = cong === 'HIGH' ? 'high' : (cong === 'MODERATE' ? 'moderate' : 'low');

            return `
                <tr class="${isSelected ? 'selected-row' : ''}">
                    <td>
                        <div class="fw-bold text-primary-theme">${item.corridor}</div>
                        <div class="smaller text-muted">${data.city || 'Urban Network'}</div>
                    </td>
                    <td>
                        <span class="badge theme-badge-subtle">${item.road_type}</span>
                        <span class="smaller text-muted ms-1">${item.lanes} Lanes</span>
                    </td>
                    <td>
                        <div class="fw-bold text-primary-theme">${Number(item.volume).toLocaleString()}</div>
                        <div class="smaller text-muted">vehicles/hr</div>
                    </td>
                    <td>
                        <div class="fw-bold ${item.speed < 20 ? 'text-danger' : 'text-primary-theme'}">${item.speed} km/h</div>
                        <div class="smaller text-muted">${item.speed < 20 ? 'Slow queue' : 'Normal flow'}</div>
                    </td>
                    <td>
                        <span class="ja-pill ${pillClass}">
                            <i class="bi bi-circle-fill smaller me-1"></i>${cong}
                        </span>
                    </td>
                    <td>
                        <span class="small text-secondary"><i class="bi bi-car-front me-1"></i>${item.dominant_vehicle || 'Cars'}</span>
                    </td>
                    <td>
                        <button class="btn btn-sm ${isSelected ? 'btn-primary' : 'btn-outline-primary'} py-1 px-2 rounded-2 ja-select-junction-btn" data-corridor="${item.corridor}">
                            <i class="bi ${isSelected ? 'bi-check2' : 'bi-crosshair'} me-1"></i>${isSelected ? 'Focused' : 'Select'}
                        </button>
                    </td>
                </tr>
            `;
        }).join('');

        // Bind click events on "Select" buttons in table
        tbody.querySelectorAll('.ja-select-junction-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const corridor = e.currentTarget.getAttribute('data-corridor');
                if (corridor) {
                    JA_STATE.junction = corridor;
                    const jFilter = document.getElementById('jaJunctionFilter');
                    if (jFilter) jFilter.value = corridor;
                    fetchJunctionData(false);
                }
            });
        });
    }

    /**
     * Renders the Congestion Hotspot Ranking with clearly defined metric (Requirement 6)
     */
    function renderHotspotsList(data) {
        const container = document.getElementById('jaHotspotsContainer');
        const metricEl = document.getElementById('jaMetricExplanation');
        if (!container) return;

        if (metricEl && data.metric_explanation) {
            metricEl.textContent = data.metric_explanation;
        }

        const hotspots = Array.isArray(data.hotspots) ? data.hotspots : [];
        if (hotspots.length === 0) {
            container.innerHTML = `<div class="text-center text-muted py-3 small">No bottleneck hotspots detected.</div>`;
            return;
        }

        container.innerHTML = hotspots.map((h, idx) => {
            const isSelected = data.selected_junction && h.corridor.toLowerCase() === data.selected_junction.toLowerCase();
            const statusClass = h.status === 'HIGH' ? 'high' : (h.status === 'MODERATE' ? 'moderate' : 'low');

            return `
                <div class="ja-hotspot-item ${isSelected ? 'border-primary bg-primary-subtle' : ''}" data-corridor="${h.corridor}">
                    <div class="d-flex align-items-center justify-content-between mb-1">
                        <div class="d-flex align-items-center gap-2">
                            <span class="ja-hotspot-rank">#${idx + 1}</span>
                            <div>
                                <span class="fw-bold small text-primary-theme">${h.corridor}</span>
                                <span class="smaller text-muted d-block">${h.city}</span>
                            </div>
                        </div>
                        <span class="ja-pill ${statusClass} py-0 px-2 smaller">
                            ${h.status}
                        </span>
                    </div>
                    <div class="d-flex justify-content-between align-items-center smaller text-muted pt-1 border-top mt-1">
                        <span>High Congestion: <strong>${h.high_congestion_pct}%</strong> of time</span>
                        <span>Hotspot Score: <strong class="text-primary-theme">${h.hotspot_score}</strong></span>
                    </div>
                </div>
            `;
        }).join('');

        // Bind click events on hotspot items to focus that junction
        container.querySelectorAll('.ja-hotspot-item').forEach(item => {
            item.addEventListener('click', (e) => {
                const corridor = e.currentTarget.getAttribute('data-corridor');
                if (corridor) {
                    JA_STATE.junction = corridor;
                    const jFilter = document.getElementById('jaJunctionFilter');
                    if (jFilter) jFilter.value = corridor;
                    fetchJunctionData(false);
                }
            });
        });
    }

    // Listen for global theme changes to update Chart.js instances cleanly
    window.addEventListener('themeChanged', function (e) {
        const theme = e.detail && e.detail.theme ? e.detail.theme : (document.documentElement.getAttribute('data-theme') || 'light');
        const isDark = theme === 'dark';
        const axisColor = isDark ? '#cbd5e1' : '#475569';
        const gridColor = isDark ? 'rgba(255, 255, 255, 0.08)' : '#f1f5f9';
        const textColor = isDark ? '#94a3b8' : '#64748b';

        if (JA_STATE.chartInstance) {
            try {
                const c = JA_STATE.chartInstance;
                if (c.options && c.options.plugins && c.options.plugins.legend) {
                    c.options.plugins.legend.labels.color = axisColor;
                }
                if (c.options && c.options.plugins && c.options.plugins.tooltip) {
                    c.options.plugins.tooltip.backgroundColor = isDark ? '#0b1120' : 'rgba(15, 23, 42, 0.9)';
                }
                if (c.options && c.options.scales) {
                    if (c.options.scales.x && c.options.scales.x.ticks) {
                        c.options.scales.x.ticks.color = axisColor;
                    }
                    if (c.options.scales.yVolume) {
                        if (c.options.scales.yVolume.grid) c.options.scales.yVolume.grid.color = gridColor;
                        if (c.options.scales.yVolume.ticks) c.options.scales.yVolume.ticks.color = textColor;
                        if (c.options.scales.yVolume.title) c.options.scales.yVolume.title.color = textColor;
                    }
                }
                c.update();
            } catch (err) {
                console.warn('[JunctionAnalysis] Error updating chart theme:', err);
            }
        }

        if (JA_STATE.directionalChartInstance) {
            try {
                const dc = JA_STATE.directionalChartInstance;
                if (dc.options && dc.options.plugins && dc.options.plugins.legend && dc.options.plugins.legend.labels) {
                    dc.options.plugins.legend.labels.color = axisColor;
                }
                if (dc.data && dc.data.datasets && dc.data.datasets[0]) {
                    dc.data.datasets[0].borderColor = isDark ? '#172033' : '#ffffff';
                }
                dc.update();
            } catch (err) {
                console.warn('[JunctionAnalysis] Error updating directional chart theme:', err);
            }
        }
    });

})();
