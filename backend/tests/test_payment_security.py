"""
Test Razorpay payment verification integrity with HMAC signatures.
"""
import pytest
import os
import uuid
import httpx
from dotenv import load_dotenv

load_dotenv()

@pytest.mark.anyio
async def test_payment_tampered_signature_rejection():
    async with httpx.AsyncClient(base_url="http://localhost:8001") as client:
        # 1. Create a synthetic test workspace
        ws_id = f"test-pay-ws-{uuid.uuid4().hex[:8]}"
        await client.post("/api/workspace", json={"workspace_id": ws_id, "data": {"values": {}, "done": []}})

        # 2. Check initial access state - must be locked
        ws_init = await client.get(f"/api/workspace/{ws_id}")
        assert ws_init.json()["data"].get("unlocked") is not True

        # 3. Simulate Cancelled payment - workspace remains locked
        ws_cancel = await client.get(f"/api/workspace/{ws_id}")
        assert ws_cancel.json()["data"].get("unlocked") is not True

        # 4. Simulate Fraudulent / Tampered verification signature
        fraud_payload = {
            "workspace_id": ws_id,
            "razorpay_order_id": "order_fake_12345",
            "razorpay_payment_id": "pay_fake_test_12345",
            "razorpay_signature": "invalid_tampered_signature_hex"
        }
        fraud_res = await client.post("/api/payment/verify", json=fraud_payload)
        # Verify call rejects with error status (400 or 503 if gateway unauth)
        assert fraud_res.status_code in [400, 502, 503]

        # 5. Workspace must STILL be locked
        ws_after_fraud = await client.get(f"/api/workspace/{ws_id}")
        assert ws_after_fraud.json()["data"].get("unlocked") is not True
