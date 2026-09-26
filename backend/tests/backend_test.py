import os
from pathlib import Path

import pytest
import requests


def _base_url():
    env_path = Path(__file__).parents[2] / "frontend" / ".env"
    for line in env_path.read_text().splitlines():
        if line.startswith("REACT_APP_BACKEND_URL="):
            return line.split("=", 1)[1].strip().rstrip("/")
    return os.environ["REACT_APP_BACKEND_URL"].rstrip("/")


BASE_URL = _base_url()


@pytest.fixture
def api_client():
    return requests.Session()


def test_root_ready(api_client):
    response = api_client.get(f"{BASE_URL}/api/")
    assert response.status_code == 200
    assert response.json() == {
        "message": "Launch Kit API ready",
        "kit": "small-business-launch-kit",
    }


def test_workspace_save_and_retrieve(api_client):
    workspace_id = "TEST_workspace_regression"
    payload = {"workspace_id": workspace_id, "data": {"idea-0": "A useful idea"}}
    save = api_client.post(f"{BASE_URL}/api/workspace", json=payload)
    assert save.status_code == 200
    assert save.json() == payload

    get = api_client.get(f"{BASE_URL}/api/workspace/{workspace_id}")
    assert get.status_code == 200
    assert get.json() == payload


def test_workspace_missing_returns_explicit_empty_workspace(api_client):
    response = api_client.get(f"{BASE_URL}/api/workspace/TEST_missing_workspace")
    assert response.status_code == 200
    assert response.json() == {
        "workspace_id": "TEST_missing_workspace",
        "data": {},
    }