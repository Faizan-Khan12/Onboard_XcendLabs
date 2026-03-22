from fastapi import FastAPI, APIRouter, HTTPException, Request, Depends
from fastapi.responses import Response
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
import os
import logging
import uuid
import secrets
import json
import hashlib
import re
from io import BytesIO
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional
from datetime import datetime, timezone, timedelta
import bcrypt
import jwt as pyjwt
import base64 as b64lib
from supabase import create_client
from fpdf import FPDF

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# Config
SUPABASE_URL = os.environ.get('SUPABASE_URL')
SUPABASE_SERVICE_KEY = os.environ.get('SUPABASE_SERVICE_KEY')
JWT_SECRET = os.environ.get('JWT_SECRET', 'fallback-secret')
STRIPE_API_KEY = os.environ.get('STRIPE_API_KEY', 'sk_test_emergent')

# Supabase client
sb = create_client(SUPABASE_URL, SUPABASE_SERVICE_KEY)

app = FastAPI()
api = APIRouter(prefix="/api")

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

# ---------- MODELS ----------

class UserRegister(BaseModel):
    email: str
    password: str
    name: str

class UserLogin(BaseModel):
    email: str
    password: str

class ClientCreate(BaseModel):
    name: str
    email: str
    phone: Optional[str] = None
    company_name: Optional[str] = None
    onboarding_date: Optional[str] = None
    payment_method: Optional[str] = None
    payment_amount: Optional[float] = None
    template_id: Optional[str] = None

class TemplateCreate(BaseModel):
    name: str
    description: Optional[str] = None
    content: str

class TemplateUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    content: Optional[str] = None

class ClientUpdate(BaseModel):
    name: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    company_name: Optional[str] = None
    onboarding_date: Optional[str] = None
    payment_method: Optional[str] = None
    payment_amount: Optional[float] = None
    status: Optional[str] = None

class SignatureSubmit(BaseModel):
    signature_type: str
    signature_data: str
    signer_name: str
    signer_email: str

class PaymentCheckout(BaseModel):
    client_id: str
    contract_id: str
    origin_url: str

# ---------- AUTH HELPERS ----------

def hash_pw(password: str) -> str:
    return bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()

def verify_pw(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode(), hashed.encode())

def make_token(user_id: str, email: str) -> str:
    return pyjwt.encode(
        {"sub": user_id, "email": email, "exp": datetime.now(timezone.utc) + timedelta(days=7)},
        JWT_SECRET, algorithm="HS256"
    )

def get_current_user(request: Request):
    auth = request.headers.get("Authorization", "")
    if not auth.startswith("Bearer "):
        raise HTTPException(401, "Not authenticated")
    try:
        return pyjwt.decode(auth.split(" ")[1], JWT_SECRET, algorithms=["HS256"])
    except pyjwt.ExpiredSignatureError:
        raise HTTPException(401, "Token expired")
    except pyjwt.InvalidTokenError:
        raise HTTPException(401, "Invalid token")

# ---------- DB HELPERS ----------

def log_activity(user_id, action, entity_type, entity_id, details=None):
    try:
        sb.table("activity_logs").insert({
            "id": str(uuid.uuid4()), "user_id": user_id, "action": action,
            "entity_type": entity_type, "entity_id": entity_id,
            "details": details or {}, "created_at": datetime.now(timezone.utc).isoformat()
        }).execute()
    except Exception as e:
        logger.error(f"Activity log error: {e}")

def create_notification(user_id, title, message, ntype="info", entity_type=None, entity_id=None):
    try:
        sb.table("notifications").insert({
            "id": str(uuid.uuid4()), "user_id": user_id, "title": title,
            "message": message, "type": ntype, "is_read": False,
            "related_entity_type": entity_type, "related_entity_id": entity_id,
            "created_at": datetime.now(timezone.utc).isoformat()
        }).execute()
    except Exception as e:
        logger.error(f"Notification error: {e}")

def notify_all_users(title, message, ntype="info", entity_type=None, entity_id=None):
    try:
        users = sb.table("team_users").select("id").execute()
        for u in users.data:
            create_notification(u["id"], title, message, ntype, entity_type, entity_id)
    except Exception as e:
        logger.error(f"Notify all error: {e}")

