"""FastAPI web application for the Hotspot Business App."""

from __future__ import annotations

import hashlib
import secrets
from pathlib import Path
from typing import Optional

from fastapi import FastAPI, Request, Form, HTTPException, Depends, Cookie
from fastapi.responses import HTMLResponse, RedirectResponse
from fastapi.templating import Jinja2Templates
from starlette.middleware.base import BaseHTTPMiddleware

from hotspot_app.models.plan import Plan, PlanDuration
from hotspot_app.models.payment import PaymentMethod
from hotspot_app.services.hotspot_service import HotspotService
from hotspot_app.services.user_service import UserService
from hotspot_app.services.session_service import SessionService
from hotspot_app.services.billing_service import BillingService
from hotspot_app.services.voucher_service import VoucherService
from hotspot_app.services.analytics_service import AnalyticsService

app = FastAPI(title="Hotspot Business App — Tanzania")

TEMPLATE_DIR = Path(__file__).parent / "templates"
templates = Jinja2Templates(directory=str(TEMPLATE_DIR))

# ── In-memory service instances ──────────────────────────────────────
hotspot_svc = HotspotService()
user_svc = UserService()
session_svc = SessionService()
billing_svc = BillingService()
voucher_svc = VoucherService()
analytics_svc = AnalyticsService()


# ── Authentication ───────────────────────────────────────────────────

ADMIN_USERS = {
    "admin": hashlib.sha256("hotspot2024".encode()).hexdigest(),
    "manager": hashlib.sha256("tanzania".encode()).hexdigest(),
}

_active_tokens: dict[str, str] = {}  # token -> username

PUBLIC_PATHS = {"/login", "/docs", "/openapi.json"}


class AuthMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        path = request.url.path
        if path in PUBLIC_PATHS or path.startswith("/docs") or path.startswith("/openapi"):
            return await call_next(request)
        token = request.cookies.get("session_token")
        if not token or token not in _active_tokens:
            return RedirectResponse("/login", status_code=303)
        request.state.username = _active_tokens[token]
        return await call_next(request)


app.add_middleware(AuthMiddleware)


@app.get("/login", response_class=HTMLResponse)
async def login_page(request: Request, error: str = ""):
    return templates.TemplateResponse(request, "login.html", context={"error": error})


@app.post("/login")
async def login_submit(
    username: str = Form(...),
    password: str = Form(...),
):
    pw_hash = hashlib.sha256(password.encode()).hexdigest()
    if username not in ADMIN_USERS or ADMIN_USERS[username] != pw_hash:
        return RedirectResponse("/login?error=Invalid+credentials", status_code=303)
    token = secrets.token_urlsafe(32)
    _active_tokens[token] = username
    response = RedirectResponse("/", status_code=303)
    response.set_cookie("session_token", token, httponly=True, max_age=86400)
    return response


@app.post("/logout")
async def logout(request: Request):
    token = request.cookies.get("session_token")
    if token and token in _active_tokens:
        del _active_tokens[token]
    response = RedirectResponse("/login", status_code=303)
    response.delete_cookie("session_token")
    return response


# ── Seed demo data ──────────────────────────────────────────────────
def _seed() -> None:
    if hotspot_svc.list_all():
        return
    h1 = hotspot_svc.create("Kariakoo Cafe", "Dar es Salaam", "owner1", ssid="Kariakoo_WiFi")
    h2 = hotspot_svc.create("Arusha Hub", "Arusha", "owner1", ssid="Arusha_Hub")
    hotspot_svc.activate(h1.id)
    hotspot_svc.activate(h2.id)

    p1 = Plan(name="1 Hour", price_tzs=1000, duration=PlanDuration.HOURLY, data_limit_mb=512, speed_mbps=5.0, description="1 hour browsing")
    p2 = Plan(name="Daily 2GB", price_tzs=3000, duration=PlanDuration.DAILY, data_limit_mb=2048, speed_mbps=10.0, description="Full day access")
    p3 = Plan(name="Weekly 10GB", price_tzs=15000, duration=PlanDuration.WEEKLY, data_limit_mb=10240, speed_mbps=20.0, description="Weekly unlimited")
    p4 = Plan(name="Monthly 50GB", price_tzs=50000, duration=PlanDuration.MONTHLY, data_limit_mb=51200, speed_mbps=50.0, description="Business monthly")
    for p in [p1, p2, p3, p4]:
        billing_svc.add_plan(p)

    u1 = user_svc.register("Juma Ally", "+255712345678")
    u2 = user_svc.register("Amina Hassan", "+255754321098")
    u3 = user_svc.register("Baraka Mwita", "+255622334455")

    voucher_svc.generate(p1.id, h1.id, count=5)
    voucher_svc.generate(p2.id, h2.id, count=3)

    s1 = session_svc.start(u1.id, h1.id, p1.id, mac_address="AA:BB:CC:DD:EE:01")
    session_svc.record_usage(s1.id, 128.5)
    s2 = session_svc.start(u2.id, h1.id, p2.id, mac_address="AA:BB:CC:DD:EE:02")
    session_svc.record_usage(s2.id, 450.0)
    s3 = session_svc.start(u3.id, h2.id, p1.id, mac_address="AA:BB:CC:DD:EE:03")
    session_svc.record_usage(s3.id, 200.0)
    session_svc.end(s3.id)

    pay1 = billing_svc.initiate_payment(u1.id, p1.id, PaymentMethod.MPESA)
    billing_svc.complete_payment(pay1.id, "MPESA-REF-001")
    pay2 = billing_svc.initiate_payment(u2.id, p2.id, PaymentMethod.TIGO_PESA)
    billing_svc.complete_payment(pay2.id, "TIGO-REF-002")
    pay3 = billing_svc.initiate_payment(u3.id, p1.id, PaymentMethod.AIRTEL_MONEY)
    billing_svc.complete_payment(pay3.id, "AIRTEL-REF-003")


