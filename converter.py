"""
converter.py
------------
Unit conversion functions for distance and temperature.
Includes input validation and clear return values.
"""

from typing import Tuple, Optional


def _to_number(value) -> Tuple[Optional[float], Optional[str]]:
    """Convert input to float with validation.

    Uses a while loop to retry parsing after simple cleanup, demonstrating
    repeated input validation.
    """
    raw = value
    attempts = 0

    while attempts < 2:
        attempts += 1
        if raw is None or (isinstance(raw, str) and raw.strip() == ""):
            return None, "Please enter a value to convert."
        try:
            return float(raw), None
        except (TypeError, ValueError):
            if isinstance(raw, str) and attempts == 1:
                raw = raw.strip().replace(",", "")
                continue
            return None, "Invalid input. Please enter a numeric value."

    return None, "Invalid input. Please enter a numeric value."


def km_to_miles(kilometers) -> Tuple[Optional[float], Optional[str]]:
    """Convert kilometers to miles. Formula: miles = km * 0.621371"""
    km, err = _to_number(kilometers)
    if err:
        return None, err
    if km < 0:
        return None, "Distance cannot be negative."
    miles = km * 0.621371
    return miles, None


def miles_to_km(miles) -> Tuple[Optional[float], Optional[str]]:
    """Convert miles to kilometers. Formula: km = miles / 0.621371"""
    mi, err = _to_number(miles)
    if err:
        return None, err
    if mi < 0:
        return None, "Distance cannot be negative."
    km = mi / 0.621371
    return km, None


def celsius_to_fahrenheit(celsius) -> Tuple[Optional[float], Optional[str]]:
    """Convert Celsius to Fahrenheit. Formula: F = (C * 9/5) + 32"""
    c, err = _to_number(celsius)
    if err:
        return None, err
    # Absolute zero check (-273.15 C)
    if c < -273.15:
        return None, "Temperature cannot be below absolute zero (-273.15°C)."
    fahrenheit = (c * 9 / 5) + 32
    return fahrenheit, None


def fahrenheit_to_celsius(fahrenheit) -> Tuple[Optional[float], Optional[str]]:
    """Convert Fahrenheit to Celsius. Formula: C = (F - 32) * 5/9"""
    f, err = _to_number(fahrenheit)
    if err:
        return None, err
    if f < -459.67:
        return None, "Temperature cannot be below absolute zero (-459.67°F)."
    celsius = (f - 32) * 5 / 9
    return celsius, None


def convert_unit(conversion_type: str, value) -> Tuple[Optional[float], Optional[str], str]:
    """
    Perform a unit conversion based on the selected type.

    Returns: (result, error, unit_label)
    """
    if not conversion_type:
        return None, "Please select a conversion type.", ""

    conv = conversion_type.strip().lower()

    # if/elif/else for conversion selection
    if conv == "km_to_miles":
        result, err = km_to_miles(value)
        return result, err, "miles"
    elif conv == "miles_to_km":
        result, err = miles_to_km(value)
        return result, err, "km"
    elif conv == "c_to_f":
        result, err = celsius_to_fahrenheit(value)
        return result, err, "°F"
    elif conv == "f_to_c":
        result, err = fahrenheit_to_celsius(value)
        return result, err, "°C"
    else:
        return None, f"Unknown conversion type '{conversion_type}'.", ""
