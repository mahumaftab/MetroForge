"""FastAPI application entrypoint for the MetroForge User Management API."""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import get_settings
from app.routers import admin, auth, users

settings = get_settings()

app = FastAPI(
    title="MetroForge User Management API",
    description="Authentication, profile management, and RBAC module for MetroForge (SRS section 4.1).",
    version="0.1.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health", tags=["health"])
async def health_check() -> dict[str, str]:
    """Liveness check endpoint."""
    return {"status": "ok"}


app.include_router(auth.router, prefix="/auth", tags=["Authentication"])
app.include_router(users.router, prefix="/users", tags=["Profile"])
app.include_router(admin.router, prefix="/admin", tags=["Admin"])
