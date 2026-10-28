/**
 * SmartTraffic AI — Traffic Level Classification Module
 * Dedicated Vanilla JS Controller for Feature 2: Traffic Level Classification
 * 
 * Features:
 * 1. Multi-filter historical classification summary (Location, Date, Time, Level)
 * 2. Visual LOW (Green), MODERATE (Amber), HIGH (Red) indicators
 * 3. Interactive Chart.js classification distribution chart
 * 4. Interactive Classification Evaluator tool with input validation
 * 5. Quick scenario test presets (Low, Moderate, High)
 * 6. Historical observations registry table with pagination and inspect actions
 * 7. Model transparency: Rule baseline thresholds + Pre-trained RandomForestClassifier (91.25% acc)
 */

(function () {
    'use strict';

    // Module State
    const TC_STATE = {
        city: 'Chennai',
        date: 'All',
        hour: 'All',
        level: 'All',
        page: 1,
        limit: 10,
        chartInstance: null,
        isLoading: false
    };

    document.addEventListener('DOMContentLoaded', () => {
        initTrafficClassification();
    });

    /**
     * Initializes the Traffic Level Classification component
     */
    function initTrafficClassification() {
        const section = document.getElementById('classification-section');
        if (!section) return;

        bindFilterEvents();
        bindEvaluatorEvents();
        bindPresetButtons();
        syncWithGlobalCitySelector();
        fetchClassificationData();

        // Run initial classification evaluation for default sample
        evaluateObservation({
            location: 'Chennai',
            volume: 1250,
            speed: 18,
            weather: 'Rain',
            time: '09:00',
            road_type: 'Main Road'
        });
    }

    /**
     * Binds events for the filter toolbar
     */
    function bindFilterEvents() {
        const cityFilter = document.getElementById('tcCityFilter');
        const dateFilter = document.getElementById('tcDateFilter');
        const hourFilter = document.getElementById('tcHourFilter');
        const levelFilter = document.getElementById('tcLevelFilter');
        const resetBtn = document.getElementById('tcResetFiltersBtn');
        const refreshBtn = document.getElementById('tcRefreshBtn');
        const prevBtn = document.getElementById('tcTablePrevBtn');
        const nextBtn = document.getElementById('tcTableNextBtn');

        if (cityFilter) {
            cityFilter.addEventListener('change', (e) => {
                TC_STATE.city = e.target.value;
                TC_STATE.page = 1;
                fetchClassificationData();
            });
        }

        if (dateFilter) {
            dateFilter.addEventListener('change', (e) => {
                TC_STATE.date = e.target.value;
                TC_STATE.page = 1;
                fetchClassificationData();
            });
        }

        if (hourFilter) {
            hourFilter.addEventListener('change', (e) => {
                TC_STATE.hour = e.target.value;
                TC_STATE.page = 1;
                fetchClassificationData();
            });
        }

        if (levelFilter) {
            levelFilter.addEventListener('change', (e) => {
                TC_STATE.level = e.target.value;
                TC_STATE.page = 1;
                fetchClassificationData();
            });
        }

        if (resetBtn) {
            resetBtn.addEventListener('click', resetFilters);
        }

        if (refreshBtn) {
            refreshBtn.addEventListener('click', () => fetchClassificationData());
        }

        if (prevBtn) {
            prevBtn.addEventListener('click', () => {
                if (TC_STATE.page > 1) {
                    TC_STATE.page--;
                    fetchClassificationData();
                }
            });
        }

        if (nextBtn) {
            nextBtn.addEventListener('click', () => {
                TC_STATE.page++;
                fetchClassificationData();
            });
        }
    }

    /**
     * Binds events for the interactive evaluator form
     */
    function bindEvaluatorEvents() {
        const form = document.getElementById('tcEvaluatorForm');
        if (form) {
            form.addEventListener('submit', (e) => {
                e.preventDefault();
                const loc = document.getElementById('tcEvalLocation')?.value || 'Chennai';
                const road = document.getElementById('tcEvalRoad')?.value || 'Main Road';
                const vol = document.getElementById('tcEvalVolume')?.value;
                const spd = document.getElementById('tcEvalSpeed')?.value;
                const weather = document.getElementById('tcEvalWeather')?.value || 'Clear';
                const time = document.getElementById('tcEvalTime')?.value || '09:00';

                evaluateObservation({
                    location: loc,
                    volume: vol,
                    speed: spd,
                    weather: weather,
                    time: time,
                    road_type: road
                });
            });
        }
    }

    /**
     * Binds quick test scenario preset buttons
     */
    function bindPresetButtons() {
        const btnLow = document.getElementById('tcPresetLow');
        const btnMod = document.getElementById('tcPresetMod');
        const btnHigh = document.getElementById('tcPresetHigh');

        if (btnLow) {
            btnLow.addEventListener('click', () => {
                setFormValues('ECR Express', 'Highway', 320, 52, 'Clear', '06:30');
                evaluateObservation({ location: 'ECR Express', volume: 320, speed: 52, weather: 'Clear', time: '06:30', road_type: 'Highway' });
            });
        }

        if (btnMod) {
            btnMod.addEventListener('click', () => {
                setFormValues('OMR IT Corridor', 'Main Road', 760, 34, 'Cloudy', '12:00');
                evaluateObservation({ location: 'OMR IT Corridor', volume: 760, speed: 34, weather: 'Cloudy', time: '12:00', road_type: 'Main Road' });
            });
        }

        if (btnHigh) {
            btnHigh.addEventListener('click', () => {
                setFormValues('Anna Salai', 'Main Road', 1520, 16, 'Rain', '08:45');
                evaluateObservation({ location: 'Anna Salai', volume: 1520, speed: 16, weather: 'Rain', time: '08:45', road_type: 'Main Road' });
            });
        }
    }

    function setFormValues(loc, road, vol, spd, weather, time) {
        const vEl = document.getElementById('tcEvalVolume');
        const sEl = document.getElementById('tcEvalSpeed');
        const wEl = document.getElementById('tcEvalWeather');
        const tEl = document.getElementById('tcEvalTime');
        const rEl = document.getElementById('tcEvalRoad');

        if (vEl) vEl.value = vol;
        if (sEl) sEl.value = spd;
        if (wEl) wEl.value = weather;
        if (tEl) tEl.value = time;
        if (rEl) rEl.value = road;
    }

    /**
     * Syncs with the top dashboard city selector
     */
    function syncWithGlobalCitySelector() {
        const globalCity = document.getElementById('citySelector');
        if (globalCity) {
            globalCity.addEventListener('change', (e) => {
                const newCity = e.target.value;
                if (newCity && newCity !== TC_STATE.city) {
                    TC_STATE.city = newCity;
                    TC_STATE.page = 1;
                    const cityFilter = document.getElementById('tcCityFilter');
                    if (cityFilter) cityFilter.value = newCity;
                    fetchClassificationData();
                }
            });
        }
    }

    /**
     * Resets filter toolbar back to baseline
     */
    function resetFilters() {
        TC_STATE.city = 'Chennai';
        TC_STATE.date = 'All';
        TC_STATE.hour = 'All';
        TC_STATE.level = 'All';
        TC_STATE.page = 1;

        const cityFilter = document.getElementById('tcCityFilter');
        const dateFilter = document.getElementById('tcDateFilter');
        const hourFilter = document.getElementById('tcHourFilter');
        const levelFilter = document.getElementById('tcLevelFilter');

        if (cityFilter) cityFilter.value = 'Chennai';
        if (dateFilter) dateFilter.value = 'All';
        if (hourFilter) hourFilter.value = 'All';
        if (levelFilter) levelFilter.value = 'All';

        fetchClassificationData();
    }

    /**
     * Fetches classification summary and historical records from backend
     */
    async function fetchClassificationData() {
        TC_STATE.isLoading = true;
        setTableLoading(true);

        try {
            const params = new URLSearchParams({
                city: TC_STATE.city,
                date: TC_STATE.date,
                hour: TC_STATE.hour,
                level: TC_STATE.level,
                page: TC_STATE.page,
                limit: TC_STATE.limit
            });

            const res = await fetch(`/api/classification/summary?${params.toString()}`);
            if (!res.ok) throw new Error(`HTTP ${res.status}`);

            const data = await res.json();
            TC_STATE.isLoading = false;
            setTableLoading(false);

            if (data.status === 'success') {
                populateDateOptions(data.available_dates);
                renderCategoryCards(data.distribution, data.total_observations);
                renderDistributionChart(data.distribution);
                renderObservationTable(data.observations, data.pagination);
            }
        } catch (err) {
            console.error('[Traffic Classification Error]', err);
            TC_STATE.isLoading = false;
            setTableLoading(false);
            showTableError('Failed to load classification data.');
        }
    }

    /**
     * Populates date filter options once
     */
    function populateDateOptions(dates) {
        const select = document.getElementById('tcDateFilter');
        if (select && select.options.length <= 1 && Array.isArray(dates)) {
            dates.forEach(d => {
                const opt = document.createElement('option');
                opt.value = d;
                opt.textContent = d;
                select.appendChild(opt);
            });
            select.value = TC_STATE.date || 'All';
        }
    }

    /**
     * Renders category stat cards (LOW, MODERATE, HIGH, Total)
     */
    function renderCategoryCards(dist, total) {
        if (!dist) return;

        // Total
        const totalEl = document.getElementById('tcStatTotal');
        if (totalEl) totalEl.textContent = (total || 0).toLocaleString();

        // LOW (Green)
        const lowCntEl = document.getElementById('tcStatLowCount');
        const lowPctEl = document.getElementById('tcStatLowPct');
        if (lowCntEl) lowCntEl.textContent = (dist.LOW?.count || 0).toLocaleString();
        if (lowPctEl) lowPctEl.textContent = `${dist.LOW?.percentage || 0}%`;

        // MODERATE (Amber)
        const modCntEl = document.getElementById('tcStatModCount');
        const modPctEl = document.getElementById('tcStatModPct');
        if (modCntEl) modCntEl.textContent = (dist.MODERATE?.count || 0).toLocaleString();
        if (modPctEl) modPctEl.textContent = `${dist.MODERATE?.percentage || 0}%`;

        // HIGH (Red)
        const highCntEl = document.getElementById('tcStatHighCount');
        const highPctEl = document.getElementById('tcStatHighPct');
        if (highCntEl) highCntEl.textContent = (dist.HIGH?.count || 0).toLocaleString();
        if (highPctEl) highPctEl.textContent = `${dist.HIGH?.percentage || 0}%`;
    }

    /**
     * Renders the Chart.js distribution chart (Requirement 5)
     */
    function renderDistributionChart(dist) {
        const canvas = document.getElementById('tcDistributionChart');
        if (!canvas || !dist) return;

        const low = dist.LOW?.count || 0;
        const mod = dist.MODERATE?.count || 0;
        const high = dist.HIGH?.count || 0;

        if (TC_STATE.chartInstance) {
            TC_STATE.chartInstance.destroy();
            TC_STATE.chartInstance = null;
        }

        const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
        const labelColor = isDark ? '#cbd5e1' : '#475569';

        const ctx = canvas.getContext('2d');
        TC_STATE.chartInstance = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: ['LOW Flow (Green)', 'MODERATE Flow (Amber)', 'HIGH Congestion (Red)'],
                datasets: [{
                    data: [low, mod, high],
                    backgroundColor: ['#10b981', '#f59e0b', '#ef4444'],
                    borderColor: isDark ? '#172033' : '#ffffff',
                    borderWidth: 2,
                    hoverOffset: 6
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
                            color: labelColor,
                            usePointStyle: true,
                            boxWidth: 8
                        }
                    },
                    tooltip: {
                        backgroundColor: isDark ? '#0b1120' : 'rgba(15, 23, 42, 0.9)',
                        titleFont: { family: 'Plus Jakarta Sans', size: 13, weight: 700 },
                        bodyFont: { family: 'Plus Jakarta Sans', size: 12 },
                        padding: 10,
                        cornerRadius: 8,
                        callbacks: {
                            label: function (context) {
                                const val = context.raw || 0;
                                const total = low + mod + high;
                                const pct = total > 0 ? ((val / total) * 100).toFixed(1) : 0;
                                return ` ${val.toLocaleString()} observations (${pct}%)`;
                            }
                        }
                    }
                },
                cutout: '65%'
            }
        });
    }

    /**
     * Renders the historical observations table
     */
    function renderObservationTable(observations, pagination) {
        const tbody = document.getElementById('tcTableBody');
        const countBadge = document.getElementById('tcTableCountBadge');
        const pageLabel = document.getElementById('tcTablePageLabel');
        const prevBtn = document.getElementById('tcTablePrevBtn');
        const nextBtn = document.getElementById('tcTableNextBtn');

        if (!tbody) return;

        const list = Array.isArray(observations) ? observations : [];
        if (countBadge && pagination) {
            countBadge.textContent = `${pagination.total_records?.toLocaleString() || 0} Records`;
        }

        if (pagination && pageLabel) {
            pageLabel.textContent = `Page ${pagination.page} of ${pagination.total_pages}`;
            if (prevBtn) prevBtn.disabled = pagination.page <= 1;
            if (nextBtn) nextBtn.disabled = pagination.page >= pagination.total_pages;
        }

        if (list.length === 0) {
            tbody.innerHTML = `<tr><td colspan="7" class="text-center text-muted py-4">No historical observations match this filter.</td></tr>`;
            return;
        }

        tbody.innerHTML = list.map(item => {
            const cong = (item.congestion_level || 'MODERATE').toUpperCase();
            const pillClass = cong === 'HIGH' ? 'high' : (cong === 'MODERATE' ? 'moderate' : 'low');

            return `
                <tr>
                    <td>
                        <span class="fw-bold text-primary-theme">#${item.sample_id}</span>
                        <div class="smaller text-muted">${item.date} &bull; ${item.time}</div>
                    </td>
                    <td>
                        <div class="fw-bold text-primary-theme">${item.corridor}</div>
                        <div class="smaller text-muted">${item.city}</div>
                    </td>
                    <td>
                        <span class="badge theme-badge-subtle">${item.road_type}</span>
                    </td>
                    <td>
                        <div class="fw-bold text-primary-theme">${Number(item.vehicle_volume).toLocaleString()}</div>
                        <div class="smaller text-muted">veh/hr</div>
                    </td>
                    <td>
                        <div class="fw-bold text-primary-theme">${item.average_speed} km/h</div>
                        <div class="smaller text-muted">${item.weather}</div>
                    </td>
                    <td>
                        <span class="tc-pill ${pillClass}">
                            <i class="bi bi-circle-fill smaller"></i>${cong}
                        </span>
                    </td>
                    <td>
                        <button class="btn btn-sm btn-outline-primary py-1 px-2 rounded-2 tc-inspect-btn"
                            data-loc="${item.corridor}"
                            data-city="${item.city}"
                            data-road="${item.road_type}"
                            data-vol="${item.vehicle_volume}"
                            data-spd="${item.average_speed}"
                            data-weather="${item.weather}"
                            data-time="${item.time}">
                            <i class="bi bi-search me-1"></i>Inspect
                        </button>
                    </td>
                </tr>
            `;
        }).join('');

        // Bind inspect buttons
        tbody.querySelectorAll('.tc-inspect-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const b = e.currentTarget;
                const loc = b.getAttribute('data-loc');
                const road = b.getAttribute('data-road');
                const vol = b.getAttribute('data-vol');
                const spd = b.getAttribute('data-spd');
                const weather = b.getAttribute('data-weather');
                const time = b.getAttribute('data-time');

                setFormValues(loc, road, vol, spd, weather, time);
                evaluateObservation({
                    location: loc,
                    volume: vol,
                    speed: spd,
                    weather: weather,
                    time: time,
                    road_type: road
                });

                // Smooth scroll to evaluator
                document.getElementById('tcEvaluatorContainer')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            });
        });
    }

    /**
     * Executes interactive classification of an observation (Requirements 3, 4, 8)
     */
    async function evaluateObservation(params) {
        const alertBox = document.getElementById('tcValidationAlert');
        const resultContainer = document.getElementById('tcResultContainer');
        if (alertBox) alertBox.style.display = 'none';

        try {
            const res = await fetch('/api/classification/classify', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(params)
            });

            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const data = await res.json();

            // Handle validation error
            if (data.status === 'error') {
                if (alertBox) {
                    alertBox.className = 'tc-alert-box danger';
                    alertBox.style.display = 'block';
                    alertBox.innerHTML = `<i class="bi bi-exclamation-triangle-fill me-2"></i>${data.message}`;
                }
                return;
            }

            // Show warnings if any
            if (data.warnings && data.warnings.length > 0 && alertBox) {
                alertBox.className = 'tc-alert-box warning';
                alertBox.style.display = 'block';
                alertBox.innerHTML = `<i class="bi bi-info-circle-fill me-2"></i>${data.warnings.join(' ')}`;
            }

            renderClassificationResult(data);

        } catch (err) {
            console.error('[Classify Error]', err);
            if (alertBox) {
                alertBox.className = 'tc-alert-box danger';
                alertBox.style.display = 'block';
                alertBox.innerHTML = `<i class="bi bi-exclamation-octagon-fill me-2"></i>Failed to classify observation: ${err.message}`;
            }
        }
    }

    /**
     * Renders the classification result card with green/amber/red indicators and explanation
     */
    function renderClassificationResult(data) {
        const box = document.getElementById('tcResultBox');
        const iconEl = document.getElementById('tcResultIcon');
        const badgeEl = document.getElementById('tcResultBadge');
        const explEl = document.getElementById('tcResultExplanation');
        const ruleEl = document.getElementById('tcResultRule');
        const paramEl = document.getElementById('tcResultParams');
        const mlContainer = document.getElementById('tcMlResultContainer');

        if (!box) return;

        const color = data.color || 'amber';
        const level = data.classification || 'MODERATE';

        // Update container classes
        box.className = `tc-result-box ${color}`;

        // Icon & Badge
        const iconClass = color === 'green' ? 'bi-check-circle-fill' : (color === 'red' ? 'bi-exclamation-octagon-fill' : 'bi-exclamation-triangle-fill');
        if (iconEl) iconEl.innerHTML = `<i class="bi ${iconClass}"></i>`;
        if (badgeEl) badgeEl.textContent = `${level} TRAFFIC FLOW`;

        // Telemetry details
        if (paramEl) {
            paramEl.innerHTML = `
                <span><i class="bi bi-geo-alt-fill text-danger me-1"></i>${data.location} (${data.road_type})</span> &bull;
                <span><i class="bi bi-car-front-fill text-primary me-1"></i>${data.volume.toLocaleString()} veh/hr</span> &bull;
                <span><i class="bi bi-speedometer2 text-info me-1"></i>${data.speed} km/h</span> &bull;
                <span><i class="bi bi-cloud-sun text-warning me-1"></i>${data.weather}</span>
            `;
        }

        // Explanation
        if (explEl) {
            explEl.textContent = data.explanation || '';
            explEl.className = 'small fw-semibold text-primary-theme mb-2';
        }
        if (ruleEl) {
            ruleEl.className = 'tc-result-rule-box p-3 rounded-3 border text-start';
            ruleEl.innerHTML = `
                <div class="small fw-bold text-primary-theme mb-1"><i class="bi bi-diagram-3-fill me-1 text-primary"></i>Baseline Classification Logic:</div>
                <div class="smaller text-secondary">${data.rule_matched}: <code class="tc-rule-code">${data.baseline_thresholds?.low_condition || ''}</code> &bull; <code class="tc-rule-code">${data.baseline_thresholds?.high_condition || ''}</code></div>
                <div class="smaller text-muted mt-1 fst-italic">${data.baseline_thresholds?.note || ''}</div>
            `;
        }

        // Pre-trained ML evaluation block
        if (mlContainer && data.ml_model_evaluation) {
            const ml = data.ml_model_evaluation;
            if (ml.available) {
                mlContainer.innerHTML = `
                    <div class="tc-ml-card p-3 border rounded-3 mt-3 text-start">
                        <div class="d-flex justify-content-between align-items-center mb-1">
                            <span class="smaller fw-bold text-uppercase text-muted"><i class="bi bi-cpu-fill text-primary me-1"></i>Pre-Trained ML Classifier</span>
                            <span class="tc-pill ${ml.predicted_level.toLowerCase()} py-0 px-2 smaller">${ml.predicted_level}</span>
                        </div>
                        <div class="smaller text-secondary mb-2">
                            Model: <strong class="text-primary-theme">${ml.model_name}</strong> &bull; Verified Accuracy: <strong class="text-primary-theme">${ml.model_accuracy}</strong>
                        </div>
                        ${ml.class_probabilities ? `
                            <div class="d-flex gap-2 align-items-center smaller flex-wrap">
                                <span class="text-secondary fw-semibold">Class Confidence:</span>
                                <span class="tc-conf-badge conf-low">LOW: ${ml.class_probabilities.LOW || 0}%</span>
                                <span class="tc-conf-badge conf-mod">MOD: ${ml.class_probabilities.MODERATE || 0}%</span>
                                <span class="tc-conf-badge conf-high">HIGH: ${ml.class_probabilities.HIGH || 0}%</span>
                            </div>
                        ` : ''}
                    </div>
                `;
            } else {
                mlContainer.innerHTML = '';
            }
        }
    }

    function setTableLoading(loading) {
        const tbody = document.getElementById('tcTableBody');
        if (loading && tbody) {
            tbody.innerHTML = `<tr><td colspan="7" class="text-center py-4 text-muted"><span class="spinner-border spinner-border-sm me-2"></span>Loading observations...</td></tr>`;
        }
    }

    function showTableError(msg) {
        const tbody = document.getElementById('tcTableBody');
        if (tbody) {
            tbody.innerHTML = `<tr><td colspan="7" class="text-center py-4 text-danger"><i class="bi bi-exclamation-circle me-1"></i>${msg}</td></tr>`;
        }
    }

    // Listen for global theme changes to update Chart.js instances cleanly
    window.addEventListener('themeChanged', function (e) {
        const theme = e.detail && e.detail.theme ? e.detail.theme : (document.documentElement.getAttribute('data-theme') || 'light');
        const isDark = theme === 'dark';
        const labelColor = isDark ? '#cbd5e1' : '#475569';

        if (TC_STATE.chartInstance) {
            try {
                const c = TC_STATE.chartInstance;
                if (c.options && c.options.plugins && c.options.plugins.legend && c.options.plugins.legend.labels) {
                    c.options.plugins.legend.labels.color = labelColor;
                }
                if (c.options && c.options.plugins && c.options.plugins.tooltip) {
                    c.options.plugins.tooltip.backgroundColor = isDark ? '#0b1120' : 'rgba(15, 23, 42, 0.9)';
                }
                if (c.data && c.data.datasets && c.data.datasets[0]) {
                    c.data.datasets[0].borderColor = isDark ? '#172033' : '#ffffff';
                }
                c.update();
            } catch (err) {
                console.warn('[TrafficClassification] Error updating chart theme:', err);
            }
        }
    });

})();
