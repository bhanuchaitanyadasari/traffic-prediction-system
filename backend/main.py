"""
===================================================================
SmartTraffic AI - FastAPI Backend REST API & WebSocket Server
Integrates Machine Learning Model Inference with Real-Time WebSockets
===================================================================
"""

import os
import asyncio
from typing import Optional, Dict, Any
from contextlib import asynccontextmanager
from fastapi import FastAPI, Query, HTTPException, WebSocket, WebSocketDisconnect, Request
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from backend.schemas import (
    PredictionRequest,
    PredictionResponse,
    HistoricalDataResponse
)
from backend.data_manager import get_data_manager
from backend.websocket_manager import get_stream_manager
from ml.predict import get_predictor
from backend.traffic_classifier import get_traffic_classifier

data_mgr = get_data_manager()
predictor = get_predictor()
stream_mgr = get_stream_manager()

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: Start real-time telemetry broadcast loop
    broadcaster_task = asyncio.create_task(stream_mgr.start_background_broadcasting())
    print("[+] Background WebSocket Telemetry Broadcaster initialized.")
    yield
    # Shutdown
    broadcaster_task.cancel()

app = FastAPI(
    title="SmartTraffic AI - Traffic Prediction & Telemetry API",
    description="Machine Learning Powered Urban Traffic Flow Forecaster & Real-Time WebSocket Telemetry Stream",
    version="2.5.0",
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan
)

# Enable CORS for frontend communication
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.middleware("http")
async def add_no_cache_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers["Cache-Control"] = "no-cache, no-store, must-revalidate, max-age=0"
    response.headers["Pragma"] = "no-cache"
    response.headers["Expires"] = "0"
    return response

# Mount static frontend directories
if os.path.exists("css"):
    app.mount("/css", StaticFiles(directory="css"), name="css")
if os.path.exists("js"):
    app.mount("/js", StaticFiles(directory="js"), name="js")
if os.path.exists("traffic-prediction-system"):
    app.mount("/traffic-prediction-system", StaticFiles(directory="traffic-prediction-system", html=True), name="traffic-prediction-system")

class IncidentInjectionRequest(BaseModel):
    city: str = Field("Chennai", example="Chennai")
    corridor: str = Field("Anna Salai", example="Anna Salai")
    incident_type: str = Field("Vehicle Breakdown", example="Vehicle Breakdown")
    severity: str = Field("HIGH", example="HIGH")

class ClassificationRequest(BaseModel):
    location: Optional[str] = Field("Chennai", example="Chennai")
    volume: Optional[Any] = Field(None, example=850)
    vehicle_volume: Optional[Any] = Field(None, example=850)
    speed: Optional[Any] = Field(None, example=32.0)
    average_speed: Optional[Any] = Field(None, example=32.0)
    weather: Optional[str] = Field("Clear", example="Clear")
    time: Optional[str] = Field("09:00", example="09:00")
    road_type: Optional[str] = Field("Main Road", example="Main Road")

@app.get("/")
def api_root(request: Request):
    accept = request.headers.get("accept", "")
    user_agent = request.headers.get("user-agent", "").lower()
    is_browser = "mozilla" in user_agent or "chrome" in user_agent or "safari" in user_agent or "edge" in user_agent
    if ("text/html" in accept or is_browser) and os.path.exists("index.html"):
        return FileResponse("index.html")
    return {
        "system": "SmartTraffic AI API",
        "status": "online",
        "version": "2.5.0",
        "websocket_endpoint": "ws://127.0.0.1:8000/ws/traffic-stream",
        "documentation": "/docs",
        "dashboard": "/dashboard",
        "endpoints": [
            "/api/predict",
            "/api/city/{city}/summary",
            "/api/corridors",
            "/api/junctions/analysis",
            "/api/vehicles/breakdown",
            "/api/classification/summary",
            "/api/directional-flow",
            "/api/map-spots",
            "/api/forecast",
            "/api/routes",
            "/api/alerts",
            "/api/historical",
            "/api/inject-incident"
        ]
    }

@app.get("/dashboard", include_in_schema=False)
def serve_dashboard():
    if os.path.exists("index.html"):
        return FileResponse("index.html")
    raise HTTPException(status_code=404, detail="index.html not found")

@app.get("/index.html", include_in_schema=False)
def serve_index_page():
    if os.path.exists("index.html"):
        return FileResponse("index.html")
    raise HTTPException(status_code=404, detail="index.html not found")


@app.get("/api/health")
def health_check():
    return {
        "status": "healthy",
        "model_ready": predictor.package is not None,
        "websocket_clients": len(stream_mgr.active_connections),
        "packets_streamed": stream_mgr.packet_counter
    }

