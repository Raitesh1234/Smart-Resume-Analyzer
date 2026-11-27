import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_register_user_success(client: AsyncClient, db_tables):
    """Verify standard user registration endpoint."""
    response = await client.post(
        "/api/v1/auth/register",
        json={
            "email": "jane.doe@example.com",
            "password": "StrongPassword123!",
            "full_name": "Jane Doe",
        },
    )
    assert response.status_code == 201

    data = response.json()
    assert data["email"] == "jane.doe@example.com"
    assert data["full_name"] == "Jane Doe"
    assert data["is_active"] is True
    assert data["is_superuser"] is False
    assert "id" in data
    assert "hashed_password" not in data


@pytest.mark.asyncio
async def test_register_duplicate_email_conflict(client: AsyncClient, db_tables):
    """Verify duplicate registration throws 409 Conflict."""
    payload = {
        "email": "duplicate@example.com",
        "password": "Password123!",
        "full_name": "First User",
    }
    first_res = await client.post("/api/v1/auth/register", json=payload)
    assert first_res.status_code == 201

    second_res = await client.post("/api/v1/auth/register", json=payload)
    assert second_res.status_code == 409
    data = second_res.json()
    assert data["success"] is False
    assert data["error"]["code"] == "CONFLICT"


@pytest.mark.asyncio
async def test_register_invalid_short_password(client: AsyncClient, db_tables):
    """Verify password shorter than 8 chars is rejected with 422."""
    response = await client.post(
        "/api/v1/auth/register",
        json={
            "email": "short@example.com",
            "password": "short",
            "full_name": "Short Password",
        },
    )
    assert response.status_code == 422
    data = response.json()
    assert data["success"] is False
    assert data["error"]["code"] == "VALIDATION_ERROR"


@pytest.mark.asyncio
async def test_login_json_success_and_me_profile(client: AsyncClient, db_tables):
    """Verify JSON login and fetching profile with access token."""
    # 1. Register
    reg_res = await client.post(
        "/api/v1/auth/register",
        json={
            "email": "alex@example.com",
            "password": "AlexSecurePassword123!",
            "full_name": "Alex Tech",
        },
    )
    assert reg_res.status_code == 201

    # 2. Login
    login_res = await client.post(
        "/api/v1/auth/login",
        json={
            "email": "alex@example.com",
            "password": "AlexSecurePassword123!",
        },
    )
    assert login_res.status_code == 200
    token_data = login_res.json()
    assert "access_token" in token_data
    assert token_data["token_type"] == "bearer"
    token = token_data["access_token"]

    # 3. Access protected /me endpoint
    me_res = await client.get(
        "/api/v1/auth/me",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert me_res.status_code == 200
    me_data = me_res.json()
    assert me_data["email"] == "alex@example.com"
    assert me_data["full_name"] == "Alex Tech"


@pytest.mark.asyncio
async def test_login_invalid_credentials(client: AsyncClient, db_tables):
    """Verify login with incorrect password returns 401."""
    await client.post(
        "/api/v1/auth/register",
        json={
            "email": "bob@example.com",
            "password": "CorrectPassword123!",
        },
    )

    # Wrong password
    bad_pass_res = await client.post(
        "/api/v1/auth/login",
        json={
            "email": "bob@example.com",
            "password": "WrongPassword123!",
        },
    )
    assert bad_pass_res.status_code == 401
    assert bad_pass_res.json()["error"]["code"] == "UNAUTHORIZED"

    # Non-existent email
    bad_email_res = await client.post(
        "/api/v1/auth/login",
        json={
            "email": "ghost@example.com",
            "password": "SomePassword123!",
        },
    )
    assert bad_email_res.status_code == 401


@pytest.mark.asyncio
async def test_oauth2_form_login(client: AsyncClient, db_tables):
    """Verify OAuth2 password form login endpoint for Swagger UI."""
    await client.post(
        "/api/v1/auth/register",
        json={
            "email": "oauth@example.com",
            "password": "PasswordForOAuth123!",
        },
    )

    form_res = await client.post(
        "/api/v1/auth/login/access-token",
        data={
            "username": "oauth@example.com",
            "password": "PasswordForOAuth123!",
        },
    )
    assert form_res.status_code == 200
    assert "access_token" in form_res.json()


@pytest.mark.asyncio
async def test_update_profile_and_change_password(client: AsyncClient, db_tables):
    """Verify updating profile name and changing password."""
    # Register & Login
    await client.post(
        "/api/v1/auth/register",
        json={
            "email": "charlie@example.com",
            "password": "OldPassword123!",
            "full_name": "Charlie Original",
        },
    )
    login_res = await client.post(
        "/api/v1/auth/login",
        json={"email": "charlie@example.com", "password": "OldPassword123!"},
    )
    token = login_res.json()["access_token"]
    auth_header = {"Authorization": f"Bearer {token}"}

    # Update profile
    patch_res = await client.patch(
        "/api/v1/auth/me",
        headers=auth_header,
        json={"full_name": "Charlie Updated"},
    )
    assert patch_res.status_code == 200
    assert patch_res.json()["full_name"] == "Charlie Updated"

    # Change password
    change_res = await client.post(
        "/api/v1/auth/change-password",
        headers=auth_header,
        json={
            "current_password": "OldPassword123!",
            "new_password": "BrandNewPassword123!",
        },
    )
    assert change_res.status_code == 200

    # Old password no longer works
    fail_login = await client.post(
        "/api/v1/auth/login",
        json={"email": "charlie@example.com", "password": "OldPassword123!"},
    )
    assert fail_login.status_code == 401

    # New password works
    succ_login = await client.post(
        "/api/v1/auth/login",
        json={"email": "charlie@example.com", "password": "BrandNewPassword123!"},
    )
    assert succ_login.status_code == 200
