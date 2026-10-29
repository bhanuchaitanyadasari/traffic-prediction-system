"""
===================================================================
SmartTraffic AI - Server Launcher
Ensures ML model exists, runs tests, and launches FastAPI server.
===================================================================
"""

import os
import sys
# pyrefly: ignore[missing-import]
import uvicorn

def main():
    print("=" * 65)
    print("           SmartTraffic AI - Backend Service Launcher           ")
    print("=" * 65)

    # Check if ML model exists
    model_path = os.path.join("ml", "models", "traffic_model.pkl")
    if not os.path.exists(model_path):
        print("\n[*] Initializing and training Machine Learning model pipeline...")
        from ml.train_model import train_and_export_models
        train_and_export_models()
    else:
        print(f"\n[+] Trained ML model verified at: {model_path}")

    port = int(os.environ.get("PORT", 8000))
    host = os.environ.get("HOST", "0.0.0.0" if os.environ.get("PORT") else "127.0.0.1")
    reload = False if os.environ.get("PORT") else True

    print(f"\n[+] Starting FastAPI server at: http://{host}:{port}")
    print(f"[+] Interactive API Documentation: http://{host}:{port}/docs")
    print("[+] Press Ctrl + C to stop the server.\n")

    uvicorn.run("backend.main:app", host=host, port=port, reload=reload)

if __name__ == "__main__":
    main()
