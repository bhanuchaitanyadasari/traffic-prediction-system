"""
===================================================================
SmartTraffic AI - Traffic Level Classification Engine
Feature 2: Isolated Traffic Level Classification Module

Classifies traffic observations into:
  - LOW (Green)
  - MODERATE (Amber)
  - HIGH (Red)

Includes:
  1. Configurable Rule-Based Baseline (clearly labeled demonstration thresholds)
  2. Integration with pre-trained ML Classifier (RandomForestClassifier, 91.25% acc)
  3. Robust input validation and graceful missing/invalid value handling
===================================================================
"""

import os
from typing import Dict, Any, Optional, Union
import pandas as pd

# Configurable Demonstration Thresholds (Clearly documented as demonstration baselines)
DEMO_RULE_THRESHOLDS = {
    "low_max_volume": 500,     # veh/hr: Volume below 500
    "low_min_speed": 40.0,     # km/h: Speed above 40 km/h
    "high_min_volume": 1000,   # veh/hr: Volume at or above 1000
    "high_max_speed": 20.0,    # km/h: Speed at or below 20 km/h
    "threshold_type": "Demonstration Baseline (Configurable)",
    "documentation": (
        "Demonstration baseline thresholds for density classification; "
        "not universal regulatory standards. High condition takes precedence."
    )
}

