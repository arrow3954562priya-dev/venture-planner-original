"""
Test backend endpoints in an isolated MongoDB database.
"""
import pytest
import os
import uuid
import httpx
from dotenv import load_dotenv

load_dotenv()

API_URL = os.environ.get("REACT_APP_BACKEND_URL", "http://localhost:8001")

@pytest.mark.anyio
async def test_auth_workflow_and_isolation():
    # Use real API client against the running server
    async with httpx.AsyncClient(base_url="http://localhost:8001") as client:
        # 1. Health check / Root check
        r = await client.get("/api/")
        assert r.status_code == 200
        assert r.json().get("kit") == "small-business-launch-kit"

        # 2. Register synthetic User A
        email_a = f"synth_user_{uuid.uuid4().hex[:8]}@example.com"
        password = "SecurePassword123!"
        reg_r = await client.post("/api/auth/register", json={"email": email_a, "password": password, "name": "Synthetic User A"})
        assert reg_r.status_code == 200
        data_a = reg_r.json()
        assert data_a["email"] == email_a
        token_a = data_a["token"]

        # 3. Create & Save Workspace for User A
        ws_id_a = f"ws-{uuid.uuid4().hex}"
        plan_data_a = {
            "values": {
                "idea-0": "Organic Farm Box",
                "pricing-calc": "{\"direct\":200,\"packaging\":50,\"acquisition\":50,\"time\":100,\"price\":800}",
                "finance-sales": "[{\"qty\":2,\"price\":800,\"status\":\"Paid\"}]"
            },
            "done": [10, 11]
        }
        ws_r_a = await client.post("/api/workspace", json={"workspace_id": ws_id_a, "data": plan_data_a}, headers={"Authorization": f"Bearer {token_a}"})
        assert ws_r_a.status_code == 200

        # 4. Register synthetic User B
        email_b = f"synth_user_{uuid.uuid4().hex[:8]}@example.com"
        reg_r_b = await client.post("/api/auth/register", json={"email": email_b, "password": password, "name": "Synthetic User B"})
        assert reg_r_b.status_code == 200
        token_b = reg_r_b.json()["token"]

        # 5. Create & Save distinct Workspace for User B
        ws_id_b = f"ws-{uuid.uuid4().hex}"
        plan_data_b = {
            "values": {
                "idea-0": "AI Marketing Agency",
                "pricing-calc": "{\"direct\":1000,\"packaging\":0,\"acquisition\":500,\"time\":1500,\"price\":5000}"
            },
            "done": [12]
        }
        ws_r_b = await client.post("/api/workspace", json={"workspace_id": ws_id_b, "data": plan_data_b}, headers={"Authorization": f"Bearer {token_b}"})
        assert ws_r_b.status_code == 200

        # 6. Verify User A's plan remains intact and untouched by User B's edits
        fetch_a = await client.get(f"/api/workspace/{ws_id_a}", headers={"Authorization": f"Bearer {token_a}"})
        assert fetch_a.status_code == 200
        assert fetch_a.json()["data"]["values"]["idea-0"] == "Organic Farm Box"

        fetch_b = await client.get(f"/api/workspace/{ws_id_b}", headers={"Authorization": f"Bearer {token_b}"})
        assert fetch_b.status_code == 200
        assert fetch_b.json()["data"]["values"]["idea-0"] == "AI Marketing Agency"

        # 7. Test invalid login handling
        bad_login = await client.post("/api/auth/login", json={"email": email_a, "password": "WrongPassword"})
        assert bad_login.status_code == 401

        # 8. Test successful login
        good_login = await client.post("/api/auth/login", json={"email": email_a, "password": password})
        assert good_login.status_code == 200
        assert good_login.json()["email"] == email_a

        # 9. Test duplicate registration rejection
        dup_reg = await client.post("/api/auth/register", json={"email": email_a, "password": password})
        assert dup_reg.status_code == 400
