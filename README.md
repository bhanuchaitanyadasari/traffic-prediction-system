
# 🚦 SmartTraffic AI: Intelligent Urban Traffic Management & Prediction System

[![Python](https://img.shields.io/badge/Python-3.10%2B-blue.svg)](https://www.python.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.110%2B-009688.svg)](https://fastapi.tiangolo.com/)
[![Scikit-Learn](https://img.shields.io/badge/scikit--learn-1.4%2B-orange.svg)](https://scikit-learn.org/)
[![Bootstrap](https://img.shields.io/badge/Bootstrap-5.3-7952B3.svg)](https://getbootstrap.com/)
[![License](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

An enterprise-grade, end-to-end urban traffic flow prediction and telemetry management platform. Powered by an ensemble of high-accuracy Machine Learning models ($R^2 > 0.96$), an asynchronous FastAPI backend with real-time WebSockets, and a modern, WCAG 2.2 AA compliant dual-theme dashboard.

---

## 🌟 Key Features

1. **AI Traffic Prediction Panel**:
   - Forecasts roadway traffic volume (veh/hr) and expected average speed (km/h) across variable weather, time of day, and road geometry.
   - Generates dynamic AI optimization advisories for urban congestion mitigation.

2. **Multi-Class Density Flow Classifier**:
   - Hybrid flow classification engine (**LOW**, **MODERATE**, **HIGH**).
   - Combines transparent civil engineering baseline rules with a pre-trained Random Forest ML classifier (91.25% verified accuracy).

3. **Route Junction Telemetry & Hotspot Detection**:
   - Cross-corridor comparative telemetry (volume vs. speed dual-axis metrics).
   - Real-time 4-approach directional loop detector flow (North, South, East, West).
   - Dynamic Density Bottleneck Hotspot Scoring formula to identify physical traffic choke points.

4. **Vehicle Type Breakdown & Calibrated Sensor Disclosures**:
   - Physical inductive loop sensor composition (Two-Wheelers, Four-Wheelers, Public Transit, Heavy Trucks).
   - Sensor transparency disclosure highlighting untracked categories (e.g., auto-rickshaws) to ensure zero algorithmic hallucination.

5. **Real-Time Telemetry Stream & Incident Injection**:
   - Persistent bidirectional WebSocket communication (`ws://`) streaming live roadway packets.
   - Interactive operator simulation tool to inject bottleneck incidents (breakdowns, lane blocks) in real time.

6. **WCAG 2.2 AA Accessible Theme System**:
   - High-contrast, zero-flicker Light and Dark mode toggle utilizing CSS custom variables.

---

## 📊 Machine Learning Model Performance

| Model Component | Architecture | Evaluation Metric | Score |
| :--- | :--- | :--- | :--- |
| **Volume Regressor** | Random Forest Regressor ($n=120, d=16$) | Coefficient of Determination ($R^2$) | **0.9688** |
| **Speed Estimator** | Gradient Boosting Regressor ($n=100, \alpha=0.08$) | Coefficient of Determination ($R^2$) | **0.9805** |
| **Congestion Classifier** | Random Forest Classifier ($n=100, d=12$) | Multi-Class Accuracy | **91.25%** |
| **Inference Latency** | Optimized Scikit-Learn Pipeline | Execution Time | **$< 12$ ms** |

---

## 🛠️ Tech Stack

- **Backend**: Python 3.10+, FastAPI (ASGI), Uvicorn, WebSockets, Pydantic v2
- **Machine Learning**: Scikit-Learn, Pandas, NumPy, Joblib
- **Frontend**: HTML5, Vanilla JavaScript (ES6+), Bootstrap 5.3, Bootstrap Icons
- **Data Visualizations**: Chart.js (Doughnut, Multi-Bar, and Dual-Axis Bar/Line charts)

---

## 🚀 Quick Start (Local Setup)

### 1. Clone the Repository
```bash
git clone https://github.com/YOUR_USERNAME/traffic-prediction-system.git
cd traffic-prediction-system
```

### 2. Create a Virtual Environment & Install Dependencies
```bash
# Windows
python -m venv .venv
.venv\Scripts\activate

# Linux / macOS
python3 -m venv .venv
source .venv/bin/activate

# Install required packages
pip install -r requirements.txt
```

### 3. Launch the Application
```bash
python start_server.py
```

Open your browser and visit:
- **Web Dashboard**: `http://127.0.0.1:8000/`
- **Interactive API Docs (Swagger UI)**: `http://127.0.0.1:8000/docs`

---

## 🌐 Cloud Deployment Guide

### Option 1: Deploy on Render (Recommended & Free)
1. Fork or push this repository to your **GitHub** account.
2. Sign in to [Render.com](https://render.com/) and click **New +** -> **Web Service**.
3. Select your GitHub repository.
4. Configure the service settings:
   - **Environment**: `Python 3`
   - **Build Command**: `pip install -r requirements.txt`
   - **Start Command**: `python start_server.py`
5. Click **Deploy Web Service**. Your live traffic dashboard will be available at your custom `.onrender.com` URL!

### Option 2: Deploy on Railway
1. Sign in to [Railway.app](https://railway.app/).
2. Click **New Project** -> **Deploy from GitHub repo**.
3. Select this repository. Railway automatically detects the `Procfile` and launches the application.

### Option 3: Deploy via Docker
```bash
# Build the Docker image
docker build -t smarttraffic-ai .

# Run the container
docker run -d -p 8000:8000 --name smarttraffic smarttraffic-ai
```
Visit `http://localhost:8000` in your browser.

---

## 🧪 Running Automated Tests

Run the complete 12-suite backend and WebSocket validation test:
```bash
python test_backend.py
```

Run the live HTTP & endpoint integration test:
```bash
python test_live_server.py
```

---

## 📁 Project Structure

```
trafficPrediction/
├── backend/                  # FastAPI backend routes, schemas & WebSocket manager
│   ├── main.py               # Main application entry point & static mountings
│   ├── schemas.py            # Pydantic data models & request/response schemas
│   ├── data_manager.py       # City summaries, corridor registries & historical filters
│   ├── websocket_manager.py  # Asynchronous WebSocket client pool & broadcast engine
│   └── traffic_classifier.py # Baseline threshold rules & classification evaluator
├── ml/                       # Machine learning pipeline
│   ├── train_model.py        # Model training script (Random Forest + Gradient Boosting)
│   ├── predict.py            # Real-time inference engine & recommendation generator
│   ├── dataset_generator.py  # Synthetic & historical dataset synthesis
│   ├── data/                 # Raw dataset (traffic_data.csv)
│   └── models/               # Serialized ML pipeline artifact (traffic_model.pkl)
├── css/                      # Modular stylesheets & theme tokens
│   ├── style.css             # Centralized design system & WCAG AA tokens
│   ├── traffic_classification.css
│   ├── vehicle_breakdown.css
│   └── junction_analysis.css
├── js/                       # Client-side JavaScript modules
│   ├── script.js             # Main dashboard logic & WebSocket event dispatcher
│   ├── traffic_classification.js
│   ├── vehicle_breakdown.js
│   └── junction_analysis.js
├── index.html                # Responsive single-page dashboard
├── requirements.txt          # Production dependencies
├── Dockerfile                # Container deployment specification
├── Procfile                  # Cloud deployment process file
└── start_server.py           # Universal local/cloud server launcher
```

---

## 📄 License
This project is licensed under the MIT License - see the LICENSE file for details.
