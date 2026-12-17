# Interactive Calculator & Unit Converter (CalcVerse)

A modern, beginner-friendly **Python + Flask** mini project that combines:
- a basic arithmetic calculator,
- a unit converter (distance & temperature),
- a currency converter (with live-rate support and safe fallback mode),
- and a calculation history dashboard.

This project is designed as a college mini-project to demonstrate Python fundamentals with a clean, professional UI.

---

## Features

### 1. Basic Calculator
- Addition, subtraction, multiplication, division
- Two-number input fields
- Operation selection buttons
- Clear result display
- Division-by-zero handling
- Input validation for empty/invalid values
- Friendly error messages
- Copy result to clipboard

### 2. Unit Converter
- **Distance:** Kilometers ↔ Miles
- **Temperature:** Celsius ↔ Fahrenheit
- Conversion type dropdown
- Swap conversion direction
- Reset/clear button
- Input validation (including negative distance and below-absolute-zero checks)

**Formulas used**
- Miles = Kilometers × 0.621371
- Fahrenheit = (Celsius × 9/5) + 32

### 3. Currency Converter
- Supported currencies: **INR, USD, EUR, GBP, JPY**
- Amount input + From/To dropdowns
- Swap currencies button
- Shows converted amount, exchange rate, and last updated time
- Uses a live exchange-rate API when internet is available
- If the API is unavailable, uses a **clearly labelled demo/fallback rate mode**
- Demo rates are **never** shown as live rates

### 4. Calculation History
- Stores recent calculations/conversions in the running app session
- Shows category, expression, result, date & time
- Reuse previous entries
- Delete a single entry
- Clear all history

### 5. UI/UX
- Modern dashboard layout with sidebar navigation
- Purple/blue accent theme with glassmorphism styling
- Responsive design (desktop/tablet/mobile)
- Light/Dark mode toggle
- Toast notifications
- Smooth hover effects and clean typography
- Font Awesome icons

---

## Python Concepts Demonstrated

This project demonstrates core Python fundamentals:
- **Variables** (storing inputs, results, rates, history entries)
- **Functions** (separate functions for arithmetic, conversions, currency logic)
- **Conditional statements** (`if/elif/else` for operation and conversion selection)
- **Loops** (`while` loops for repeated input validation/cleanup attempts)
- **Exception handling** (`try/except` for invalid input and API/network errors)
- **Input validation** (empty values, invalid numbers, negative values, divide-by-zero)
- **Modular code** (separate Python modules: `calculator.py`, `converter.py`, `currency.py`)
- **Flask web development** (routes, templates, JSON APIs)

---

## Project Structure

```text
interactive-calculator/
│
├── app.py                 # Flask app, routes, API endpoints
├── calculator.py          # Arithmetic functions (+, -, *, /)
├── converter.py           # Distance & temperature conversion functions
├── currency.py            # Currency conversion (live API + labelled fallback)
├── requirements.txt       # Python dependencies
│
├── templates/             # HTML templates (Jinja2)
│   ├── base.html
│   ├── index.html
│   ├── calculator.html
│   ├── unit_converter.html
│   ├── currency_converter.html
│   ├── history.html
│   └── about.html
│
├── static/
│   ├── css/
│   │   └── style.css      # Main UI styles
│   ├── js/
│   │   └── script.js      # Frontend logic and API calls
│   └── images/
│
└── README.md
```

---

## Requirements

- Python 3.9+ (recommended)
- pip (Python package manager)
- Internet connection (optional, for live currency rates)

### Python dependencies
- Flask
- requests

(See `requirements.txt`)

---

## Installation & Run (Windows PowerShell)

1. Open PowerShell and go to the project folder:
   ```powershell
   cd "C:\Users\gowda\OneDrive\Documents\interncircle task 1\interactive-calculator"
   ```

2. (Optional but recommended) Create and activate a virtual environment:
   ```powershell
   python -m venv venv
   .\venv\Scripts\Activate.ps1
   ```

3. Install dependencies:
   ```powershell
   pip install -r requirements.txt
   ```

4. Run the Flask app:
   ```powershell
   python app.py
   ```

5. Open the app in your browser:
   - http://127.0.0.1:5000

---

## Installation & Run (Command Prompt / macOS / Linux)

```bash
cd interactive-calculator
python -m venv venv
# Windows CMD: venv\Scripts\activate
# macOS/Linux: source venv/bin/activate
pip install -r requirements.txt
python app.py
```

Then open: `http://127.0.0.1:5000`

---

## How to Test Every Feature

### Basic Calculator (`/calculator`)
1. Enter two numbers (e.g., `25` and `10`)
2. Select an operation (+, -, ×, ÷)
3. Click **Calculate**
4. Verify the result is correct
5. Test division by zero (e.g., `10 ÷ 0`) → should show a friendly error
6. Test invalid/empty input → should show validation message
7. Click **Copy result** and **Clear**

### Unit Converter (`/unit-converter`)
1. Select `Kilometers → Miles`, enter `10`, click **Convert** (expect `6.21371` miles approx.)
2. Click **Swap direction** and convert back
3. Select `Celsius → Fahrenheit`, enter `0` (expect `32°F`)
4. Select `Fahrenheit → Celsius`, enter `212` (expect `100°C`)
5. Try invalid input (empty / text) and negative distance
6. Try below absolute zero (e.g., `-300` °C) → should show validation error

### Currency Converter (`/currency-converter`)
1. Enter an amount (e.g., `1000`)
2. Choose `INR` to `USD` and click **Convert**
3. Confirm the result, exchange rate, source, and last-updated time are shown
4. Click **Swap** and convert back
5. Test invalid/empty/negative amounts
6. If offline or API unavailable, confirm the app shows **Demo/fallback rate** mode (clearly labelled)

### History (`/history`)
1. Perform a few calculations/conversions
2. Open **Calculation History**
3. Confirm entries show category, description, result, and timestamp
4. Use **Filter** to filter by type
5. Click **Reuse** on an entry (loads values into the relevant tool)
6. Delete a single entry
7. Click **Clear history**

### UI Features
- Toggle light/dark mode from the top bar
- Resize window to test responsive layout (mobile/tablet/desktop)
- Test sidebar navigation on mobile
- Confirm toast notifications appear for success/errors

---

## Notes

- History is stored **in memory** for the current running session (simple and beginner-friendly for a mini project). Restarting the Flask server clears history.
- Currency rates are fetched from `open.er-api.com` when available. If the request fails, the app uses a clearly labelled fallback/demo rate mode.

---

## Author / Academic Use

This project is suitable for:
- Python mini-project submission
- Flask basics demonstration
- Frontend + backend integration practice
- UI/UX design practice for students
