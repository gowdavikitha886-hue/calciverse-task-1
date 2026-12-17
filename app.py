"""
app.py
------
Flask application for the Interactive Calculator & Unit Converter.
Provides pages and JSON API endpoints for calculations, conversions,
currency conversion, and history management.
"""

from datetime import datetime
from flask import Flask, render_template, request, jsonify

from calculator import calculate
from converter import convert_unit
from currency import convert_currency, SUPPORTED_CURRENCIES

app = Flask(__name__)
app.config["SECRET_KEY"] = "interncircle-calculator-demo"

# In-memory history store (list of dicts). Newest items first.
# Each item: {id, category, description, result, timestamp}
history = []
_next_history_id = 1
MAX_HISTORY = 50


def _add_history(category: str, description: str, result: str) -> dict:
    """Add an entry to the in-memory history list."""
    global _next_history_id
    entry = {
        "id": _next_history_id,
        "category": category,
        "description": description,
        "result": result,
        "timestamp": datetime.now().strftime("%d %b %Y, %I:%M %p"),
    }
    _next_history_id += 1
    history.insert(0, entry)
    # Keep history bounded
    if len(history) > MAX_HISTORY:
        del history[MAX_HISTORY:]
    return entry


def _format_number(value: float) -> str:
    """Format a number nicely (remove trailing zeros where sensible)."""
    if value is None:
        return ""
    # Avoid scientific notation for common ranges; show up to 6 decimals
    formatted = f"{value:,.6f}".rstrip("0").rstrip(".")
    return formatted


# -------------------- Page Routes --------------------

@app.route("/")
def index():
    """Dashboard page."""
    return render_template(
        "index.html",
        active_page="dashboard",
        recent_history=history[:5],
        history_count=len(history),
    )


@app.route("/calculator")
def calculator_page():
    """Basic calculator page."""
    return render_template("calculator.html", active_page="calculator")


@app.route("/unit-converter")
def unit_converter_page():
    """Unit converter page."""
    return render_template("unit_converter.html", active_page="unit")


@app.route("/currency-converter")
def currency_converter_page():
    """Currency converter page."""
    return render_template(
        "currency_converter.html",
        active_page="currency",
        currencies=SUPPORTED_CURRENCIES,
    )


@app.route("/history")
def history_page():
    """History page."""
    return render_template("history.html", active_page="history", history=history)


@app.route("/about")
def about_page():
    """About page (renders within index template style via a simple page)."""
    return render_template("about.html", active_page="about")


# -------------------- API Routes --------------------

@app.route("/api/calculate", methods=["POST"])
def api_calculate():
    """Perform a basic arithmetic calculation."""
    data = request.get_json(silent=True) or {}
    a = data.get("a", "")
    b = data.get("b", "")
    operation = data.get("operation", "")

    result, error = calculate(operation, a, b)
    if error:
        return jsonify({"success": False, "error": error}), 400

    op_symbols = {
        "add": "+", "+": "+", "addition": "+",
        "subtract": "-", "-": "-", "subtraction": "-",
        "multiply": "×", "*": "×", "x": "×", "multiplication": "×",
        "divide": "÷", "/": "÷", "division": "÷",
    }
    symbol = op_symbols.get(str(operation).lower(), str(operation))
    formatted = _format_number(result)
    description = f"{a} {symbol} {b}"
    entry = _add_history("Calculator", description, formatted)

    return jsonify({
        "success": True,
        "result": result,
        "formatted": formatted,
        "description": description,
        "entry": entry,
    })


@app.route("/api/convert-unit", methods=["POST"])
def api_convert_unit():
    """Perform a unit conversion."""
    data = request.get_json(silent=True) or {}
    conversion_type = data.get("conversion_type", "")
    value = data.get("value", "")

    result, error, unit = convert_unit(conversion_type, value)
    if error:
        return jsonify({"success": False, "error": error}), 400

    labels = {
        "km_to_miles": ("km", "miles"),
        "miles_to_km": ("miles", "km"),
        "c_to_f": ("°C", "°F"),
        "f_to_c": ("°F", "°C"),
    }
    from_label, to_label = labels.get(conversion_type, ("", unit))
    formatted = _format_number(result)
    description = f"{value} {from_label} → {to_label}"
    entry = _add_history("Unit Conversion", description, f"{formatted} {unit}")

    return jsonify({
        "success": True,
        "result": result,
        "formatted": formatted,
        "unit": unit,
        "description": description,
        "entry": entry,
    })


@app.route("/api/convert-currency", methods=["POST"])
def api_convert_currency():
    """Perform a currency conversion."""
    data = request.get_json(silent=True) or {}
    amount = data.get("amount", "")
    from_currency = data.get("from_currency", "")
    to_currency = data.get("to_currency", "")

    result = convert_currency(amount, from_currency, to_currency)
    if not result.get("success"):
        return jsonify({"success": False, "error": result.get("error", "Conversion failed.")}), 400

    formatted = _format_number(result["result"])
    description = f"{result['amount']} {result['from_currency']} → {result['to_currency']}"
    entry = _add_history("Currency", description, f"{formatted} {result['to_currency']}")

    return jsonify({
        "success": True,
        "result": result["result"],
        "formatted": formatted,
        "rate": result["rate"],
        "mode": result["mode"],
        "source": result["source"],
        "last_updated": result["last_updated"],
        "from_currency": result["from_currency"],
        "to_currency": result["to_currency"],
        "amount": result["amount"],
        "description": description,
        "entry": entry,
    })


@app.route("/api/history", methods=["GET"])
def api_history():
    """Return calculation history."""
    return jsonify({"success": True, "history": history})


@app.route("/api/history/clear", methods=["POST"])
def api_history_clear():
    """Clear all calculation history."""
    history.clear()
    return jsonify({"success": True, "message": "History cleared."})


@app.route("/api/history/<int:entry_id>", methods=["DELETE"])
def api_history_delete(entry_id: int):
    """Delete a single history entry."""
    global history
    before = len(history)
    history = [item for item in history if item.get("id") != entry_id]
    if len(history) == before:
        return jsonify({"success": False, "error": "History entry not found."}), 404
    return jsonify({"success": True, "message": "Entry deleted."})


# -------------------- Entry Point --------------------

if __name__ == "__main__":
    # debug=True is helpful for local development
    app.run(host="127.0.0.1", port=5000, debug=True)
