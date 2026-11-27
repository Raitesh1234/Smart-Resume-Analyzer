import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_swagger_ui_endpoint(client: AsyncClient):
    """Verify Swagger UI docs endpoint returns HTML."""
    response = await client.get("/docs")
    assert response.status_code == 200
    assert "swagger-ui" in response.text.lower() or "html" in response.headers.get("content-type", "")


@pytest.mark.asyncio
async def test_openapi_json_schema(client: AsyncClient):
    """Verify OpenAPI JSON schema structure and metadata."""
    response = await client.get("/openapi.json")
    assert response.status_code == 200

    schema = response.json()
    assert "openapi" in schema
    assert "info" in schema
    assert schema["info"]["title"] == "Smart Resume Analyzer API"
    assert schema["info"]["version"] == "1.0.0"
    assert "paths" in schema
    assert "/" in schema["paths"]
    assert "/health" in schema["paths"]
    assert "/api/v1/health" in schema["paths"]
