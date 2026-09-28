from fastapi import FastAPI, APIRouter, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Dict, Any
import uuid
import razorpay
from datetime import datetime, timezone


ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

KIT_PRICE_PAISE = 19900


# Define Models
class StatusCheck(BaseModel):
    model_config = ConfigDict(extra="ignore")  # Ignore MongoDB's _id field

    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    client_name: str
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class StatusCheckCreate(BaseModel):
    client_name: str

# Add your routes to the router instead of directly to app
@api_router.get("/")
async def root():
    return {"message": "Launch Kit API ready", "kit": "small-business-launch-kit"}

class WorkspacePayload(BaseModel):
    workspace_id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    data: Dict[str, Any] = Field(default_factory=dict)

@api_router.post("/workspace", response_model=WorkspacePayload)
async def save_workspace(input: WorkspacePayload):
    doc = input.model_dump()
    await db.workspaces.replace_one({"workspace_id": input.workspace_id}, doc, upsert=True)
    return input

@api_router.get("/workspace/{workspace_id}", response_model=WorkspacePayload)
async def get_workspace(workspace_id: str):
    workspace = await db.workspaces.find_one({"workspace_id": workspace_id}, {"_id": 0})
    if not workspace:
        return WorkspacePayload(workspace_id=workspace_id, data={})
    return WorkspacePayload(**workspace)


async def get_razorpay_credentials():
    key_id = os.environ.get("RAZORPAY_KEY_ID")
    key_secret = os.environ.get("RAZORPAY_KEY_SECRET")
    if key_id and key_secret:
        return key_id, key_secret, "environment"
    settings = await db.settings.find_one({"key": "razorpay"}, {"_id": 0})
    if settings and settings.get("key_id") and settings.get("key_secret"):
        return settings["key_id"], settings["key_secret"], "settings"
    raise HTTPException(status_code=503, detail="Payment gateway is not configured yet — add your Razorpay keys in Settings")

class RazorpaySettingsRequest(BaseModel):
    key_id: str
    key_secret: str

@api_router.post("/settings/razorpay")
async def save_razorpay_settings(input: RazorpaySettingsRequest):
    key_id = input.key_id.strip()
    key_secret = input.key_secret.strip()
    if not key_id.startswith("rzp_"):
        raise HTTPException(status_code=400, detail="Key ID should start with rzp_test_ or rzp_live_")
    test_client = razorpay.Client(auth=(key_id, key_secret))
    try:
        test_client.order.all({"count": 1})
    except Exception:
        raise HTTPException(status_code=400, detail="Razorpay rejected these credentials — please double-check them")
    await db.settings.update_one(
        {"key": "razorpay"},
        {"$set": {"key": "razorpay", "key_id": key_id, "key_secret": key_secret, "updated_at": datetime.now(timezone.utc).isoformat()}},
        upsert=True,
    )
    return {"status": "configured", "key_id": key_id}

@api_router.get("/settings/razorpay/status")
async def razorpay_settings_status():
    try:
        key_id, _, source = await get_razorpay_credentials()
        return {"configured": True, "source": source, "key_id_preview": f"{key_id[:12]}…"}
    except HTTPException:
        return {"configured": False}

class PaymentOrderRequest(BaseModel):
    workspace_id: str

@api_router.post("/payment/order")
async def create_payment_order(input: PaymentOrderRequest):
    key_id, key_secret, _ = await get_razorpay_credentials()
    razorpay_client = razorpay.Client(auth=(key_id, key_secret))
    try:
        order = razorpay_client.order.create({
            "amount": KIT_PRICE_PAISE,
            "currency": "INR",
            "receipt": f"kit-{input.workspace_id}"[:40],
            "payment_capture": 1,
        })
    except Exception as exc:
        logger.error(f"Razorpay order creation failed: {exc}")
        raise HTTPException(status_code=502, detail="Could not create the payment order")
    await db.payments.update_one(
        {"order_id": order["id"]},
        {"$set": {"order_id": order["id"], "workspace_id": input.workspace_id, "amount": KIT_PRICE_PAISE, "status": "created", "created_at": datetime.now(timezone.utc).isoformat()}},
        upsert=True,
    )
    return {"order_id": order["id"], "amount": order["amount"], "currency": order["currency"], "key_id": key_id}

class PaymentVerifyRequest(BaseModel):
    workspace_id: str
    razorpay_order_id: str
    razorpay_payment_id: str
    razorpay_signature: str

@api_router.post("/payment/verify")
async def verify_payment(input: PaymentVerifyRequest):
    key_id, key_secret, _ = await get_razorpay_credentials()
    razorpay_client = razorpay.Client(auth=(key_id, key_secret))
    try:
        razorpay_client.utility.verify_payment_signature({
            "razorpay_order_id": input.razorpay_order_id,
            "razorpay_payment_id": input.razorpay_payment_id,
            "razorpay_signature": input.razorpay_signature,
        })
    except razorpay.errors.SignatureVerificationError:
        raise HTTPException(status_code=400, detail="Payment signature verification failed")
    await db.payments.update_one(
        {"order_id": input.razorpay_order_id},
        {"$set": {"status": "paid", "payment_id": input.razorpay_payment_id, "paid_at": datetime.now(timezone.utc).isoformat()}},
    )
    workspace = await db.workspaces.find_one({"workspace_id": input.workspace_id}) or {}
    data = workspace.get("data", {})
    data["unlocked"] = True
    await db.workspaces.update_one(
        {"workspace_id": input.workspace_id},
        {"$set": {"workspace_id": input.workspace_id, "data": data}},
        upsert=True,
    )
    return {"status": "unlocked"}


@api_router.post("/status", response_model=StatusCheck)
async def create_status_check(input: StatusCheckCreate):
    status_dict = input.model_dump()
    status_obj = StatusCheck(**status_dict)

    # Convert to dict and serialize datetime to ISO string for MongoDB
    doc = status_obj.model_dump()
    doc['timestamp'] = doc['timestamp'].isoformat()

    _ = await db.status_checks.insert_one(doc)
    return status_obj

@api_router.get("/status", response_model=List[StatusCheck])
async def get_status_checks():
    # Exclude MongoDB's _id field from the query results
    status_checks = await db.status_checks.find({}, {"_id": 0}).to_list(1000)

    # Convert ISO string timestamps back to datetime objects
    for check in status_checks:
        if isinstance(check['timestamp'], str):
            check['timestamp'] = datetime.fromisoformat(check['timestamp'])

    return status_checks

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
