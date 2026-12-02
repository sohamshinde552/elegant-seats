import time
from contextlib import asynccontextmanager
from fastapi import FastAPI, Request, Response, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from app.config import settings
from app.database import engine, Base
from app.routers import auth, restaurants, users, tables, menu, orders, billing, reports, sync, websocket


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Create tables automatically if using SQLite (e.g. dev/test mode)
    if "sqlite" in settings.DATABASE_URL:
        async with engine.begin() as conn:
            await conn.run_sync(Base.metadata.create_all)
    yield
    await engine.dispose()


app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.VERSION,
    lifespan=lifespan
)

# 1. CORS Middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["*"],
    expose_headers=["X-CSRF-Token"]
)


# 2. Security Headers & CSRF Middleware
@app.middleware("http")
async def security_headers_middleware(request: Request, call_next):
    # Double-submit CSRF protection for state-changing requests
    if request.method in ("POST", "PATCH", "PUT", "DELETE"):
        public_paths = (
            "/api/v1/auth/login",
            "/api/v1/auth/register-restaurant",
            "/docs",
            "/openapi.json"
        )
        if request.url.path not in public_paths:
            cookie_csrf = request.cookies.get(settings.CSRF_COOKIE_NAME)
            header_csrf = request.headers.get(settings.CSRF_HEADER_NAME)
            # If cookie is set, header must match
            if cookie_csrf and (not header_csrf or header_csrf != cookie_csrf):
                return JSONResponse(
                    status_code=status.HTTP_403_FORBIDDEN,
                    content={"detail": "CSRF validation failed: missing or mismatched X-CSRF-Token header."}
                )

    response: Response = await call_next(request)

    # Security Headers
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    response.headers["X-XSS-Protection"] = "1; mode=block"
    response.headers["Content-Security-Policy"] = (
        "default-src 'self'; "
        "img-src 'self' data: blob:; "
        "style-src 'self' 'unsafe-inline'; "
        "script-src 'self'; "
        "connect-src 'self' ws: wss: http://localhost:* http://127.0.0.1:*;"
    )
    if settings.ENVIRONMENT == "production":
        response.headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains"

    return response


# Include Routers
app.include_router(auth.router, prefix="/api/v1")
app.include_router(restaurants.router, prefix="/api/v1")
app.include_router(users.router, prefix="/api/v1")
app.include_router(tables.router, prefix="/api/v1")
app.include_router(menu.router, prefix="/api/v1")
app.include_router(orders.router, prefix="/api/v1")
app.include_router(billing.router, prefix="/api/v1")
app.include_router(reports.router, prefix="/api/v1")
app.include_router(sync.router, prefix="/api/v1")
app.include_router(websocket.router, prefix="/api/v1")


@app.get("/health")
async def health_check():
    return {"status": "ok", "version": settings.VERSION}