_seed()


# ── Dashboard ────────────────────────────────────────────────────────

@app.get("/", response_class=HTMLResponse)
async def dashboard(request: Request):
    hotspots = hotspot_svc.list_all()
    users = user_svc.list_all()
    plans = billing_svc.list_plans(active_only=False)
    all_sessions = []
    for h in hotspots:
        all_sessions.extend(session_svc.sessions_for_hotspot(h.id))
    all_payments = []
    for u in users:
        all_payments.extend(billing_svc.payments_for_user(u.id))

    stats = analytics_svc.hotspot_stats(all_sessions)
    revenue = analytics_svc.revenue_report(all_payments)

    hotspot_map = {h.id: h for h in hotspots}
    return templates.TemplateResponse(request, "dashboard.html", context={
        "hotspots": hotspots,
        "users": users,
        "plans": plans,
        "stats": stats,
        "revenue": revenue,
        "total_sessions": len(all_sessions),
        "active_sessions": sum(1 for s in all_sessions if s.is_active),
        "hotspot_map": hotspot_map,
        "username": getattr(request.state, "username", ""),
    })


# ── Hotspots ─────────────────────────────────────────────────────────

@app.get("/hotspots", response_class=HTMLResponse)
async def hotspots_page(request: Request):
    return templates.TemplateResponse(request, "hotspots.html", context={
        "hotspots": hotspot_svc.list_all(),
        "username": getattr(request.state, "username", ""),
    })


@app.post("/hotspots/create")
async def create_hotspot(
    name: str = Form(...),
    location: str = Form(...),
    ssid: str = Form(""),
    max_clients: int = Form(50),
):
    hotspot_svc.create(name, location, "owner1", ssid=ssid, max_clients=max_clients)
    return RedirectResponse("/hotspots", status_code=303)


@app.post("/hotspots/{hotspot_id}/activate")
async def activate_hotspot(hotspot_id: str):
    hotspot_svc.activate(hotspot_id)
    return RedirectResponse("/hotspots", status_code=303)


@app.post("/hotspots/{hotspot_id}/deactivate")
async def deactivate_hotspot(hotspot_id: str):
    hotspot_svc.deactivate(hotspot_id)
    return RedirectResponse("/hotspots", status_code=303)


@app.post("/hotspots/{hotspot_id}/delete")
async def delete_hotspot(hotspot_id: str):
    hotspot_svc.delete(hotspot_id)
    return RedirectResponse("/hotspots", status_code=303)


# ── Users ────────────────────────────────────────────────────────────

@app.get("/users", response_class=HTMLResponse)
async def users_page(request: Request):
    return templates.TemplateResponse(request, "users.html", context={
        "users": user_svc.list_all(),
        "username": getattr(request.state, "username", ""),
    })


@app.post("/users/register")
async def register_user(
    name: str = Form(...),
    phone: str = Form(...),
    email: str = Form(""),
):
    try:
        user_svc.register(name, phone, email=email or None)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    return RedirectResponse("/users", status_code=303)


@app.post("/users/{user_id}/deactivate")
async def deactivate_user(user_id: str):
    user_svc.deactivate(user_id)
    return RedirectResponse("/users", status_code=303)


@app.post("/users/{user_id}/activate")
async def activate_user(user_id: str):
    user_svc.activate(user_id)
    return RedirectResponse("/users", status_code=303)


# ── Plans ────────────────────────────────────────────────────────────

@app.get("/plans", response_class=HTMLResponse)
async def plans_page(request: Request):
    return templates.TemplateResponse(request, "plans.html", context={
        "plans": billing_svc.list_plans(active_only=False),
        "username": getattr(request.state, "username", ""),
    })


