"""
===================================================================
SmartTraffic AI - WebSocket Telemetry & Incident Simulation Engine
Manages active WebSocket connections and broadcasts real-time
vehicle densities, speed oscillations, and injected incident events.
===================================================================
"""

import asyncio
import json
import random
from datetime import datetime
from typing import List, Dict, Any
from fastapi import WebSocket

class TrafficStreamManager:
    def __init__(self):
        self.active_connections: List[WebSocket] = []
        self.simulation_task: asyncio.Task = None
        self.active_city = "Chennai"
        self.simulation_speed = 1.0  # multiplier
        self.packet_counter = 0

        # Incidents Catalog for Automated Injection
        self.incident_templates = [
            {"type": "Vehicle Breakdown", "severity": "HIGH", "speed_impact": -14, "vol_impact": 180, "desc": "Lane 2 blocked. Recovery vehicle dispatched."},
            {"type": "Sudden Rain Storm", "severity": "HIGH", "speed_impact": -18, "vol_impact": 240, "desc": "Reduced visibility and wet road surface. Speed limit reduced."},
            {"type": "Signal Malfunction", "severity": "CRITICAL", "speed_impact": -22, "vol_impact": 310, "desc": "Traffic lights blinking amber. Traffic warden deployed."},
            {"type": "VIP / Emergency Corridor", "severity": "LOW", "speed_impact": 15, "vol_impact": -120, "desc": "Green wave cleared for emergency response transit."},
            {"type": "Minor Roadwork", "severity": "MEDIUM", "speed_impact": -8, "vol_impact": 90, "desc": "Shoulder maintenance in progress. Caution advised."}
        ]

    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.active_connections.append(websocket)
        print(f"[WS] Client connected. Total active connections: {len(self.active_connections)}")

    def disconnect(self, websocket: WebSocket):
        if websocket in self.active_connections:
            self.active_connections.remove(websocket)
            print(f"[WS] Client disconnected. Active connections remaining: {len(self.active_connections)}")

    async def broadcast(self, message: Dict[str, Any]):
        if not self.active_connections:
            return

        payload = json.dumps(message)
        disconnected = []
        for connection in self.active_connections:
            try:
                await connection.send_text(payload)
            except Exception:
                disconnected.append(connection)

        for dead_conn in disconnected:
            self.disconnect(dead_conn)

    async def inject_incident(self, city: str, corridor: str, incident_type: str, severity: str = "HIGH") -> Dict[str, Any]:
        """
        Manually injects an incident into the live stream and broadcasts immediately.
        """
        template = next((t for t in self.incident_templates if t["type"] == incident_type), self.incident_templates[0])
        
        incident_event = {
            "event_type": "incident_injected",
            "id": int(datetime.now().timestamp()),
            "timestamp": datetime.now().strftime("%I:%M:%S %p"),
            "city": city,
            "corridor": corridor,
            "incident_type": incident_type,
            "severity": severity,
            "description": f"{incident_type} on {corridor}. {template['desc']}",
            "speed_impact": template["speed_impact"],
            "vol_impact": template["vol_impact"]
        }

        # Broadcast high-priority alert to all connected dashboards
        await self.broadcast({
            "type": "ALERT_NOTIFICATION",
            "data": incident_event
        })

        return incident_event

    async def start_background_broadcasting(self):
        """
        Periodically pushes real-time stochastic telemetry updates to clients.
        """
        from backend.data_manager import get_data_manager
        data_mgr = get_data_manager()

        while True:
            try:
                await asyncio.sleep(3.0 / max(0.5, self.simulation_speed))

                if self.active_connections:
                    self.packet_counter += 1
                    city_data = data_mgr.get_city_data(self.active_city)
                    corridors = city_data["corridors"]

                    # Apply small stochastic live fluctuations
                    updated_corridors = []
                    for c in corridors:
                        base_spd = int(c["speed"].split()[0])
                        base_vol = int(c["vehicles"].replace(",", "").split("/")[0])

                        # Stochastic delta
                        spd_delta = random.randint(-2, 2)
                        vol_delta = random.randint(-30, 30)

                        cur_spd = max(10, min(80, base_spd + spd_delta))
                        cur_vol = max(100, base_vol + vol_delta)

                        color = "green" if cur_spd >= 42 else "yellow" if cur_spd >= 26 else "red"
                        status = "LOW" if cur_spd >= 42 else "MODERATE" if cur_spd >= 26 else "HIGH"

                        updated_corridors.append({
                            "name": c["name"],
                            "status": status,
                            "speed": f"{cur_spd} km/h",
                            "vehicles": f"{cur_vol:,}/hr",
                            "color": color,
                            "trend": "↗" if spd_delta < 0 else "↘" if spd_delta > 0 else "→"
                        })

                    # Generate dynamic signal optimization advisory
                    signal_cycle = random.choice([35, 45, 55, 60])
                    green_wave_corridor = random.choice(corridors)["name"]

                    stat_base_vol_str = city_data.get("stats", {}).get("volume", "1200").replace(",", "").split()[0]
                    stat_base_vol = int(stat_base_vol_str) if stat_base_vol_str.isdigit() else 1200
                    stat_base_spd_str = city_data.get("stats", {}).get("speed", "35 km/h").split()[0]
                    stat_base_spd = int(stat_base_spd_str) if stat_base_spd_str.isdigit() else 35
                    live_vol = max(100, stat_base_vol + random.randint(-25, 25))
                    live_spd = max(10, stat_base_spd + random.randint(-1, 1))

                    packet = {
                        "type": "TELEMETRY_TICK",
                        "packet_id": self.packet_counter,
                        "timestamp": datetime.now().strftime("%I:%M:%S %p"),
                        "city": self.active_city,
                        "corridors": updated_corridors,
                        "city_stats": {
                            "volume": f"{live_vol:,} vehicles/hr",
                            "speed": f"{live_spd} km/h",
                            "accuracy": f"{round(random.uniform(94.2, 96.8), 1)}%"
                        },
                        "signal_optimization": {
                            "active_corridor": green_wave_corridor,
                            "cycle_seconds": signal_cycle,
                            "status": "Adaptive Signal Optimization Active"
                        }
                    }

                    await self.broadcast(packet)

            except Exception as e:
                print(f"[WS Error] Broadcaster exception: {e}")
                await asyncio.sleep(2.0)

# Global stream manager
stream_manager = TrafficStreamManager()

def get_stream_manager() -> TrafficStreamManager:
    return stream_manager
