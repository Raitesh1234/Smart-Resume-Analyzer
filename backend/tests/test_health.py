import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_root_endpoint(client: AsyncClient):
    """Verify root endpoint returns legacy message and SaaS API metadata."""
    response = await client.get("/")
    assert response.status_code == 200

    data = response.json()
    assert data["message"] == "Smart Resume Analyzer API is running!"
    assert data["status"] == "online"
    assert data["version"] == "1.0.0"
    assert data["docs_url"] == "/docs"
    assert data["api_v1"] == "/api/v1"


@pytest.mark.asyncio
async def test_health_endpoint(client: AsyncClient):
    """Verify top-level /health check endpoint."""
    response = await client.get("/health")
    assert response.status_code == 200

    data = response.json()
    assert data["status"] in ("healthy", "degraded")
    assert data["version"] == "1.0.0"
    assert "timestamp" in data
    assert "database" in data
    assert "status" in data["database"]


@pytest.mark.asyncio
async def test_v1_health_endpoint(client: AsyncClient):
    """Verify versioned /api/v1/health check endpoint."""
    response = await client.get("/api/v1/health")
    assert response.status_code == 200

    data = response.json()
    assert data["status"] in ("healthy", "degraded")
    assert data["environment"] == "testing"
    assert data["database"]["status"] == "connected"
    assert isinstance(data["database"]["latency_ms"], (int, float))
