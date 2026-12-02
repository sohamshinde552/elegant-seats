import uuid
import json
from typing import Dict, List
from fastapi import APIRouter, WebSocket, WebSocketDisconnect, Query
from app.core.security import decode_access_token
from app.config import settings

router = APIRouter(tags=["WebSocket"])


class ConnectionManager:
    def __init__(self):
        # restaurant_id -> list of WebSockets
        self.active_connections: Dict[uuid.UUID, List[WebSocket]] = {}

    async def connect(self, restaurant_id: uuid.UUID, websocket: WebSocket):
        await websocket.accept()
        if restaurant_id not in self.active_connections:
            self.active_connections[restaurant_id] = []
        self.active_connections[restaurant_id].append(websocket)

    def disconnect(self, restaurant_id: uuid.UUID, websocket: WebSocket):
        if restaurant_id in self.active_connections:
            if websocket in self.active_connections[restaurant_id]:
                self.active_connections[restaurant_id].remove(websocket)
            if not self.active_connections[restaurant_id]:
                del self.active_connections[restaurant_id]

    async def broadcast_to_restaurant(self, restaurant_id: uuid.UUID, message: dict):
        if restaurant_id in self.active_connections:
            data = json.dumps(message)
            for connection in self.active_connections[restaurant_id]:
                try:
                    await connection.send_text(data)
                except Exception:
                    pass


manager = ConnectionManager()


@router.websocket("/ws")
async def websocket_endpoint(
    websocket: WebSocket,
    token: str = Query(None)
):
    # Try token from query param or from cookie
    raw_token = token or websocket.cookies.get(settings.ACCESS_COOKIE_NAME)
    if not raw_token:
        await websocket.close(code=1008)
        return

    payload = decode_access_token(raw_token)
    if not payload or payload.get("type") != "access":
        await websocket.close(code=1008)
        return

    # Claim key in token is "rid" or "restaurant_id"
    rid_raw = payload.get("rid") or payload.get("restaurant_id")
    try:
        restaurant_id = uuid.UUID(str(rid_raw))
    except Exception:
        await websocket.close(code=1008)
        return

    await manager.connect(restaurant_id, websocket)
    try:
        while True:
            # Keep connection open; receive heartbeats / pings
            data = await websocket.receive_text()
            if data == "ping":
                await websocket.send_text("pong")
    except WebSocketDisconnect:
        manager.disconnect(restaurant_id, websocket)
    except Exception:
        manager.disconnect(restaurant_id, websocket)
