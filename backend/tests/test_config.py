from app.core.config import Settings, parse_cors_origins


def test_cors_origins_parsing():
    """Verify CORS origins parser handles lists, comma-separated strings, and JSON strings."""
    # List
    assert parse_cors_origins(["http://localhost:3000"]) == ["http://localhost:3000"]

    # Comma-separated string
    assert parse_cors_origins("http://localhost:3000, http://localhost:5173") == [
        "http://localhost:3000",
        "http://localhost:5173",
    ]

    # JSON string
    assert parse_cors_origins('["http://localhost:3000", "http://localhost:5173"]') == [
        "http://localhost:3000",
        "http://localhost:5173",
    ]

    # Empty / invalid
    assert parse_cors_origins(None) == []


def test_settings_properties():
    """Verify Settings environment flags and defaults."""
    dev_settings = Settings(ENVIRONMENT="development")
    assert not dev_settings.is_production
    assert not dev_settings.is_testing

    test_settings = Settings(ENVIRONMENT="testing")
    assert test_settings.is_testing
    assert not test_settings.is_production

    prod_settings = Settings(ENVIRONMENT="production")
    assert prod_settings.is_production
    assert not prod_settings.is_testing
