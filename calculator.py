"""
calculator.py
--------------
Beginner-friendly arithmetic calculation functions.
Each function validates inputs and returns a clear result or error message.
"""

from typing import Tuple, Optional


def _to_number(value) -> Tuple[Optional[float], Optional[str]]:
    """Convert input to a float with friendly validation.

    Uses a while loop to retry parsing after simple cleanup (e.g. commas/spaces),
    demonstrating repeated input validation.
    """
    raw = value
    attempts = 0

    # while loop for repeated input validation / cleanup attempts
    while attempts < 2:
        attempts += 1

        if raw is None or (isinstance(raw, str) and raw.strip() == ""):
            return None, "Please enter both numbers."

        try:
            # Accept ints/floats/strings that represent numbers
            number = float(raw)
            return number, None
        except (TypeError, ValueError):
            # On first failure, try to clean common formatting and validate again
            if isinstance(raw, str) and attempts == 1:
                cleaned = raw.strip().replace(",", "")
                raw = cleaned
                continue
            return None, "Invalid input. Please enter numeric values only."

    return None, "Invalid input. Please enter numeric values only."


def add(a, b) -> Tuple[Optional[float], Optional[str]]:
    """Return the sum of two numbers."""
    num_a, err = _to_number(a)
    if err:
        return None, err
    num_b, err = _to_number(b)
    if err:
        return None, err
    return num_a + num_b, None


def subtract(a, b) -> Tuple[Optional[float], Optional[str]]:
    """Return the difference of two numbers (a - b)."""
    num_a, err = _to_number(a)
    if err:
        return None, err
    num_b, err = _to_number(b)
    if err:
        return None, err
    return num_a - num_b, None


def multiply(a, b) -> Tuple[Optional[float], Optional[str]]:
    """Return the product of two numbers."""
    num_a, err = _to_number(a)
    if err:
        return None, err
    num_b, err = _to_number(b)
    if err:
        return None, err
    return num_a * num_b, None


def divide(a, b) -> Tuple[Optional[float], Optional[str]]:
    """Return the quotient of two numbers (a / b). Handles division by zero."""
    num_a, err = _to_number(a)
    if err:
        return None, err
    num_b, err = _to_number(b)
    if err:
        return None, err
    if num_b == 0:
        return None, "Cannot divide by zero. Please enter a non-zero second number."
    return num_a / num_b, None


def calculate(operation: str, a, b) -> Tuple[Optional[float], Optional[str]]:
    """
    Perform the selected arithmetic operation.

    Supported operations: add, subtract, multiply, divide
    (also accepts +, -, *, /)
    """
    if not operation:
        return None, "Please select an operation."

    op = operation.strip().lower()

    # if/elif/else for operation selection (as required)
    if op in ("add", "+", "addition"):
        return add(a, b)
    elif op in ("subtract", "-", "subtraction"):
        return subtract(a, b)
    elif op in ("multiply", "*", "x", "multiplication"):
        return multiply(a, b)
    elif op in ("divide", "/", "division"):
        return divide(a, b)
    else:
        return None, f"Unknown operation '{operation}'. Please choose a valid operation."
