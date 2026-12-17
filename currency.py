"""
currency.py
-----------
Currency conversion logic with live exchange-rate fetching and a clearly
labelled fallback/demo mode.

IMPORTANT: Demo rates are NEVER presented as live rates.
"""

from datetime import datetime, timezone
from typing import Dict, Tuple, Optional
import requests

SUPPORTED_CURRENCIES = ["INR", "USD", "EUR", "GBP", "JPY"]

# Fallback/demo rates relative to USD (approximate, for offline/demo use only).
# These are used ONLY when the live API is unavailable and are clearly labelled.
DEMO_RATES_USD_BASE: Dict[str, float] = {
    "USD": 1.0,
    "INR": 83.0,
    "EUR": 0.92,
    "GBP": 0.79,
    "JPY": 149.0,
}

API_URL = "https://open.er-api.com/v6/latest/{base}"


def _to_number(value) -> Tuple[Optional[float], Optional[str]]:
    """Convert input to a positive float with validation."""
    if value is None or (isinstance(value, str) and value.strip() == ""):
        return None, "Please enter an amount."
    try:
        amount = float(value)
    except (TypeError, ValueError):
        return None, "Invalid amount. Please enter a numeric value."
    if amount < 0:
        return None, "Amount cannot be negative."
    return amount, None


def _validate_currency(code: str, label: str) -> Tuple[Optional[str], Optional[str]]:
    """Validate a currency code."""
    if not code or not isinstance(code, str):
        return None, f"Please select a {label} currency."
    code = code.strip().upper()
    if code not in SUPPORTED_CURRENCIES:
        return None, f"Unsupported currency '{code}'. Supported: {', '.join(SUPPORTED_CURRENCIES)}."
    return code, None


def fetch_live_rates(base: str) -> Tuple[Optional[Dict[str, float]], Optional[str], Optional[str]]:
    """
    Fetch live rates from the exchange-rate API.

    Returns: (rates_dict, last_updated_str, error)
    """
    try:
        response = requests.get(API_URL.format(base=base), timeout=6)
        response.raise_for_status()
        data = response.json()

        # open.er-api.com returns {"result": "success", "rates": {...}, "time_last_update_utc": "..."}
        if data.get("result") != "success":
            return None, None, "Live rate API returned an unsuccessful response."

        rates = data.get("rates")
        if not isinstance(rates, dict):
            return None, None, "Live rate API response was missing rates."

        # Extract only supported currencies
        filtered = {}
        for code in SUPPORTED_CURRENCIES:
            if code in rates and isinstance(rates[code], (int, float)):
                filtered[code] = float(rates[code])

        # Make sure base is present
        filtered[base] = 1.0

        if len(filtered) < 2:
            return None, None, "Live rate API did not return enough currency data."

        # Use API-provided update time when available
        updated = data.get("time_last_update_utc")
        if not updated:
            updated = datetime.now(timezone.utc).strftime("%a, %d %b %Y %H:%M:%S UTC")

        return filtered, updated, None

    except requests.exceptions.Timeout:
        return None, None, "Live rate request timed out."
    except requests.exceptions.RequestException:
        return None, None, "Could not reach the live exchange-rate service."
    except ValueError:
        return None, None, "Live rate API returned invalid data."


def get_demo_rates(base: str) -> Dict[str, float]:
    """
    Build demo rates relative to the requested base using DEMO_RATES_USD_BASE.
    This is only used in fallback/demo mode.
    """
    # Convert via USD base: rate(base->target) = rate(usd->target) / rate(usd->base)
    base_in_usd = DEMO_RATES_USD_BASE.get(base, 1.0)
    rates = {}
    for code, usd_rate in DEMO_RATES_USD_BASE.items():
        rates[code] = usd_rate / base_in_usd
    return rates


def convert_currency(amount, from_currency: str, to_currency: str) -> dict:
    """
    Convert an amount from one currency to another.

    Returns a dict with:
      - success: bool
      - result: converted amount (float) or None
      - rate: exchange rate (float) or None
      - error: error message or None
      - mode: "live" or "demo"
      - source: description of rate source
      - last_updated: timestamp string
      - from_currency, to_currency, amount
    """
    amt, err = _to_number(amount)
    if err:
        return {"success": False, "error": err}

    from_code, err = _validate_currency(from_currency, "source")
    if err:
        return {"success": False, "error": err}

    to_code, err = _validate_currency(to_currency, "target")
    if err:
        return {"success": False, "error": err}

    # Try live rates first
    rates, last_updated, live_error = fetch_live_rates(from_code)

    if rates and to_code in rates:
        rate = rates[to_code]
        converted = amt * rate
        return {
            "success": True,
            "result": round(converted, 4),
            "rate": round(rate, 6),
            "error": None,
            "mode": "live",
            "source": "Live rates from open.er-api.com",
            "last_updated": last_updated,
            "from_currency": from_code,
            "to_currency": to_code,
            "amount": amt,
        }

    # Fallback to demo mode (clearly labelled)
    demo_rates = get_demo_rates(from_code)
    rate = demo_rates.get(to_code)
    if rate is None:
        return {
            "success": False,
            "error": "Unable to convert currency. Please try again.",
        }

    converted = amt * rate
    now_str = datetime.now().strftime("%d %b %Y %H:%M:%S (local)")
    return {
        "success": True,
        "result": round(converted, 4),
        "rate": round(rate, 6),
        "error": None,
        "mode": "demo",
        "source": "Demo/fallback rates (offline). Not live market rates.",
        "last_updated": now_str,
        "from_currency": from_code,
        "to_currency": to_code,
        "amount": amt,
        "live_error": live_error,
    }