@app.post("/api/predict", response_model=PredictionResponse)
def predict_traffic(payload: PredictionRequest):
    """
    Executes real-time Machine Learning prediction given urban traffic parameters.
    """
    try:
        result = predictor.predict(
            location=payload.location,
            date_str=payload.date,
            time_str=payload.time,
            weather=payload.weather,
            day_type=payload.day_type,
            road_type=payload.road_type
        )
        return PredictionResponse(
            status="success",
            location=payload.location,
            predicted_volume=result["predicted_volume"],
            volume_raw=result["volume_raw"],
            expected_speed=result["expected_speed"],
            speed_raw=result["speed_raw"],
            congestion_level=result["congestion_level"],
            status_class=result["status_class"],
            confidence_score=result["confidence_score"],
            confidence_raw=result["confidence_raw"],
            smart_advisory=result["smart_advisory"],
            model_metadata=result["model_metadata"]
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Prediction inference error: {str(e)}")

@app.get("/api/city/{city}/summary")
def get_city_summary(city: str):
    city_data = data_mgr.get_city_data(city)
    return {
        "status": "success",
        "city": city,
        "stats": city_data["stats"],
        "corridors": city_data["corridors"],
        "map_spots": city_data.get("map_spots", []),
        "alternative_routes": city_data.get("alternative_routes", []),
        "route": city_data["route"],
        "forecast": city_data["forecast"],
        "alerts": data_mgr.get_alerts(city)
    }

@app.get("/api/corridors")
def get_corridors(city: str = Query("Chennai", description="City name")):
    return {
        "status": "success",
        "city": city,
        "corridors": data_mgr.get_corridors(city)
    }

@app.get("/api/map-spots")
def get_map_spots(city: str = Query("Chennai", description="City name")):
    return {
        "status": "success",
        "city": city,
        "map_spots": data_mgr.get_map_spots(city)
    }

@app.get("/api/forecast")
def get_forecast(city: str = Query("Chennai", description="City name"), timeframe: str = Query("today", description="Timeframe: today, 24h, 7d")):
    return data_mgr.get_forecast(city, timeframe)

@app.get("/api/routes")
def get_route_recommendation(city: str = Query("Chennai", description="City name")):
    city_data = data_mgr.get_city_data(city)
    return {
        "status": "success",
        "city": city,
        "route": data_mgr.get_route(city),
        "alternative_routes": city_data.get("alternative_routes", [])
    }

@app.get("/api/alerts")
def get_congestion_alerts(city: Optional[str] = Query(None, description="City name")):
    return {
        "status": "success",
        "city": city or "All",
        "alerts": data_mgr.get_alerts(city)
    }

@app.get("/api/historical", response_model=HistoricalDataResponse)
def get_historical_data(
    search: Optional[str] = Query(None, description="Search query"),
    location: Optional[str] = Query("All", description="Location filter"),
    congestion: Optional[str] = Query("All", description="Congestion level filter"),
    page: int = Query(1, ge=1, description="Page number"),
    limit: int = Query(10, ge=1, le=100, description="Records per page")
):
    return data_mgr.get_historical(
        search=search,
        location=location,
        congestion=congestion,
        page=page,
        limit=limit
    )

@app.get("/api/junctions/analysis")
def get_junction_analysis_endpoint(
    city: Optional[str] = Query("Chennai", description="City name"),
    junction: Optional[str] = Query(None, description="Junction or corridor name"),
    date: Optional[str] = Query(None, description="Date filter (YYYY-MM-DD)"),
    hour: Optional[str] = Query(None, description="Hour filter (0-23 or All)")
):
    """
    Feature 1: Route Junction Analysis endpoint.
    Returns metrics, comparisons, hotspot identification, and hourly trend.
    """
    return data_mgr.get_junction_analysis(city=city, junction=junction, date=date, hour=hour)

@app.get("/api/vehicles/breakdown")
def get_vehicle_breakdown_endpoint(
    city: Optional[str] = Query("Chennai", description="City name"),
    corridor: Optional[str] = Query(None, description="Corridor name"),
    junction: Optional[str] = Query(None, description="Junction name (alias for corridor)"),
    date: Optional[str] = Query(None, description="Filter date (YYYY-MM-DD or All)"),
    hour: Optional[str] = Query(None, description="Filter hour or time period")
):
    """
    Feature 3: Vehicle Type Breakdown endpoint.
    Returns fleet counts, percentages, junction comparisons, table records, and missing category notes.
    """
    target_junc = junction if junction is not None else corridor
    return data_mgr.get_vehicle_breakdown(
        city=city,
        corridor=target_junc,
        date=date,
        hour=hour
    )

@app.get("/api/classification/summary")
def get_classification_summary_endpoint(
    city: Optional[str] = Query("Chennai", description="City name"),
    date: Optional[str] = Query(None, description="Observation date (YYYY-MM-DD)"),
    hour: Optional[str] = Query(None, description="Hour filter (0-23 or All)"),
    level: Optional[str] = Query(None, description="Classification level (LOW, MODERATE, HIGH, All)"),
    page: int = Query(1, ge=1, description="Page number"),
    limit: int = Query(10, ge=1, le=100, description="Records per page")
):
    """
    Feature 2: Traffic Level Classification summary endpoint.
    Returns distribution counts, model evaluation metrics, rule thresholds, and paginated observations.
    """
    return data_mgr.get_classification_stats(
        city=city,
        date=date,
        hour=hour,
        level=level,
        page=page,
        limit=limit
    )

@app.post("/api/classification/classify")
def classify_observation_endpoint(payload: ClassificationRequest):
    """
    Feature 2: Interactive Traffic Level Classification endpoint.
    Classifies an observation into LOW (green), MODERATE (amber), or HIGH (red).
    Evaluates rule-based baseline and pre-trained RandomForestClassifier.
    Gracefully handles missing and invalid inputs.
    """
    classifier = get_traffic_classifier()
    vol = payload.volume if payload.volume is not None else payload.vehicle_volume
    spd = payload.speed if payload.speed is not None else payload.average_speed
    res = classifier.classify_observation(
        location=payload.location,
        volume=vol,
        speed=spd,
        weather=payload.weather,
        time_str=payload.time,
        road_type=payload.road_type
    )
    if res.get("status") == "error":
        raise HTTPException(status_code=400, detail=res.get("message", "Invalid input parameters"))
    return res

@app.get("/api/classification/classify")
def classify_observation_get_endpoint(
    location: Optional[str] = Query("Chennai"),
    volume: Optional[str] = Query(None),
    speed: Optional[str] = Query(None),
    weather: Optional[str] = Query("Clear"),
    time: Optional[str] = Query("09:00"),
    road_type: Optional[str] = Query("Main Road")
):
    """
    GET version of classification inference for URL-based evaluation.
    """
    classifier = get_traffic_classifier()
    res = classifier.classify_observation(
        location=location,
        volume=volume,
        speed=speed,
        weather=weather,
        time_str=time,
        road_type=road_type
    )
    if res.get("status") == "error":
        raise HTTPException(status_code=400, detail=res.get("message", "Invalid input parameters"))
    return res

@app.get("/api/directional-flow")
def get_directional_flow_endpoint(
    location: Optional[str] = Query(None, description="Sensor location name")
):
    """
    Directional flow analysis endpoint.
    Returns North, South, East, West distribution when supported by sensor records.
    """
    return data_mgr.get_directional_flow(location=location)

@app.post("/api/inject-incident")
async def inject_traffic_incident(payload: IncidentInjectionRequest):
    """
    Triggers an automated incident injection and broadcasts to all WebSocket clients.
    """
    event = await stream_mgr.inject_incident(
        city=payload.city,
        corridor=payload.corridor,
        incident_type=payload.incident_type,
        severity=payload.severity
    )
    return {"status": "success", "event": event}

# ===================================================================
# Real-Time WebSocket Telemetry Stream Endpoint
# ===================================================================
@app.websocket("/ws/traffic-stream")
async def websocket_traffic_stream(websocket: WebSocket):
    await stream_mgr.connect(websocket)
    try:
        # Send initial confirmation handshake
        await websocket.send_json({
            "type": "HANDSHAKE_ACK",
            "message": "Connected to SmartTraffic AI Live Telemetry Stream",
            "active_city": stream_mgr.active_city,
            "version": "2.5.0"
        })

        while True:
            # Listen for client actions (city switch, incident injection, speed toggles)
            data_text = await websocket.receive_text()
            try:
                msg = websocket.app.json_loads(data_text) if hasattr(websocket.app, 'json_loads') else None
                if not msg:
                    import json
                    msg = json.loads(data_text)

                action = msg.get("action")
                if action == "set_city":
                    new_city = msg.get("city", "Chennai")
                    stream_mgr.active_city = new_city
                    city_data = data_mgr.get_city_data(new_city)
                    await stream_mgr.broadcast({
                        "type": "CITY_CHANGED",
                        "city": stream_mgr.active_city,
                        "stats": city_data["stats"],
                        "corridors": city_data["corridors"],
                        "map_spots": city_data.get("map_spots", []),
                        "route": city_data.get("route", {}),
                        "alternative_routes": city_data.get("alternative_routes", []),
                        "alerts": data_mgr.get_alerts(stream_mgr.active_city)
                    })
                elif action == "inject_incident":
                    tgt_city = msg.get("city", stream_mgr.active_city)
                    c_data = data_mgr.get_city_data(tgt_city)
                    def_corridor = c_data["corridors"][0]["name"] if c_data.get("corridors") else "Anna Salai"
                    await stream_mgr.inject_incident(
                        city=tgt_city,
                        corridor=msg.get("corridor", def_corridor),
                        incident_type=msg.get("incident_type", "Vehicle Breakdown"),
                        severity=msg.get("severity", "HIGH")
                    )
            except Exception as e:
                print(f"[WS Client Message Error] {e}")

    except WebSocketDisconnect:
        stream_mgr.disconnect(websocket)
    except Exception as e:
        stream_mgr.disconnect(websocket)

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("backend.main:app", host="127.0.0.1", port=8000, reload=True)
