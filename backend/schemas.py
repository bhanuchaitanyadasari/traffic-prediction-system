"""
===================================================================
SmartTraffic AI - Pydantic Schemas
===================================================================
"""

from typing import List, Optional, Dict, Any
# pyrefly: ignore[missing-import]
from pydantic import BaseModel, Field

class PredictionRequest(BaseModel):
    location: str = Field(..., example="Chennai")
    date: str = Field(..., example="2026-08-25")
    time: str = Field(..., example="09:00")
    weather: str = Field(..., example="Rain")
    day_type: str = Field(..., example="Weekday")
    road_type: str = Field(..., example="Highway")

class ModelMetadata(BaseModel):
    architecture: str
    volume_r2: float
    speed_r2: float
    accuracy: str

class PredictionResponse(BaseModel):
    status: str = "success"
    location: str
    predicted_volume: str
    volume_raw: int
    expected_speed: str
    speed_raw: float
    congestion_level: str
    status_class: str
    confidence_score: str
    confidence_raw: float
    smart_advisory: str
    model_metadata: ModelMetadata

class CorridorItem(BaseModel):
    name: str
    status: str
    speed: str
    vehicles: str
    color: str

class CitySummaryStats(BaseModel):
    volume: str
    speed: str
    congestion: str
    accuracy: str
    speedTrend: str

class RouteRecommendation(BaseModel):
    current: str
    currentStatus: str
    currentDuration: str
    currentDist: str
    recommended: str
    recStatus: str
    recDuration: str
    recDist: str
    savedTime: str
    savedPercent: str
    fuelSaved: str

class ForecastResponse(BaseModel):
    city: str
    timeframe: str
    labels: List[str]
    historical: List[int]
    predicted: List[int]

class HistoricalRecord(BaseModel):
    id: int
    date: str
    time: str
    location: str
    road: str
    vehicles: int
    speed: float
    weather: str
    congestion: str
    accuracy: str

class HistoricalDataResponse(BaseModel):
    total_records: int
    page: int
    records_per_page: int
    records: List[HistoricalRecord]

class CongestionAlert(BaseModel):
    id: int
    severity: str
    title: str
    timestamp: str
    description: str
    corridor: str
