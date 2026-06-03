# Hotspot Business App — Tanzania

A WiFi hotspot management application tailored for Tanzanian businesses.

## Features

- **Hotspot Management** — Create, activate, and monitor WiFi access points
- **User Management** — Register customers with Tanzanian phone numbers (+255…)
- **Session Tracking** — Track connections, duration, and data usage per client
- **Billing** — Plans priced in TZS with M-Pesa, Tigo Pesa, and Airtel Money support
- **Voucher System** — Generate and redeem access-code vouchers
- **Analytics** — Revenue reports, top hotspots, and per-hotspot session stats

## Project Structure

```
hotspot_app/
├── models/        # Data models (Hotspot, User, Session, Plan, Voucher, Payment)
├── services/      # Business logic (CRUD, billing, voucher auth, analytics)
└── utils/         # Helpers (TZS formatting, EAT timezone, TZ phone validation)
tests/
├── test_models/
├── test_services/
└── test_utils/
```

## Quick Start

```bash
# Install dev dependencies
pip install -e ".[dev]"

# Run tests
pytest

# Run tests with coverage
pytest --cov=hotspot_app --cov-report=term-missing
```

## Localisation

| Feature | Detail |
|---------|--------|
| Currency | TZS (Tanzanian Shilling) |
| Phone format | +255XXXXXXXXX |
| Timezone | EAT (UTC+3) |
| Mobile money | M-Pesa, Tigo Pesa, Airtel Money |
