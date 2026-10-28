"""
===================================================================
SmartTraffic AI - Backend Test Suite
Tests all FastAPI REST endpoints and WebSocket stream using TestClient.
===================================================================
"""

import sys
from fastapi.testclient import TestClient
from backend.main import app

def run_tests():
    client = TestClient(app)

    print("\n--- 1. Testing API Root ---")
    res = client.get("/")
    assert res.status_code == 200, f"Expected 200, got {res.status_code}"
    print("Root Response:", res.json())

    print("\n--- 2. Testing Health Check ---")
    res = client.get("/api/health")
    assert res.status_code == 200
    assert res.json()["model_ready"] is True
    print("Health Check:", res.json())

    print("\n--- 3. Testing ML Prediction Endpoint ---")
    payload = {
        "location": "Chennai",
        "date": "2026-08-25",
        "time": "09:00",
        "weather": "Rain",
        "day_type": "Weekday",
        "road_type": "Highway"
    }
    res = client.post("/api/predict", json=payload)
    assert res.status_code == 200, f"Expected 200, got {res.text}"
    data = res.json()
    print("Prediction Output:", data)
    assert "predicted_volume" in data
    assert "expected_speed" in data
    assert "congestion_level" in data
    assert "smart_advisory" in data

    print("\n--- 4. Testing Incident Injection Endpoint ---")
    incident_payload = {
        "city": "Chennai",
        "corridor": "Anna Salai",
        "incident_type": "Vehicle Breakdown",
        "severity": "HIGH"
    }
    res = client.post("/api/inject-incident", json=incident_payload)
    assert res.status_code == 200
    print("Incident Injected:", res.json())

    print("\n--- 5. Testing WebSocket Stream Handshake ---")
    with client.websocket_connect("/ws/traffic-stream") as websocket:
        data = websocket.receive_json()
        print("WebSocket Initial Handshake Packet:", data)
        assert data["type"] == "HANDSHAKE_ACK"
        assert data["version"] == "2.5.0"

    print("\n--- 6. Testing Corridors Endpoint ---")
    res = client.get("/api/corridors?city=Chennai")
    assert res.status_code == 200
    corridors = res.json()["corridors"]
    print(f"Retrieved {len(corridors)} corridors for Chennai.")

    print("\n--- 7. Testing Hyderabad City Summary & Map Spots ---")
    res = client.get("/api/city/Hyderabad/summary")
    assert res.status_code == 200, f"Expected 200, got {res.status_code}"
    hyd_summary = res.json()
    assert hyd_summary["city"] == "Hyderabad"
    assert "map_spots" in hyd_summary and len(hyd_summary["map_spots"]) >= 3
    assert "corridors" in hyd_summary and len(hyd_summary["corridors"]) >= 3
    assert "alternative_routes" in hyd_summary and len(hyd_summary["alternative_routes"]) >= 1
    assert "alerts" in hyd_summary and len(hyd_summary["alerts"]) >= 1
    print(f"Hyderabad summary verified: {len(hyd_summary['map_spots'])} map spots, {len(hyd_summary['alerts'])} alerts, {len(hyd_summary['alternative_routes'])} alt routes.")

    res_spots = client.get("/api/map-spots?city=Hyderabad")
    assert res_spots.status_code == 200
    hyd_spots = res_spots.json()["map_spots"]
    assert any("HITEC" in s["name"].upper() for s in hyd_spots)
    print("Hyderabad map spots verified successfully:", [s["name"] for s in hyd_spots])

    print("\n--- 8. Testing WebSocket City Switch Action ---")
    with client.websocket_connect("/ws/traffic-stream") as websocket:
        data = websocket.receive_json()
        assert data["type"] == "HANDSHAKE_ACK"
        # Send set_city action to switch to Hyderabad
        websocket.send_json({"action": "set_city", "city": "Hyderabad"})
        reply = websocket.receive_json()
        print("WebSocket Response after set_city:", reply["type"], reply.get("city"))
        assert reply["type"] == "CITY_CHANGED"
        assert reply["city"] == "Hyderabad"
        assert "map_spots" in reply and len(reply["map_spots"]) >= 3
        assert "alerts" in reply
        assert any("HITEC" in s["name"].upper() for s in reply["map_spots"])
        print("City switch over WebSocket successfully broadcasted Hyderabad map spots!")

    print("\n--- 9. Testing Route Junction Analysis Endpoint ---")
    res_junc = client.get("/api/junctions/analysis?city=Chennai")
    assert res_junc.status_code == 200
    junc_data = res_junc.json()
    assert junc_data["status"] == "success"
    assert "summary" in junc_data and "total_volume_hourly" in junc_data["summary"]
    assert "comparison" in junc_data and len(junc_data["comparison"]) > 0
    assert "hotspots" in junc_data and len(junc_data["hotspots"]) > 0
    print(f"Junction Analysis verified: {len(junc_data['comparison'])} corridors compared, {len(junc_data['hotspots'])} hotspots identified.")

    print("\n--- 10. Testing Vehicle Type Breakdown Endpoint ---")
    res_veh = client.get("/api/vehicles/breakdown?city=Chennai")
    assert res_veh.status_code == 200
    veh_data = res_veh.json()
    assert veh_data["status"] == "success"
    assert veh_data["total_fleet_volume"] > 0
    assert len(veh_data["categories"]) == 4
    # Verify percentage sum is ~100%
    total_pct = sum(c["percentage"] for c in veh_data["categories"])
    assert 99.0 <= total_pct <= 101.0, f"Expected ~100%, got {total_pct}"
    print(f"Vehicle Type Breakdown verified: Total Fleet = {veh_data['total_fleet_volume']:,}, Pct sum = {total_pct:.1f}%")

    print("\n--- 11. Testing Traffic Level Classification Summary Endpoint ---")
    res_cls = client.get("/api/classification/summary?city=Chennai")
    assert res_cls.status_code == 200
    cls_data = res_cls.json()
    assert cls_data["status"] == "success"
    assert "distribution" in cls_data
    assert "LOW" in cls_data["distribution"] and "HIGH" in cls_data["distribution"]
    assert "model_evaluation" in cls_data
    print(f"Classification Summary verified: Accuracy = {cls_data['model_evaluation']['accuracy']}, LOW/MOD/HIGH distribution calculated.")

    print("\n--- 12. Testing Directional Flow Endpoint ---")
    res_dir = client.get("/api/directional-flow")
    assert res_dir.status_code == 200
    dir_data = res_dir.json()
    assert dir_data["status"] == "success"
    print(f"Directional Flow verified: Available = {dir_data['available']}, Directions = {len(dir_data.get('directions', []))}")

    print("\n=======================================================")
    print("      ALL REST & WEBSOCKET TESTS PASSED SUCCESSFULLY!  ")
    print("=======================================================\n")

if __name__ == "__main__":
    run_tests()
