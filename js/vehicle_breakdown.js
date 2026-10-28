/**
 * SmartTraffic AI — Vehicle Type Breakdown Module
 * Dedicated Vanilla JS Controller for Feature 3: Vehicle Type Breakdown
 * 
 * Features:
 * 1. Total observed vehicle count and individual vehicle category counts
 * 2. Doughnut chart for fleet proportion (Two-Wheelers, Cars, Buses, Trucks)
 * 3. Grouped Bar chart comparing vehicle categories across available junctions
 * 4. Detailed table with vehicle type, count, percentage share, and junction
 * 5. Interactive filters: Junction, Date, and Time Period
 * 6. Division-by-zero protection, negative count clamps, and empty state alerts
 * 7. Explicit missing categories disclosure (Auto-rickshaws, Other vehicles)
 * 8. Factual data source labeling (Induction loop sensor telemetry)
 */

(function () {
    'use strict';

    // Module State
    const VB_STATE = {
        city: 'Chennai',
        junction: 'All',
        date: 'All',
        hour: 'All',
        doughnutChart: null,
        barChart: null,
        isLoading: false
    };

    document.addEventListener('DOMContentLoaded', () => {
        initVehicleBreakdown();
    });

    /**
     * Initializes the Vehicle Type Breakdown section
     */
    function initVehicleBreakdown() {
        const section = document.getElementById('vehicle-breakdown-section');
        if (!section) return;

        setupFilterListeners();
        bindGlobalCitySync();
        loadBreakdownData();
    }

    /**
     * Synchronizes with global city switcher if present
     */
    function bindGlobalCitySync() {
        const globalCitySelect = document.getElementById('citySelector') || document.getElementById('headerCitySelector');
        if (globalCitySelect) {
            globalCitySelect.addEventListener('change', (e) => {
                const newCity = e.target.value;
                if (newCity && newCity !== VB_STATE.city) {
                    VB_STATE.city = newCity;
                    VB_STATE.junction = 'All';
                    VB_STATE.date = 'All';
                    VB_STATE.hour = 'All';
                    
                    const localCity = document.getElementById('vbFilterCity');
                    if (localCity) localCity.value = newCity;
                    
                    loadBreakdownData();
                }
            });
        }
    }

    /**
     * Attaches change handlers to local filter controls
     */
    function setupFilterListeners() {
        const citySel = document.getElementById('vbFilterCity');
        const juncSel = document.getElementById('vbFilterJunction');
        const dateSel = document.getElementById('vbFilterDate');
        const hourSel = document.getElementById('vbFilterHour');
        const resetBtn = document.getElementById('vbResetFiltersBtn');

        if (citySel) {
            citySel.addEventListener('change', (e) => {
                VB_STATE.city = e.target.value;
                VB_STATE.junction = 'All';
                VB_STATE.date = 'All';
                VB_STATE.hour = 'All';
                loadBreakdownData();
            });
        }

        if (juncSel) {
            juncSel.addEventListener('change', (e) => {
                VB_STATE.junction = e.target.value;
                loadBreakdownData();
            });
        }

        if (dateSel) {
            dateSel.addEventListener('change', (e) => {
                VB_STATE.date = e.target.value;
                loadBreakdownData();
            });
        }

        if (hourSel) {
            hourSel.addEventListener('change', (e) => {
                VB_STATE.hour = e.target.value;
                loadBreakdownData();
            });
        }

        if (resetBtn) {
            resetBtn.addEventListener('click', () => {
                VB_STATE.junction = 'All';
                VB_STATE.date = 'All';
                VB_STATE.hour = 'All';
                if (juncSel) juncSel.value = 'All';
                if (dateSel) dateSel.value = 'All';
                if (hourSel) hourSel.value = 'All';
                loadBreakdownData();
            });
        }
    }

    /**
     * Fetches vehicle breakdown telemetry from /api/vehicles/breakdown
     */
    async function loadBreakdownData() {
        if (VB_STATE.isLoading) return;
        VB_STATE.isLoading = true;

        const alertBanner = document.getElementById('vbAlertBanner');
        if (alertBanner) alertBanner.style.display = 'none';

        try {
            const params = new URLSearchParams({
                city: VB_STATE.city,
                corridor: VB_STATE.junction,
                date: VB_STATE.date,
                hour: VB_STATE.hour
            });

            const res = await fetch(`/api/vehicles/breakdown?${params.toString()}`);
            if (!res.ok) throw new Error(`HTTP Error ${res.status}`);
            const data = await res.json();

            if (data.status !== 'success') {
                throw new Error(data.message || 'Failed to load vehicle breakdown.');
            }

            // Populate filter options dynamically
            populateFilterOptions(data);

            // Handle empty/unavailable telemetry
            if (!data.data_available || data.total_fleet_volume === 0) {
                if (alertBanner) {
                    alertBanner.style.display = 'block';
                    alertBanner.innerHTML = `<i class="bi bi-info-circle-fill me-2"></i><strong>Notice:</strong> ${data.unavailable_message || 'No telemetry matches the selected filter. Showing zero baseline counts.'}`;
                }
            }

            // Render UI subcomponents
            renderHeaderSummary(data);
            renderCategoryStatCards(data);
            renderDistributionDoughnut(data);
            renderJunctionComparisonBar(data);
            renderDetailedTable(data);
            renderUntrackedCategories(data);
            renderDataSourceMetadata(data);

        } catch (err) {
            console.error('[VehicleBreakdown Error]', err);
            if (alertBanner) {
                alertBanner.style.display = 'block';
                alertBanner.innerHTML = `<i class="bi bi-exclamation-triangle-fill me-2"></i>Failed to fetch vehicle breakdown telemetry: ${err.message}`;
            }
        } finally {
            VB_STATE.isLoading = false;
        }
    }

    /**
     * Populates junction, date, and hour select dropdowns
     */
    function populateFilterOptions(data) {
        const juncSel = document.getElementById('vbFilterJunction');
        const dateSel = document.getElementById('vbFilterDate');
        const hourSel = document.getElementById('vbFilterHour');

        if (juncSel && Array.isArray(data.available_junctions)) {
            const currentVal = VB_STATE.junction;
            juncSel.innerHTML = `<option value="All">All Junctions (${data.city})</option>` +
                data.available_junctions.map(j => `<option value="${j}" ${j === currentVal ? 'selected' : ''}>${j}</option>`).join('');
        }

        if (dateSel && Array.isArray(data.available_dates)) {
            const currentVal = VB_STATE.date;
            dateSel.innerHTML = `<option value="All">All Available Dates (${data.available_dates.length} Days)</option>` +
                data.available_dates.map(d => `<option value="${d}" ${d === currentVal ? 'selected' : ''}>${d}</option>`).join('');
        }

        if (hourSel && Array.isArray(data.available_time_periods)) {
            const currentVal = VB_STATE.hour;
            hourSel.innerHTML = data.available_time_periods.map(tp => {
                const val = tp.startsWith('All') ? 'All' : tp;
                return `<option value="${val}" ${val === currentVal ? 'selected' : ''}>${tp}</option>`;
            }).join('');
        }
    }

    /**
     * Renders header banner total vehicle count
     */
    function renderHeaderSummary(data) {
        const totalCountEl = document.getElementById('vbTotalFleetCount');
        const locationLabelEl = document.getElementById('vbCurrentLocationLabel');
        const dateLabelEl = document.getElementById('vbCurrentDateLabel');

        if (totalCountEl) {
            totalCountEl.textContent = (data.total_fleet_volume || 0).toLocaleString();
        }

        if (locationLabelEl) {
            locationLabelEl.textContent = `${data.selected_junction || data.selected_corridor || 'All Corridors'} • ${data.city}`;
        }

        if (dateLabelEl) {
            const dateStr = VB_STATE.date === 'All' ? 'Complete Sensor History' : `Date: ${VB_STATE.date}`;
            const hourStr = VB_STATE.hour === 'All' ? '24 Hours' : VB_STATE.hour;
            dateLabelEl.textContent = `${dateStr} • ${hourStr}`;
        }
    }

    /**
     * Renders individual category metric cards with counts & percentage progress bars
     */
    function renderCategoryStatCards(data) {
        const categories = data.categories || [];
        const catMap = {};
        categories.forEach(c => { catMap[c.type] = c; });

        // Helper to update a category card
        const updateCard = (typeKey, prefix) => {
            const cat = catMap[typeKey] || { count: 0, percentage: 0 };
            const countEl = document.getElementById(`${prefix}Count`);
            const pctEl = document.getElementById(`${prefix}Pct`);
            const barEl = document.getElementById(`${prefix}Bar`);

            if (countEl) countEl.textContent = (cat.count || 0).toLocaleString();
            if (pctEl) pctEl.textContent = `${(cat.percentage || 0).toFixed(1)}%`;
            if (barEl) barEl.style.width = `${Math.min(100, Math.max(0, cat.percentage || 0))}%`;
        };

        updateCard('Two-Wheelers', 'vbBikes');
        updateCard('Cars', 'vbCars');
        updateCard('Buses', 'vbBuses');
        updateCard('Trucks', 'vbTrucks');
    }

    /**
     * Renders the Chart.js doughnut chart for vehicle category distribution
     */
    function renderDistributionDoughnut(data) {
        const canvas = document.getElementById('vbDistributionChart');
        if (!canvas) return;

        const ctx = canvas.getContext('2d');
        const categories = data.categories || [];

        const labels = categories.map(c => c.label || c.type);
        const counts = categories.map(c => c.count || 0);
        const colors = categories.map(c => c.color || '#3b82f6');
        const total = data.total_fleet_volume || 0;

        if (VB_STATE.doughnutChart) {
            VB_STATE.doughnutChart.destroy();
        }

        const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
        const labelColor = isDark ? '#cbd5e1' : '#475569';

        VB_STATE.doughnutChart = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: labels,
                datasets: [{
                    data: counts,
                    backgroundColor: colors,
                    borderWidth: 2,
                    borderColor: isDark ? '#172033' : '#ffffff',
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
                                const pct = total > 0 ? ((val / total) * 100).toFixed(1) : '0.0';
                                return ` ${context.label}: ${val.toLocaleString()} (${pct}%)`;
                            }
                        }
                    }
                },
                cutout: '62%'
            }
        });
    }

    /**
     * Renders the Chart.js grouped bar chart comparing vehicle categories across junctions
     */
    function renderJunctionComparisonBar(data) {
        const canvas = document.getElementById('vbComparisonBarChart');
        if (!canvas) return;

        const ctx = canvas.getContext('2d');
        const breakdown = data.corridor_breakdown || [];

        const labels = breakdown.map(b => b.corridor);
        const bikesData = breakdown.map(b => b.bikes || 0);
        const carsData = breakdown.map(b => b.cars || 0);
        const busesData = breakdown.map(b => b.buses || 0);
        const trucksData = breakdown.map(b => b.trucks || 0);

        if (VB_STATE.barChart) {
            VB_STATE.barChart.destroy();
        }

        const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
        const axisColor = isDark ? '#cbd5e1' : '#64748b';
        const gridColor = isDark ? 'rgba(255, 255, 255, 0.08)' : '#f1f5f9';

        VB_STATE.barChart = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: labels,
                datasets: [
                    {
                        label: 'Two-Wheelers',
                        data: bikesData,
                        backgroundColor: '#10b981',
                        borderRadius: 6
                    },
                    {
                        label: 'Cars',
                        data: carsData,
                        backgroundColor: '#3b82f6',
                        borderRadius: 6
                    },
                    {
                        label: 'Buses',
                        data: busesData,
                        backgroundColor: '#f59e0b',
                        borderRadius: 6
                    },
                    {
                        label: 'Trucks',
                        data: trucksData,
                        backgroundColor: '#ef4444',
                        borderRadius: 6
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    x: {
                        grid: { display: false },
                        ticks: {
                            font: { family: 'Plus Jakarta Sans', size: 11, weight: 600 },
                            color: axisColor
                        }
                    },
                    y: {
                        beginAtZero: true,
                        grid: { color: gridColor },
                        ticks: {
                            font: { family: 'Plus Jakarta Sans', size: 10 },
                            color: axisColor,
                            callback: function (val) {
                                return val >= 1000 ? `${(val / 1000).toFixed(0)}k` : val;
                            }
                        }
                    }
                },
                plugins: {
                    legend: {
                        position: 'top',
                        labels: {
                            font: { family: 'Plus Jakarta Sans', size: 11, weight: 600 },
                            color: axisColor,
                            usePointStyle: true,
                            boxWidth: 8
                        }
                    },
                    tooltip: {
                        backgroundColor: isDark ? '#0b1120' : 'rgba(15, 23, 42, 0.9)',
                        titleFont: { family: 'Plus Jakarta Sans', size: 12, weight: 700 },
                        bodyFont: { family: 'Plus Jakarta Sans', size: 11 },
                        padding: 10,
                        cornerRadius: 8
                    }
                }
            }
        });
    }

    /**
     * Renders detailed historical vehicle type table
     */
    function renderDetailedTable(data) {
        const tbody = document.getElementById('vbTableBody');
        const countBadge = document.getElementById('vbTableCountBadge');
        if (!tbody) return;

        const records = Array.isArray(data.table_records) ? data.table_records : [];
        if (countBadge) {
            countBadge.textContent = `${records.length} Records`;
        }

        if (records.length === 0) {
            tbody.innerHTML = `<tr><td colspan="6" class="text-center text-muted py-4">No vehicle breakdown records match the current filter selection.</td></tr>`;
            return;
        }

        tbody.innerHTML = records.map(r => {
            const badgeClass = r.vehicle_type === 'Cars' ? 'vb-badge-cars' :
                r.vehicle_type === 'Two-Wheelers' ? 'vb-badge-bikes' :
                r.vehicle_type === 'Buses' ? 'vb-badge-buses' : 'vb-badge-trucks';

            return `
                <tr>
                    <td><strong>${escapeHtml(r.junction)}</strong></td>
                    <td>
                        <span class="vb-badge ${badgeClass}">
                            <i class="bi ${r.icon || 'bi-circle-fill'}"></i>
                            ${escapeHtml(r.vehicle_type)}
                        </span>
                    </td>
                    <td class="text-muted d-none d-md-table-cell">${escapeHtml(r.label || '')}</td>
                    <td><strong>${(r.count || 0).toLocaleString()}</strong></td>
                    <td>
                        <div class="d-flex align-items-center gap-2">
                            <span class="fw-bold" style="min-width: 44px;">${(r.percentage || 0).toFixed(1)}%</span>
                            <div class="vb-progress-bar-wrap flex-grow-1" style="height: 5px; width: 60px;">
                                <div class="vb-progress-bar" style="width: ${Math.min(100, Math.max(0, r.percentage || 0))}%; background: ${r.color || '#3b82f6'};"></div>
                            </div>
                        </div>
                    </td>
                    <td class="text-muted">${(r.junction_total || 0).toLocaleString()} total</td>
                </tr>
            `;
        }).join('');
    }

    /**
     * Renders the missing/untracked categories panel
     */
    function renderUntrackedCategories(data) {
        const container = document.getElementById('vbUntrackedContainer');
        if (!container) return;

        const untracked = data.untracked_categories || [];
        if (untracked.length === 0) {
            container.innerHTML = '';
            return;
        }

        container.innerHTML = `
            <div class="vb-notice-card">
                <div class="vb-notice-header">
                    <i class="bi bi-shield-exclamation fs-5"></i>
                    <span>Category Coverage &amp; Missing Fields Disclosure</span>
                </div>
                <p class="vb-notice-description">
                    In accordance with strict data integrity requirements, categories not captured by the physical induction loop sensor array are clearly reported rather than estimated or synthetically generated:
                </p>
                <div class="row g-2">
                    ${untracked.map(u => `
                        <div class="col-12 col-md-6">
                            <div class="vb-untracked-card p-3 rounded-3 border">
                                <div class="d-flex align-items-center justify-content-between mb-2">
                                    <span class="vb-missing-pill">
                                        <i class="bi bi-dash-circle-fill"></i>
                                        ${escapeHtml(u.category)}
                                    </span>
                                    <span class="badge vb-status-badge">${escapeHtml(u.status)}</span>
                                </div>
                                <div class="vb-untracked-reason">
                                    ${escapeHtml(u.reason)}
                                </div>
                            </div>
                        </div>
                    `).join('')}
                </div>
            </div>
        `;
    }

    /**
     * Renders data source and telemetry notice
     */
    function renderDataSourceMetadata(data) {
        const sourceLabel = document.getElementById('vbSourceLabel');
        const noticeLabel = document.getElementById('vbNoticeLabel');

        if (sourceLabel && data.data_source) {
            sourceLabel.textContent = `Data Source: ${data.data_source}`;
        }
        if (noticeLabel && data.data_notice) {
            noticeLabel.textContent = data.data_notice;
        }
    }

    /**
     * Sanitizes strings to prevent XSS
     */
    function escapeHtml(str) {
        if (!str) return '';
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
    }

    // Listen for global theme changes to update Chart.js instances cleanly
    window.addEventListener('themeChanged', function (e) {
        const theme = e.detail && e.detail.theme ? e.detail.theme : (document.documentElement.getAttribute('data-theme') || 'light');
        const isDark = theme === 'dark';
        const axisColor = isDark ? '#cbd5e1' : '#64748b';
        const gridColor = isDark ? 'rgba(255, 255, 255, 0.08)' : '#f1f5f9';

        if (VB_STATE.doughnutChart) {
            try {
                const dc = VB_STATE.doughnutChart;
                if (dc.options && dc.options.plugins && dc.options.plugins.legend && dc.options.plugins.legend.labels) {
                    dc.options.plugins.legend.labels.color = axisColor;
                }
                if (dc.options && dc.options.plugins && dc.options.plugins.tooltip) {
                    dc.options.plugins.tooltip.backgroundColor = isDark ? '#0b1120' : 'rgba(15, 23, 42, 0.9)';
                }
                if (dc.data && dc.data.datasets && dc.data.datasets[0]) {
                    dc.data.datasets[0].borderColor = isDark ? '#172033' : '#ffffff';
                }
                dc.update();
            } catch (err) {
                console.warn('[VehicleBreakdown] Error updating doughnut chart theme:', err);
            }
        }

        if (VB_STATE.barChart) {
            try {
                const bc = VB_STATE.barChart;
                if (bc.options && bc.options.plugins && bc.options.plugins.legend && bc.options.plugins.legend.labels) {
                    bc.options.plugins.legend.labels.color = axisColor;
                }
                if (bc.options && bc.options.plugins && bc.options.plugins.tooltip) {
                    bc.options.plugins.tooltip.backgroundColor = isDark ? '#0b1120' : 'rgba(15, 23, 42, 0.9)';
                }
                if (bc.options && bc.options.scales) {
                    if (bc.options.scales.x && bc.options.scales.x.ticks) {
                        bc.options.scales.x.ticks.color = axisColor;
                    }
                    if (bc.options.scales.y) {
                        if (bc.options.scales.y.grid) bc.options.scales.y.grid.color = gridColor;
                        if (bc.options.scales.y.ticks) bc.options.scales.y.ticks.color = axisColor;
                    }
                }
                bc.update();
            } catch (err) {
                console.warn('[VehicleBreakdown] Error updating bar chart theme:', err);
            }
        }
    });

})();