def generate_contract_html(client_data, onboarding_date):
    company_line = f"<strong>Company:</strong> {client_data.company_name}<br/>" if client_data.company_name else ""
    amount = f"{client_data.payment_amount:.2f}" if client_data.payment_amount else "0.00"
    return f"""<h1>SERVICE AGREEMENT</h1>
<p>This Service Agreement is entered into on <strong>{onboarding_date}</strong> between:</p>
<h2>Parties</h2>
<p><strong>SERVICE PROVIDER:</strong> The Agency<br/>
<strong>CLIENT:</strong> {client_data.name}<br/>
<strong>Email:</strong> {client_data.email}<br/>
{company_line}</p>
<h2>1. Scope of Services</h2>
<p>The Service Provider agrees to deliver professional services as outlined in the project scope discussed and agreed upon by both parties.</p>
<h2>2. Payment Terms</h2>
<p>The Client agrees to pay <strong>${amount} USD</strong> as compensation for services rendered. Payment is due upon execution of this Agreement.</p>
<h2>3. Term and Termination</h2>
<p>This Agreement commences on the date first written above and continues until all services are satisfactorily completed, unless terminated by either party with 30 days written notice.</p>
<h2>4. Confidentiality</h2>
<p>Both parties agree to maintain confidentiality of any proprietary or sensitive information shared during this engagement.</p>
<h2>5. Governing Law</h2>
<p>This Agreement shall be governed by and construed in accordance with applicable laws.</p>
<h2>6. Acceptance</h2>
<p>By signing below, both parties acknowledge and agree to the terms outlined in this Agreement.</p>"""

def apply_template(content: str, client_data, date_str: str) -> str:
    amount = f"${client_data.payment_amount:.2f} USD" if client_data.payment_amount else "$0.00 USD"
    company = client_data.company_name or ""
    replacements = {
        "{{client_name}}": client_data.name,
        "{{client_email}}": client_data.email,
        "{{client_company}}": company,
        "{{company}}": company,
        "{{payment_amount}}": amount,
        "{{amount}}": amount,
        "{{date}}": date_str,
        "{{onboarding_date}}": date_str,
    }
    result = content
    for key, val in replacements.items():
        result = result.replace(key, val or "")
    return result

# ---------- MIGRATION SQL ----------

MIGRATION_SQL = open(ROOT_DIR / 'migration.sql').read()

# ---------- SETUP / HEALTH ----------

@api.get("/health")
def health():
    try:
        sb.table("team_users").select("id").limit(1).execute()
        return {"status": "ok", "db_initialized": True}
    except Exception as e:
        return {"status": "setup_required", "db_initialized": False, "error": str(e), "migration_sql": MIGRATION_SQL}

@api.get("/setup/migration-sql")
def get_migration_sql():
    return {"sql": MIGRATION_SQL}

# ---------- AUTH ----------

@api.post("/auth/register")
def register(data: UserRegister):
    existing = sb.table("team_users").select("id").eq("email", data.email).execute()
    if existing.data:
        raise HTTPException(400, "Email already registered")
    all_users = sb.table("team_users").select("id", count="exact").execute()
    role = "admin" if (all_users.count or 0) == 0 else "member"
    uid = str(uuid.uuid4())
    sb.table("team_users").insert({
        "id": uid, "email": data.email, "password_hash": hash_pw(data.password),
        "name": data.name, "role": role, "created_at": datetime.now(timezone.utc).isoformat()
    }).execute()
    return {"token": make_token(uid, data.email), "user": {"id": uid, "email": data.email, "name": data.name, "role": role}}

@api.post("/auth/login")
def login(data: UserLogin):
    result = sb.table("team_users").select("*").eq("email", data.email).execute()
    if not result.data:
        raise HTTPException(401, "Invalid credentials")
    user = result.data[0]
    if not verify_pw(data.password, user["password_hash"]):
        raise HTTPException(401, "Invalid credentials")
    return {"token": make_token(user["id"], user["email"]),
            "user": {"id": user["id"], "email": user["email"], "name": user["name"], "role": user["role"]}}