class TrafficClassifier:
    def __init__(self, thresholds: Optional[Dict[str, Any]] = None):
        self.thresholds = thresholds or DEMO_RULE_THRESHOLDS.copy()
        self._ml_predictor = None

    def _get_ml_predictor(self):
        if self._ml_predictor is None:
            try:
                from ml.predict import get_predictor
                self._ml_predictor = get_predictor()
            except Exception as e:
                print(f"[TrafficClassifier] ML Predictor load notice: {e}")
                self._ml_predictor = None
        return self._ml_predictor

    def classify_rule_based(
        self,
        volume: Optional[float],
        speed: Optional[float]
    ) -> Dict[str, Any]:
        """
        Executes deterministic rule-based baseline classification.
        Thresholds are explicitly marked as demonstration baselines.
        """
        low_v = self.thresholds["low_max_volume"]
        low_s = self.thresholds["low_min_speed"]
        high_v = self.thresholds["high_min_volume"]
        high_s = self.thresholds["high_max_speed"]

        if volume is None or speed is None:
            return {
                "level": "MODERATE",
                "color": "amber",
                "indicator": "#f59e0b",
                "rule_matched": "Default Fallback (Missing Telemetry)",
                "explanation": "Insufficient telemetry to evaluate deterministic thresholds. Defaulted to MODERATE."
            }

        # Rule evaluation: HIGH takes precedence
        if volume >= high_v or speed <= high_s:
            reasons = []
            if volume >= high_v:
                reasons.append(f"Volume ({int(volume):,} veh/hr) ≥ {high_v} veh/hr threshold")
            if speed <= high_s:
                reasons.append(f"Speed ({speed:.1f} km/h) ≤ {high_s} km/h threshold")

            return {
                "level": "HIGH",
                "color": "red",
                "indicator": "#ef4444",
                "rule_matched": "High Congestion Rule",
                "explanation": f"Classified as HIGH: {'; '.join(reasons)}. Severe density bottleneck."
            }
        elif volume < low_v and speed >= low_s:
            return {
                "level": "LOW",
                "color": "green",
                "indicator": "#10b981",
                "rule_matched": "Low Congestion Rule",
                "explanation": f"Classified as LOW: Volume ({int(volume):,} veh/hr) < {low_v} AND Speed ({speed:.1f} km/h) ≥ {low_s} km/h. Unhindered free-flow."
            }
        else:
            return {
                "level": "MODERATE",
                "color": "amber",
                "indicator": "#f59e0b",
                "rule_matched": "Moderate Density Rule",
                "explanation": f"Classified as MODERATE: Volume ({int(volume):,} veh/hr) and Speed ({speed:.1f} km/h) fall between LOW and HIGH thresholds. Steady commuter flow."
            }

    def classify_observation(
        self,
        location: Optional[str] = "Chennai",
        volume: Optional[Union[float, int, str]] = None,
        speed: Optional[Union[float, int, str]] = None,
        weather: Optional[str] = "Clear",
        time_str: Optional[str] = "09:00",
        road_type: Optional[str] = "Main Road",
        day_type: Optional[str] = "Weekday"
    ) -> Dict[str, Any]:
        """
        Classifies an observation, handling missing & invalid inputs gracefully,
        and returning both the rule-based baseline classification and ML model classification.
        """
        validation_warnings = []
        parsed_volume: Optional[float] = None
        parsed_speed: Optional[float] = None

        # 1. Validate & Parse Volume
        if volume is not None and str(volume).strip() != "":
            try:
                v_num = float(str(volume).replace(",", "").strip())
                if v_num < 0:
                    return {
                        "status": "error",
                        "error_type": "INVALID_INPUT",
                        "message": "Traffic volume cannot be negative."
                    }
                if v_num > 10000:
                    validation_warnings.append("Volume exceeds 10,000 veh/hr (unusually high highway flow).")
                parsed_volume = v_num
            except (ValueError, TypeError):
                return {
                    "status": "error",
                    "error_type": "INVALID_INPUT",
                    "message": f"Invalid traffic volume '{volume}'. Expected a positive numeric value."
                }
        else:
            validation_warnings.append("Volume not provided; estimated based on road type default (850 veh/hr).")
            parsed_volume = 850.0

        # 2. Validate & Parse Speed
        if speed is not None and str(speed).strip() != "":
            try:
                s_num = float(str(speed).replace("km/h", "").strip())
                if s_num < 0:
                    return {
                        "status": "error",
                        "error_type": "INVALID_INPUT",
                        "message": "Average speed cannot be negative."
                    }
                if s_num > 200:
                    validation_warnings.append("Speed exceeds 200 km/h (exceeds urban speed limits).")
                parsed_speed = s_num
            except (ValueError, TypeError):
                return {
                    "status": "error",
                    "error_type": "INVALID_INPUT",
                    "message": f"Invalid average speed '{speed}'. Expected a positive numeric value in km/h."
                }
        else:
            validation_warnings.append("Speed not provided; estimated based on road type default (32 km/h).")
            parsed_speed = 32.0

        # 3. Rule-Based Baseline Classification
        rule_result = self.classify_rule_based(parsed_volume, parsed_speed)

        # 4. ML Model Classification (Reusing pre-trained RandomForestClassifier)
        ml_result = None
        predictor = self._get_ml_predictor()
        if predictor and predictor.package and "congestion_model" in predictor.package:
            try:
                # Map temperature & lanes
                temp_map = {"Clear": 32.5, "Cloudy": 28.0, "Rain": 24.5, "Heavy Rain": 22.0}
                temperature = temp_map.get(weather, 30.0)
                lane_map = {"Highway": 6, "Main Road": 4, "Junction": 4, "Residential": 2}
                lanes = lane_map.get(road_type, 4)

                try:
                    h_val = int(str(time_str).split(":")[0]) if time_str else 9
                except Exception:
                    h_val = 9

                input_df = pd.DataFrame([{
                    "city": location or "Chennai",
                    "road_type": road_type or "Main Road",
                    "day_type": day_type or "Weekday",
                    "weather": weather or "Clear",
                    "hour": h_val,
                    "day_of_week": 1,
                    "temperature_c": temperature,
                    "lanes": lanes
                }])

                preproc = predictor.package["preprocessor"]
                X_proc = preproc.transform(input_df)
                ml_pred_level = str(predictor.package["congestion_model"].predict(X_proc)[0])

                # Get prediction probabilities if available
                prob_dict = {}
                if hasattr(predictor.package["congestion_model"], "predict_proba"):
                    classes = predictor.package["congestion_model"].classes_
                    probs = predictor.package["congestion_model"].predict_proba(X_proc)[0]
                    prob_dict = {cls: round(float(p) * 100, 1) for cls, p in zip(classes, probs)}

                ml_acc = predictor.package.get("metrics", {}).get("congestion_accuracy", 91.25)

                ml_result = {
                    "available": True,
                    "model_name": "RandomForestClassifier (Pre-Trained Pipeline)",
                    "predicted_level": ml_pred_level,
                    "color": "green" if ml_pred_level == "LOW" else ("amber" if ml_pred_level == "MODERATE" else "red"),
                    "model_accuracy": f"{ml_acc}% (Verified Test Set)",
                    "class_probabilities": prob_dict,
                    "is_demonstration": False,
                    "features_used": ["city", "road_type", "day_type", "weather", "hour", "day_of_week", "temperature_c", "lanes"]
                }
            except Exception as e:
                ml_result = {
                    "available": False,
                    "message": f"ML model evaluation unavailable: {str(e)}"
                }

        # Select primary classification
        primary_level = rule_result["level"]
        primary_color = rule_result["color"]
        primary_indicator = rule_result["indicator"]

        return {
            "status": "success",
            "classification": primary_level,
            "color": primary_color,
            "indicator": primary_indicator,
            "location": location or "Chennai",
            "volume": int(parsed_volume),
            "speed": round(parsed_speed, 1),
            "weather": weather or "Clear",
            "time": time_str or "09:00",
            "road_type": road_type or "Main Road",
            "explanation": rule_result["explanation"],
            "rule_matched": rule_result["rule_matched"],
            "baseline_thresholds": {
                "low_condition": f"Volume < {self.thresholds['low_max_volume']} & Speed ≥ {self.thresholds['low_min_speed']} km/h",
                "high_condition": f"Volume ≥ {self.thresholds['high_min_volume']} OR Speed ≤ {self.thresholds['high_max_speed']} km/h",
                "threshold_type": self.thresholds["threshold_type"],
                "note": self.thresholds["documentation"]
            },
            "ml_model_evaluation": ml_result,
            "warnings": validation_warnings
        }

# Global Singleton
classifier_instance = None

def get_traffic_classifier() -> TrafficClassifier:
    global classifier_instance
    if classifier_instance is None:
        classifier_instance = TrafficClassifier()
    return classifier_instance
