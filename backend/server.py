from fastapi import FastAPI, APIRouter, HTTPException, Depends, Request, Response
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Dict, Any, Optional
import uuid
import razorpay
from datetime import datetime, timezone, timedelta
import jwt
import bcrypt
from bson import ObjectId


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
JWT_ALGORITHM = "HS256"

def get_jwt_secret() -> str:
    return os.environ.get("JWT_SECRET", "default_secret_launchkit_fallback_2026")

def hash_password(password: str) -> str:
    salt = bcrypt.gensalt()
    hashed = bcrypt.hashpw(password.encode("utf-8"), salt)
    return hashed.decode("utf-8")

def verify_password(plain_password: str, hashed_password: str) -> bool:
    try:
        return bcrypt.checkpw(plain_password.encode("utf-8"), hashed_password.encode("utf-8"))
    except Exception:
        return False

def create_access_token(user_id: str, email: str) -> str:
    payload = {
        "sub": user_id,
        "email": email,
        "exp": datetime.now(timezone.utc) + timedelta(days=30),  # Long-lived persistent session
        "type": "access"
    }
    return jwt.encode(payload, get_jwt_secret(), algorithm=JWT_ALGORITHM)

async def get_optional_user(request: Request) -> Optional[dict]:
    token = request.cookies.get("access_token")
    if not token:
        auth_header = request.headers.get("Authorization", "")
        if auth_header.startswith("Bearer "):
            token = auth_header[7:]
    if not token:
        return None
    try:
        payload = jwt.decode(token, get_jwt_secret(), algorithms=[JWT_ALGORITHM])
        user = await db.users.find_one({"_id": ObjectId(payload["sub"])})
        if user:
            user["id"] = str(user["_id"])
            user.pop("password_hash", None)
            user.pop("_id", None)
            return user
    except Exception:
        pass
    return None

async def get_current_user(request: Request) -> dict:
    user = await get_optional_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Please log in to continue")
    return user