@app.post("/plans/create")
async def create_plan(
    name: str = Form(...),
    price_tzs: int = Form(...),
    duration: str = Form(...),
    data_limit_mb: float = Form(...),
    speed_mbps: float = Form(...),
    description: str = Form(""),
):
    try:
        plan = Plan(
            name=name,
            price_tzs=price_tzs,
            duration=PlanDuration(duration),
            data_limit_mb=data_limit_mb,
            speed_mbps=speed_mbps,
            description=description,
        )
        billing_svc.add_plan(plan)
    except (ValueError, KeyError) as e:
        raise HTTPException(status_code=400, detail=str(e))
    return RedirectResponse("/plans", status_code=303)


# ── Sessions ─────────────────────────────────────────────────────────

@app.get("/sessions", response_class=HTMLResponse)
async def sessions_page(request: Request):
    hotspots = hotspot_svc.list_all()
    all_sessions = []
    for h in hotspots:
        all_sessions.extend(session_svc.sessions_for_hotspot(h.id))
    all_sessions.sort(key=lambda s: s.started_at, reverse=True)

    user_map = {u.id: u for u in user_svc.list_all()}
    hotspot_map = {h.id: h for h in hotspots}
    plan_map = {p.id: p for p in billing_svc.list_plans(active_only=False)}

    return templates.TemplateResponse(request, "sessions.html", context={
        "sessions": all_sessions,
        "user_map": user_map,
        "hotspot_map": hotspot_map,
        "plan_map": plan_map,
        "users": user_svc.list_all(),
        "hotspots": hotspots,
        "plans": billing_svc.list_plans(active_only=True),
        "active_count": sum(1 for s in all_sessions if s.is_active),
        "username": getattr(request.state, "username", ""),
    })


@app.post("/sessions/start")
async def start_session(
    user_id: str = Form(...),
    hotspot_id: str = Form(...),
    plan_id: str = Form(...),
    mac_address: str = Form(""),
):
    try:
        session_svc.start(user_id, hotspot_id, plan_id, mac_address=mac_address)
    except (ValueError, KeyError) as e:
        raise HTTPException(status_code=400, detail=str(e))
    return RedirectResponse("/sessions", status_code=303)


@app.post("/sessions/{session_id}/end")
async def end_session(session_id: str):
    try:
        session_svc.end(session_id)
    except (ValueError, KeyError) as e:
        raise HTTPException(status_code=400, detail=str(e))
    return RedirectResponse("/sessions", status_code=303)


@app.post("/sessions/{session_id}/expire")
async def expire_session(session_id: str):
    try:
        session_svc.expire(session_id)
    except (ValueError, KeyError) as e:
        raise HTTPException(status_code=400, detail=str(e))
    return RedirectResponse("/sessions", status_code=303)


@app.post("/sessions/{session_id}/usage")
async def record_usage(session_id: str, mb: float = Form(...)):
    try:
        session_svc.record_usage(session_id, mb)
    except (ValueError, KeyError) as e:
        raise HTTPException(status_code=400, detail=str(e))
    return RedirectResponse("/sessions", status_code=303)


# ── Vouchers ─────────────────────────────────────────────────────────

@app.get("/vouchers", response_class=HTMLResponse)
async def vouchers_page(request: Request):
    hotspots = hotspot_svc.list_all()
    all_vouchers = []
    for h in hotspots:
        all_vouchers.extend(voucher_svc.list_by_hotspot(h.id))
    plans = {p.id: p for p in billing_svc.list_plans(active_only=False)}
    hotspot_map = {h.id: h for h in hotspots}
    return templates.TemplateResponse(request, "vouchers.html", context={
        "vouchers": all_vouchers,
        "plans": plans,
        "hotspots": hotspots,
        "hotspot_map": hotspot_map,
        "plans_list": billing_svc.list_plans(active_only=True),
        "username": getattr(request.state, "username", ""),
    })


@app.post("/vouchers/generate")
async def generate_vouchers(
    plan_id: str = Form(...),
    hotspot_id: str = Form(...),
    count: int = Form(1),
):
    voucher_svc.generate(plan_id, hotspot_id, count=count)
    return RedirectResponse("/vouchers", status_code=303)


@app.post("/vouchers/{code}/redeem")
async def redeem_voucher(code: str, user_id: str = Form(...)):
    try:
        voucher_svc.redeem(code, user_id)
    except (KeyError, ValueError) as e:
        raise HTTPException(status_code=400, detail=str(e))
    return RedirectResponse("/vouchers", status_code=303)


# ── Payments ─────────────────────────────────────────────────────────

@app.get("/payments", response_class=HTMLResponse)
async def payments_page(request: Request):
    users = user_svc.list_all()
    all_payments = []
    for u in users:
        all_payments.extend(billing_svc.payments_for_user(u.id))
    user_map = {u.id: u for u in users}
    plan_map = {p.id: p for p in billing_svc.list_plans(active_only=False)}
    return templates.TemplateResponse(request, "payments.html", context={
        "payments": all_payments,
        "user_map": user_map,
        "plan_map": plan_map,
        "revenue": billing_svc.total_revenue_tzs(),
        "username": getattr(request.state, "username", ""),
    })