@api.get("/auth/me")
def me(user=Depends(get_current_user)):
    result = sb.table("team_users").select("id, email, name, role, created_at").eq("id", user["sub"]).execute()
    if not result.data:
        raise HTTPException(404, "User not found")
    return result.data[0]

# ---------- CLIENTS ----------

@api.get("/clients")
def list_clients(search: str = "", status: str = "", sort_by: str = "created_at", sort_order: str = "desc", user=Depends(get_current_user)):
    q = sb.table("clients").select("*")
    if search:
        q = q.or_(f"name.ilike.%{search}%,email.ilike.%{search}%,company_name.ilike.%{search}%")
    if status:
        q = q.eq("status", status)
    q = q.order(sort_by, desc=(sort_order == "desc"))
    return q.execute().data

@api.post("/clients")
def create_client(data: ClientCreate, user=Depends(get_current_user)):
    cid = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    client = {
        "id": cid, "name": data.name, "email": data.email, "phone": data.phone,
        "company_name": data.company_name, "onboarding_date": data.onboarding_date,
        "payment_method": data.payment_method, "payment_amount": data.payment_amount,
        "status": "active", "created_by": user["sub"], "created_at": now, "updated_at": now
    }
    sb.table("clients").insert(client).execute()

    # Auto-generate contract
    contract_id = str(uuid.uuid4())
    token = secrets.token_urlsafe(32)
    if data.template_id:
        tmpl_result = sb.table("contract_templates").select("content").eq("id", data.template_id).execute()
        if tmpl_result.data:
            content = apply_template(tmpl_result.data[0]["content"], data, data.onboarding_date or now[:10])
        else:
            content = generate_contract_html(data, data.onboarding_date or now[:10])
    else:
        content = generate_contract_html(data, data.onboarding_date or now[:10])
    contract = {
        "id": contract_id, "client_id": cid, "title": f"Service Agreement - {data.name}",
        "content": content, "status": "draft", "signing_token": token,
        "created_by": user["sub"], "created_at": now, "updated_at": now
    }
    sb.table("contracts").insert(contract).execute()
    sb.table("contract_status_events").insert({
        "id": str(uuid.uuid4()), "contract_id": contract_id, "status": "draft",
        "metadata": {}, "created_at": now
    }).execute()

    log_activity(user["sub"], "client_created", "client", cid, {"name": data.name})
    log_activity(user["sub"], "contract_generated", "contract", contract_id, {"client": data.name})
    notify_all_users(f"New client: {data.name}", f"Contract generated for {data.name}", "success", "client", cid)

    return {"client": client, "contract": {"id": contract_id, "signing_token": token}}

@api.get("/clients/{client_id}")
def get_client(client_id: str, user=Depends(get_current_user)):
    result = sb.table("clients").select("*").eq("id", client_id).execute()
    if not result.data:
        raise HTTPException(404, "Client not found")
    client = result.data[0]
    contracts = sb.table("contracts").select("*").eq("client_id", client_id).order("created_at", desc=True).execute().data
    payments = sb.table("payment_transactions").select("*").eq("client_id", client_id).order("created_at", desc=True).execute().data
    activities = sb.table("activity_logs").select("*").eq("entity_id", client_id).order("created_at", desc=True).limit(20).execute().data
    return {"client": client, "contracts": contracts, "payments": payments, "activities": activities}

@api.put("/clients/{client_id}")
def update_client(client_id: str, data: ClientUpdate, user=Depends(get_current_user)):
    updates = {k: v for k, v in data.model_dump().items() if v is not None}
    updates["updated_at"] = datetime.now(timezone.utc).isoformat()
    sb.table("clients").update(updates).eq("id", client_id).execute()
    log_activity(user["sub"], "client_updated", "client", client_id, updates)
    return {"success": True}

@api.delete("/clients/{client_id}")
def delete_client(client_id: str, user=Depends(get_current_user)):
    sb.table("contracts").delete().eq("client_id", client_id).execute()
    sb.table("payment_transactions").delete().eq("client_id", client_id).execute()
    sb.table("clients").delete().eq("id", client_id).execute()
    log_activity(user["sub"], "client_deleted", "client", client_id, {})
    return {"success": True}

