import urllib.request
import json
import sys

base = "http://127.0.0.1:8000"

print("--- Testing Live Server on Port 8000 ---")

try:
    # 1. Root / Dashboard HTML
    req = urllib.request.Request(base + "/", headers={"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)"})
    with urllib.request.urlopen(req, timeout=5) as resp:
        html = resp.read().decode("utf-8")
        assert "SmartTraffic AI" in html
        assert "Traffic Level Classification" in html
        assert "Route Junction Analysis" in html
        assert "Vehicle Type Breakdown" in html
        print(f"[+] Frontend index.html served successfully (HTTP {resp.status}, {len(html)} bytes)")

    # 2. CSS Files
    for css in ["style.css", "traffic_classification.css", "vehicle_breakdown.css", "junction_analysis.css"]:
        with urllib.request.urlopen(f"{base}/css/{css}", timeout=5) as resp:
            data = resp.read().decode("utf-8")
            print(f"[+] CSS /css/{css} verified (HTTP {resp.status}, {len(data)} bytes)")

    # 3. JS Files
    for js in ["script.js", "traffic_classification.js", "vehicle_breakdown.js", "junction_analysis.js"]:
        with urllib.request.urlopen(f"{base}/js/{js}", timeout=5) as resp:
            data = resp.read().decode("utf-8")
            print(f"[+] JS /js/{js} verified (HTTP {resp.status}, {len(data)} bytes)")

    # 4. REST API Endpoints
    endpoints = [
        "/api/city/Chennai/summary",
        "/api/corridors?city=Chennai",
        "/api/junctions/analysis?city=Chennai",
        "/api/vehicles/breakdown?city=Chennai",
        "/api/classification/summary?city=Chennai",
        "/api/directional-flow?city=Chennai",
        "/api/historical?city=Chennai",
        "/api/alerts?city=Chennai"
    ]
    for ep in endpoints:
        with urllib.request.urlopen(base + ep, timeout=15) as resp:
            data = json.loads(resp.read().decode("utf-8"))
            ep_name = ep.split("?")[0]
            print(f"[+] REST API {ep_name} verified (HTTP {resp.status})")

    # 5. Prediction API (POST)
    post_payload = json.dumps({
        "location": "Chennai",
        "date": "2026-08-25",
        "time": "09:00",
        "weather": "Rain",
        "day_type": "Weekday",
        "road_type": "Highway"
    }).encode("utf-8")
    post_req = urllib.request.Request(
        base + "/api/predict",
        data=post_payload,
        headers={"Content-Type": "application/json"}
    )
    with urllib.request.urlopen(post_req, timeout=15) as resp:
        pred = json.loads(resp.read().decode("utf-8"))
        print(f"[+] ML Prediction API verified (HTTP {resp.status}):")
        print(f"    - Location: {pred.get('location')}")
        print(f"    - Predicted Volume: {pred.get('predicted_volume')} veh/hr")
        print(f"    - Expected Speed: {pred.get('expected_speed')}")
        print(f"    - Congestion Level: {pred.get('congestion_level')}")
        print(f"    - Confidence: {pred.get('confidence_score')}")

    print("\n>>> ALL FRONTEND AND BACKEND SERVICES ARE ACTIVE AND RUNNING PROPERLY! <<<")

except Exception as e:
    print(f"[-] Verification Error: {e}", file=sys.stderr)
    sys.exit(1)