# Define Models
class StatusCheck(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    client_name: str
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class StatusCheckCreate(BaseModel):
    client_name: str

@api_router.get("/")
async def root():
    return {"message": "Launch Kit API ready", "kit": "small-business-launch-kit"}


# --- Auth Models & Routes ---
class RegisterRequest(BaseModel):
    email: EmailStr
    password: str
    name: Optional[str] = None
    workspace_id: Optional[str] = None

class LoginRequest(BaseModel):
    email: EmailStr
    password: str
    workspace_id: Optional[str] = None

class UserResponse(BaseModel):
    id: str
    email: str
    name: Optional[str] = None
    role: str = "customer"
    unlocked: bool = False
    workspace_id: Optional[str] = None
    last_login: Optional[str] = None

@api_router.post("/auth/register")
async def register(input: RegisterRequest, response: Response):
    email_clean = input.email.strip().lower()
    existing = await db.users.find_one({"email": email_clean})
    if existing:
        raise HTTPException(status_code=400, detail="An account with this email already exists. Please log in.")
    
    hashed = hash_password(input.password)
    now_iso = datetime.now(timezone.utc).isoformat()
    
    # Check if incoming workspace was unlocked
    is_unlocked = False
    if input.workspace_id:
        ws_doc = await db.workspaces.find_one({"workspace_id": input.workspace_id})
        if ws_doc and ws_doc.get("data", {}).get("unlocked"):
            is_unlocked = True

    user_doc = {
        "email": email_clean,
        "name": input.name or email_clean.split("@")[0],
        "password_hash": hashed,
        "role": "customer",
        "unlocked": is_unlocked,
        "workspace_id": input.workspace_id,
        "created_at": now_iso,
        "last_login": now_iso,
        "login_history": [now_iso]
    }
    result = await db.users.insert_one(user_doc)
    user_id = str(result.inserted_id)
    
    token = create_access_token(user_id, email_clean)
    response.set_cookie(key="access_token", value=token, httponly=True, secure=False, samesite="lax", max_age=2592000, path="/")
    
    return {
        "id": user_id,
        "email": email_clean,
        "name": user_doc["name"],
        "role": "customer",
        "unlocked": is_unlocked,
        "workspace_id": input.workspace_id,
        "last_login": now_iso,
        "token": token
    }

@api_router.post("/auth/login")
async def login(input: LoginRequest, response: Response):
    email_clean = input.email.strip().lower()
    user = await db.users.find_one({"email": email_clean})
    if not user or not verify_password(input.password, user.get("password_hash", "")):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    
    user_id = str(user["_id"])
    now_iso = datetime.now(timezone.utc).isoformat()
    
    # Session tracking: update last_login and append to login_history
    update_data = {
        "last_login": now_iso,
    }
    
    # If the user's workspace_id was linked, or link current one
    linked_ws = user.get("workspace_id")
    is_unlocked = bool(user.get("unlocked"))
    
    # Merge incoming workspace if user just unlocked anonymously
    if input.workspace_id and not linked_ws:
        linked_ws = input.workspace_id
        update_data["workspace_id"] = linked_ws
    
    # If incoming workspace was already unlocked, mark user account as unlocked
    if input.workspace_id:
        ws_doc = await db.workspaces.find_one({"workspace_id": input.workspace_id})
        if ws_doc and ws_doc.get("data", {}).get("unlocked"):
            is_unlocked = True
            update_data["unlocked"] = True

    await db.users.update_one(
        {"_id": user["_id"]},
        {
            "$set": update_data,
            "$push": {"login_history": {"$each": [now_iso], "$slice": -50}}
        }
    )
    
    token = create_access_token(user_id, email_clean)
    response.set_cookie(key="access_token", value=token, httponly=True, secure=False, samesite="lax", max_age=2592000, path="/")
    
    return {
        "id": user_id,
        "email": email_clean,
        "name": user.get("name"),
        "role": user.get("role", "customer"),
        "unlocked": is_unlocked,
        "workspace_id": linked_ws,
        "last_login": now_iso,
        "token": token
    }

@api_router.get("/auth/me")
async def get_me(request: Request):
    user = await get_optional_user(request)
    if not user:
        return {"authenticated": False}
    return {"authenticated": True, "user": user}

@api_router.post("/auth/logout")
async def logout(response: Response):
    response.delete_cookie(key="access_token", path="/")
    return {"status": "logged_out"}


# --- Workspace Routes ---
class WorkspacePayload(BaseModel):
    workspace_id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    data: Dict[str, Any] = Field(default_factory=dict)

@api_router.post("/workspace", response_model=WorkspacePayload)
async def save_workspace(input: WorkspacePayload, request: Request):
    doc = input.model_dump()
    user = await get_optional_user(request)
    if user:
        doc["user_id"] = user["id"]
        doc["user_email"] = user["email"]
        # If user is unlocked, keep workspace unlocked
        if user.get("unlocked"):
            doc["data"]["unlocked"] = True
    
    await db.workspaces.replace_one({"workspace_id": input.workspace_id}, doc, upsert=True)
    
    # If workspace has unlocked=True, link to user if logged in
    if user and doc["data"].get("unlocked"):
        await db.users.update_one({"_id": ObjectId(user["id"])}, {"$set": {"unlocked": True, "workspace_id": input.workspace_id}})
        
    return input

@api_router.get("/workspace/{workspace_id}", response_model=WorkspacePayload)
async def get_workspace(workspace_id: str, request: Request):
    user = await get_optional_user(request)
    # If user has a linked workspace and requested is different, fallback or merge
    workspace = await db.workspaces.find_one({"workspace_id": workspace_id}, {"_id": 0})
    if not workspace:
        # Check if user has an existing saved workspace
        if user and user.get("workspace_id"):
            saved_ws = await db.workspaces.find_one({"workspace_id": user["workspace_id"]}, {"_id": 0})
            if saved_ws:
                return WorkspacePayload(**saved_ws)
        return WorkspacePayload(workspace_id=workspace_id, data={})
    
    # If user account is unlocked, ensure the workspace payload shows unlocked
    if user and user.get("unlocked"):
        workspace.setdefault("data", {})["unlocked"] = True
        
    return WorkspacePayload(**workspace)


# --- Razorpay Integration ---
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
async def create_payment_order(input: PaymentOrderRequest, request: Request):
    key_id, key_secret, _ = await get_razorpay_credentials()
    user = await get_optional_user(request)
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
    
    pay_doc = {
        "order_id": order["id"],
        "workspace_id": input.workspace_id,
        "amount": KIT_PRICE_PAISE,
        "status": "created",
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    if user:
        pay_doc["user_id"] = user["id"]
        pay_doc["user_email"] = user["email"]

    await db.payments.update_one(
        {"order_id": order["id"]},
        {"$set": pay_doc},
        upsert=True,
    )
    return {"order_id": order["id"], "amount": order["amount"], "currency": order["currency"], "key_id": key_id}

class PaymentVerifyRequest(BaseModel):
    workspace_id: str
    razorpay_order_id: str
    razorpay_payment_id: str
    razorpay_signature: str
    user_email: Optional[str] = None

@api_router.post("/payment/verify")
async def verify_payment(input: PaymentVerifyRequest, request: Request):
    key_id, key_secret, _ = await get_razorpay_credentials()
    user = await get_optional_user(request)
    razorpay_client = razorpay.Client(auth=(key_id, key_secret))
    try:
        razorpay_client.utility.verify_payment_signature({
            "razorpay_order_id": input.razorpay_order_id,
            "razorpay_payment_id": input.razorpay_payment_id,
            "razorpay_signature": input.razorpay_signature,
        })
    except razorpay.errors.SignatureVerificationError:
        raise HTTPException(status_code=400, detail="Payment signature verification failed")
    
    now_iso = datetime.now(timezone.utc).isoformat()
    
    # 1. Update Payment Record
    pay_update = {
        "status": "paid",
        "payment_id": input.razorpay_payment_id,
        "paid_at": now_iso
    }
    if user:
        pay_update["user_id"] = user["id"]
        pay_update["user_email"] = user["email"]
    elif input.user_email:
        pay_update["user_email"] = input.user_email

    await db.payments.update_one(
        {"order_id": input.razorpay_order_id},
        {"$set": pay_update},
    )
    
    # 2. Update Workspace
    workspace = await db.workspaces.find_one({"workspace_id": input.workspace_id}) or {}
    data = workspace.get("data", {})
    data["unlocked"] = True
    ws_set = {
        "workspace_id": input.workspace_id,
        "data": data,
        "unlocked_at": now_iso
    }
    if user:
        ws_set["user_id"] = user["id"]
        ws_set["user_email"] = user["email"]

    await db.workspaces.update_one(
        {"workspace_id": input.workspace_id},
        {"$set": ws_set},
        upsert=True,
    )
    
    # 3. Update User document if logged in
    if user:
        await db.users.update_one(
            {"_id": ObjectId(user["id"])},
            {"$set": {"unlocked": True, "workspace_id": input.workspace_id, "paid_at": now_iso}}
        )

    return {"status": "unlocked"}


# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("startup")
async def startup_db_indexes():
    try:
        await db.users.create_index("email", unique=True)
        await db.workspaces.create_index("workspace_id", unique=True)
        await db.payments.create_index("order_id", unique=True)
    except Exception as e:
        logger.warning(f"Index creation: {e}")

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