# ---------- CONTRACTS ----------

@api.get("/contracts")
def list_contracts(status: str = "", user=Depends(get_current_user)):
    q = sb.table("contracts").select("*")
    if status:
        q = q.eq("status", status)
    return q.order("created_at", desc=True).execute().data

@api.get("/contracts/{contract_id}")
def get_contract(contract_id: str, user=Depends(get_current_user)):
    result = sb.table("contracts").select("*").eq("id", contract_id).execute()
    if not result.data:
        raise HTTPException(404, "Contract not found")
    return result.data[0]

@api.put("/contracts/{contract_id}/send")
def send_contract(contract_id: str, user=Depends(get_current_user)):
    now = datetime.now(timezone.utc).isoformat()
    sb.table("contracts").update({"status": "sent", "updated_at": now}).eq("id", contract_id).execute()
    sb.table("contract_status_events").insert({
        "id": str(uuid.uuid4()), "contract_id": contract_id, "status": "sent", "metadata": {}, "created_at": now
    }).execute()
    log_activity(user["sub"], "contract_sent", "contract", contract_id, {})
    return {"success": True}

# Public signing endpoints (no auth)
@api.get("/signing/{token}")
def get_signing_contract(token: str, request: Request):
    result = sb.table("contracts").select("*").eq("signing_token", token).execute()
    if not result.data:
        raise HTTPException(404, "Contract not found")
    contract = result.data[0]
    if contract["status"] == "signed":
        sig = sb.table("signatures").select("*").eq("contract_id", contract["id"]).execute()
        return {"contract": contract, "already_signed": True, "signature": sig.data[0] if sig.data else None}
    # Mark as viewed
    if contract["status"] in ("draft", "sent"):
        now = datetime.now(timezone.utc).isoformat()
        sb.table("contracts").update({"status": "viewed", "updated_at": now}).eq("id", contract["id"]).execute()
        sb.table("contract_status_events").insert({
            "id": str(uuid.uuid4()), "contract_id": contract["id"], "status": "viewed", "metadata": {}, "created_at": now
        }).execute()
        contract["status"] = "viewed"
        notify_all_users("Contract viewed", "Contract for client has been viewed", "info", "contract", contract["id"])
    client = sb.table("clients").select("*").eq("id", contract["client_id"]).execute()
    return {"contract": contract, "already_signed": False, "client": client.data[0] if client.data else None}

@api.post("/signing/{token}/sign")
def sign_contract(token: str, data: SignatureSubmit, request: Request):
    result = sb.table("contracts").select("*").eq("signing_token", token).execute()
    if not result.data:
        raise HTTPException(404, "Contract not found")
    contract = result.data[0]
    if contract["status"] == "signed":
        raise HTTPException(400, "Contract already signed")
    now = datetime.now(timezone.utc).isoformat()
    ip = request.client.host if request.client else "unknown"
    sb.table("signatures").insert({
        "id": str(uuid.uuid4()), "contract_id": contract["id"],
        "signature_type": data.signature_type, "signature_data": data.signature_data,
        "signer_name": data.signer_name, "signer_email": data.signer_email,
        "ip_address": ip, "signed_at": now
    }).execute()
    sb.table("contracts").update({"status": "signed", "updated_at": now}).eq("id", contract["id"]).execute()
    sb.table("contract_status_events").insert({
        "id": str(uuid.uuid4()), "contract_id": contract["id"], "status": "signed",
        "metadata": {"signer": data.signer_name, "ip": ip}, "created_at": now
    }).execute()
    notify_all_users(f"Contract signed by {data.signer_name}", f"{data.signer_name} signed the contract", "success", "contract", contract["id"])
    client = sb.table("clients").select("*").eq("id", contract["client_id"]).execute()
    return {"success": True, "contract_id": contract["id"], "client": client.data[0] if client.data else None}

# ---------- PAYMENTS ----------

