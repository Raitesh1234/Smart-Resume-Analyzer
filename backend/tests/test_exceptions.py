import pytest
from httpx import AsyncClient

from app.core.exceptions import AppException, NotFoundError


@pytest.mark.asyncio
async def test_not_found_endpoint(client: AsyncClient):
    """Verify standard 404 response follows the centralized error format."""
    response = await client.get("/api/v1/non-existent-endpoint")
    assert response.status_code == 404

    data = response.json()
    assert data["success"] is False
    assert "error" in data
    assert data["error"]["code"] == "HTTP_404"
    assert "Not Found" in data["error"]["message"]


@pytest.mark.asyncio
async def test_app_exception_hierarchy():
    """Verify custom AppException initialization and attributes."""
    exc = NotFoundError(message="Resume profile not found", details={"id": 123})
    assert exc.status_code == 404
    assert exc.code == "NOT_FOUND"
    assert exc.message == "Resume profile not found"
    assert exc.details == {"id": 123}