@api.post("/payments/checkout")
async def create_checkout(data: PaymentCheckout, request: Request, user=Depends(get_current_user)):
    from emergentintegrations.payments.stripe.checkout import StripeCheckout, CheckoutSessionRequest
    client_result = sb.table("clients").select("*").eq("id", data.client_id).execute()
    if not client_result.data:
        raise HTTPException(404, "Client not found")
    client = client_result.data[0]
    amount = float(client.get("payment_amount") or 0)
    if amount <= 0:
        raise HTTPException(400, "No payment amount set for this client")

    host_url = str(request.base_url).rstrip("/")
    webhook_url = f"{host_url}/api/webhook/stripe"
    stripe_checkout = StripeCheckout(api_key=STRIPE_API_KEY, webhook_url=webhook_url)

    success_url = f"{data.origin_url}/payment/success?session_id={{CHECKOUT_SESSION_ID}}"
    cancel_url = f"{data.origin_url}/payment/cancel"

    checkout_req = CheckoutSessionRequest(
        amount=amount, currency="usd",
        success_url=success_url, cancel_url=cancel_url,
        metadata={"client_id": data.client_id, "contract_id": data.contract_id, "user_id": user["sub"]}
    )
    session = await stripe_checkout.create_checkout_session(checkout_req)

    now = datetime.now(timezone.utc).isoformat()
    sb.table("payment_transactions").insert({
        "id": str(uuid.uuid4()), "client_id": data.client_id, "contract_id": data.contract_id,
        "amount": amount, "currency": "usd", "status": "pending", "payment_status": "initiated",
        "stripe_session_id": session.session_id,
        "metadata": {"user_id": user["sub"]}, "created_at": now, "updated_at": now
    }).execute()
    log_activity(user["sub"], "payment_initiated", "payment", data.client_id, {"amount": amount})
    return {"url": session.url, "session_id": session.session_id}

@api.get("/payments/status/{session_id}")
async def payment_status(session_id: str, request: Request):
    from emergentintegrations.payments.stripe.checkout import StripeCheckout
    host_url = str(request.base_url).rstrip("/")
    webhook_url = f"{host_url}/api/webhook/stripe"
    stripe_checkout = StripeCheckout(api_key=STRIPE_API_KEY, webhook_url=webhook_url)
    status = await stripe_checkout.get_checkout_status(session_id)
    now = datetime.now(timezone.utc).isoformat()
    tx = sb.table("payment_transactions").select("*").eq("stripe_session_id", session_id).execute()
    if tx.data and tx.data[0]["payment_status"] != status.payment_status:
        sb.table("payment_transactions").update({
            "status": status.status, "payment_status": status.payment_status, "updated_at": now
        }).eq("stripe_session_id", session_id).execute()
        if status.payment_status == "paid":
            notify_all_users("Payment received", f"Payment of ${status.amount_total/100:.2f} received", "success", "payment", session_id)
    return {"status": status.status, "payment_status": status.payment_status,
            "amount_total": status.amount_total, "currency": status.currency}

@api.post("/webhook/stripe")
async def stripe_webhook(request: Request):
    from emergentintegrations.payments.stripe.checkout import StripeCheckout
    host_url = str(request.base_url).rstrip("/")
    webhook_url = f"{host_url}/api/webhook/stripe"
    stripe_checkout = StripeCheckout(api_key=STRIPE_API_KEY, webhook_url=webhook_url)
    body = await request.body()
    sig = request.headers.get("Stripe-Signature")
    try:
        event = await stripe_checkout.handle_webhook(body, sig)
        now = datetime.now(timezone.utc).isoformat()
        if event.session_id:
            sb.table("payment_transactions").update({
                "status": event.event_type, "payment_status": event.payment_status, "updated_at": now
            }).eq("stripe_session_id", event.session_id).execute()
        return {"received": True}
    except Exception as e:
        logger.error(f"Webhook error: {e}")
        return {"received": False, "error": str(e)}

# ---------- NOTIFICATIONS ----------

@api.get("/notifications")
def list_notifications(user=Depends(get_current_user)):
    return sb.table("notifications").select("*").eq("user_id", user["sub"]).order("created_at", desc=True).limit(50).execute().data

@api.get("/notifications/unread-count")
def unread_count(user=Depends(get_current_user)):
    result = sb.table("notifications").select("id", count="exact").eq("user_id", user["sub"]).eq("is_read", False).execute()
    return {"count": result.count or 0}

@api.put("/notifications/{nid}/read")
def mark_read(nid: str, user=Depends(get_current_user)):
    sb.table("notifications").update({"is_read": True}).eq("id", nid).eq("user_id", user["sub"]).execute()
    return {"success": True}

@api.put("/notifications/read-all")
def mark_all_read(user=Depends(get_current_user)):
    sb.table("notifications").update({"is_read": True}).eq("user_id", user["sub"]).eq("is_read", False).execute()
    return {"success": True}

# ---------- DASHBOARD ----------

@api.get("/dashboard/metrics")
def dashboard_metrics(user=Depends(get_current_user)):
    clients = sb.table("clients").select("id", count="exact").execute()
    contracts_pending = sb.table("contracts").select("id", count="exact").in_("status", ["draft", "sent", "viewed"]).execute()
    contracts_signed = sb.table("contracts").select("id", count="exact").eq("status", "signed").execute()
    payments = sb.table("payment_transactions").select("amount").eq("payment_status", "paid").execute()
    revenue = sum(p["amount"] for p in payments.data) if payments.data else 0
    recent_activities = sb.table("activity_logs").select("*").order("created_at", desc=True).limit(10).execute().data
    recent_contracts = sb.table("contracts").select("*").order("created_at", desc=True).limit(5).execute().data
    return {
        "total_clients": clients.count or 0,
        "pending_contracts": contracts_pending.count or 0,
        "signed_contracts": contracts_signed.count or 0,
        "total_revenue": revenue,
        "recent_activities": recent_activities,
        "recent_contracts": recent_contracts
    }

# ---------- ACTIVITY LOGS ----------

@api.get("/activity-logs")
def list_activity_logs(user=Depends(get_current_user)):
    return sb.table("activity_logs").select("*").order("created_at", desc=True).limit(50).execute().data

# ---------- ADMIN ----------

def require_admin(user=Depends(get_current_user)):
    result = sb.table("team_users").select("role").eq("id", user["sub"]).execute()
    if not result.data or result.data[0]["role"] != "admin":
        raise HTTPException(403, "Admin access required")
    return user

ADMIN_TABLES = ["team_users", "clients", "contracts", "signatures", "contract_status_events", "payment_transactions", "notifications", "activity_logs"]

@api.get("/admin/users")
def admin_list_users(user=Depends(require_admin)):
    return sb.table("team_users").select("id, email, name, role, created_at").order("created_at", desc=True).execute().data

class RoleUpdate(BaseModel):
    role: str

@api.put("/admin/users/{user_id}/role")
def admin_update_role(user_id: str, data: RoleUpdate, user=Depends(require_admin)):
    if data.role not in ["admin", "member"]:
        raise HTTPException(400, "Invalid role")
    sb.table("team_users").update({"role": data.role}).eq("id", user_id).execute()
    log_activity(user["sub"], "admin_role_changed", "user", user_id, {"new_role": data.role})
    return {"success": True}

@api.delete("/admin/users/{user_id}")
def admin_delete_user(user_id: str, user=Depends(require_admin)):
    if user_id == user["sub"]:
        raise HTTPException(400, "Cannot delete yourself")
    sb.table("team_users").delete().eq("id", user_id).execute()
    log_activity(user["sub"], "admin_user_deleted", "user", user_id, {})
    return {"success": True}

@api.get("/admin/table/{table_name}")
def admin_get_table(table_name: str, user=Depends(require_admin)):
    if table_name not in ADMIN_TABLES:
        raise HTTPException(400, "Invalid table")
    return sb.table(table_name).select("*").order("created_at", desc=True).limit(200).execute().data

@api.put("/admin/table/{table_name}/{record_id}")
async def admin_update_record(table_name: str, record_id: str, request: Request, user=Depends(require_admin)):
    if table_name not in ADMIN_TABLES:
        raise HTTPException(400, "Invalid table")
    data = await request.json()
    updates = {k: v for k, v in data.items() if k not in ["id", "created_at"]}
    sb.table(table_name).update(updates).eq("id", record_id).execute()
    log_activity(user["sub"], "admin_record_updated", table_name, record_id, updates)
    return {"success": True}

@api.delete("/admin/table/{table_name}/{record_id}")
def admin_delete_record(table_name: str, record_id: str, user=Depends(require_admin)):
    if table_name not in ADMIN_TABLES:
        raise HTTPException(400, "Invalid table")
    sb.table(table_name).delete().eq("id", record_id).execute()
    log_activity(user["sub"], "admin_record_deleted", table_name, record_id, {})
    return {"success": True}

# ---------- CLIENT PORTAL ----------

def generate_portal_token(client_id: str) -> str:
    return hashlib.sha256(f"{client_id}:{JWT_SECRET}:portal".encode()).hexdigest()[:24]

@api.get("/portal/link/{client_id}")
def get_portal_link(client_id: str, user=Depends(get_current_user)):
    token = generate_portal_token(client_id)
    return {"token": token, "client_id": client_id}

@api.get("/portal/{client_id}/{token}")
def get_portal_data(client_id: str, token: str):
    expected = generate_portal_token(client_id)
    if token != expected:
        raise HTTPException(403, "Invalid portal link")
    client = sb.table("clients").select("id, name, email, phone, company_name, onboarding_date, status, created_at").eq("id", client_id).execute()
    if not client.data:
        raise HTTPException(404, "Client not found")
    contracts = sb.table("contracts").select("id, title, status, created_at, signing_token").eq("client_id", client_id).order("created_at", desc=True).execute().data
    for c in contracts:
        sig = sb.table("signatures").select("signer_name, signed_at").eq("contract_id", c["id"]).execute()
        c["signature"] = sig.data[0] if sig.data else None
    payments = sb.table("payment_transactions").select("id, amount, currency, payment_status, created_at").eq("client_id", client_id).order("created_at", desc=True).execute().data
    return {"client": client.data[0], "contracts": contracts, "payments": payments}

# ---------- PDF EXPORT ----------

def _strip_html(html):
    text = re.sub(r'<br\s*/?>', '\n', html)
    text = re.sub(r'</(p|h[1-6]|div|li)>', '\n', text)
    text = re.sub(r'<[^>]+>', '', text)
    text = re.sub(r'&amp;', '&', text)
    text = re.sub(r'&lt;', '<', text)
    text = re.sub(r'&gt;', '>', text)
    text = re.sub(r'&nbsp;', ' ', text)
    text = re.sub(r'\n{3,}', '\n\n', text)
    return text.strip()

def _generate_contract_pdf(contract, signature=None):
    pdf = FPDF()
    pdf.add_page()
    pdf.set_auto_page_break(auto=True, margin=25)
    content_text = _strip_html(contract["content"])
    lines = content_text.split('\n')
    for line in lines:
        stripped = line.strip()
        if not stripped:
            pdf.ln(4)
            continue
        if stripped.startswith('SERVICE AGREEMENT') or stripped.startswith('1.') or stripped.startswith('2.') or stripped.startswith('3.') or stripped.startswith('4.') or stripped.startswith('5.') or stripped.startswith('6.'):
            pdf.set_font("Helvetica", "B", 14 if 'SERVICE AGREEMENT' in stripped else 12)
            pdf.multi_cell(0, 7, stripped)
            pdf.ln(2)
        elif stripped.startswith('Parties') or stripped.startswith('Scope') or stripped.startswith('Payment') or stripped.startswith('Term') or stripped.startswith('Confidentiality') or stripped.startswith('Governing') or stripped.startswith('Acceptance'):
            pdf.set_font("Helvetica", "B", 12)
            pdf.multi_cell(0, 7, stripped)
            pdf.ln(2)
        else:
            pdf.set_font("Helvetica", "", 10)
            pdf.multi_cell(0, 6, stripped)
            pdf.ln(1)
    if signature:
        pdf.ln(10)
        pdf.set_draw_color(200, 200, 200)
        pdf.line(10, pdf.get_y(), 200, pdf.get_y())
        pdf.ln(5)
        pdf.set_font("Helvetica", "B", 11)
        pdf.cell(0, 7, f"Signed by: {signature.get('signer_name', 'N/A')}", ln=True)
        pdf.set_font("Helvetica", "", 10)
        pdf.cell(0, 6, f"Date: {signature.get('signed_at', 'N/A')}", ln=True)
        if signature.get("signature_type") == "type":
            pdf.set_font("Courier", "I", 18)
            pdf.cell(0, 12, signature.get("signature_data", ""), ln=True)
        elif signature.get("signature_type") in ("draw", "upload"):
            sig_data = signature.get("signature_data", "")
            if sig_data.startswith("data:image"):
                try:
                    _, encoded = sig_data.split(",", 1)
                    img_bytes = b64lib.b64decode(encoded)
                    img_io = BytesIO(img_bytes)
                    y_pos = pdf.get_y()
                    pdf.image(img_io, x=10, y=y_pos, w=80)
                    pdf.ln(35)
                except Exception:
                    pdf.cell(0, 6, "[Signature Image]", ln=True)
    pdf.set_font("Helvetica", "I", 8)
    pdf.set_y(-20)
    pdf.cell(0, 5, f"Contract ID: {contract['id']} | Status: {contract['status'].upper()}", align="C")
    return bytes(pdf.output())

@api.get("/contracts/{contract_id}/pdf")
def export_contract_pdf(contract_id: str, user=Depends(get_current_user)):
    result = sb.table("contracts").select("*").eq("id", contract_id).execute()
    if not result.data:
        raise HTTPException(404, "Contract not found")
    sig = sb.table("signatures").select("*").eq("contract_id", contract_id).execute()
    pdf_bytes = _generate_contract_pdf(result.data[0], sig.data[0] if sig.data else None)
    return Response(content=pdf_bytes, media_type="application/pdf",
                    headers={"Content-Disposition": f'attachment; filename="contract-{contract_id[:8]}.pdf"'})

@api.get("/signing/{token}/pdf")
def export_signing_pdf(token: str):
    result = sb.table("contracts").select("*").eq("signing_token", token).execute()
    if not result.data:
        raise HTTPException(404, "Contract not found")
    contract = result.data[0]
    sig = sb.table("signatures").select("*").eq("contract_id", contract["id"]).execute()
    pdf_bytes = _generate_contract_pdf(contract, sig.data[0] if sig.data else None)
    return Response(content=pdf_bytes, media_type="application/pdf",
                    headers={"Content-Disposition": f'attachment; filename="contract-{contract["id"][:8]}.pdf"'})

# ---------- CONTRACT TEMPLATES ----------

@api.get("/templates")
def list_templates(user=Depends(get_current_user)):
    return sb.table("contract_templates").select("*").order("created_at", desc=True).execute().data

@api.post("/templates")
def create_template(data: TemplateCreate, user=Depends(get_current_user)):
    tid = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    tmpl = {
        "id": tid, "name": data.name, "description": data.description,
        "content": data.content, "created_by": user["sub"],
        "created_at": now, "updated_at": now
    }
    sb.table("contract_templates").insert(tmpl).execute()
    log_activity(user["sub"], "template_created", "template", tid, {"name": data.name})
    return tmpl

@api.get("/templates/{template_id}")
def get_template(template_id: str, user=Depends(get_current_user)):
    result = sb.table("contract_templates").select("*").eq("id", template_id).execute()
    if not result.data:
        raise HTTPException(404, "Template not found")
    return result.data[0]

@api.put("/templates/{template_id}")
def update_template(template_id: str, data: TemplateUpdate, user=Depends(get_current_user)):
    now = datetime.now(timezone.utc).isoformat()
    updates = {k: v for k, v in data.dict().items() if v is not None}
    updates["updated_at"] = now
    result = sb.table("contract_templates").update(updates).eq("id", template_id).execute()
    if not result.data:
        raise HTTPException(404, "Template not found")
    return result.data[0]

@api.delete("/templates/{template_id}")
def delete_template(template_id: str, user=Depends(get_current_user)):
    sb.table("contract_templates").delete().eq("id", template_id).execute()
    return {"ok": True}

# ---------- APP SETUP ----------

app.include_router(api)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)
