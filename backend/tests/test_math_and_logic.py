"""
Unit and Integration tests for Venture Planner (Launchkit) backend & mathematical logic.
"""
import pytest
import os
import uuid
import bcrypt
import jwt
from datetime import datetime, timezone
import razorpay
from motor.motor_asyncio import AsyncIOMotorClient
from fastapi.testclient import TestClient
from dotenv import load_dotenv

load_dotenv()

# Math tests (mirroring JS math logic in Python for independent verification)
def calculate_pricing(direct, packaging, acquisition, time_cost, target_price):
    total_var_cost = direct + packaging + acquisition + time_cost
    profit = target_price - total_var_cost
    margin = round((profit / target_price) * 100) if target_price > 0 else 0
    return total_var_cost, profit, margin

def calculate_finance(sales_rows, expense_rows):
    revenue = sum(float(r.get('qty', 0)) * float(r.get('price', 0)) for r in sales_rows)
    expenses = sum(float(r.get('amount', 0)) for r in expense_rows)
    profit = revenue - expenses
    orders = len(sales_rows)
    aov = round(revenue / orders) if orders > 0 else 0
    cash = sum(float(r.get('qty', 0)) * float(r.get('price', 0)) for r in sales_rows if r.get('status') == 'Paid')
    return revenue, expenses, profit, orders, aov, cash

def test_pricing_math_standard():
    # Example: direct=250, pack=40, acq=60, time=100, price=899
    # Total = 450, profit = 449, margin = round(449/899 * 100) = 50%
    total, profit, margin = calculate_pricing(250, 40, 60, 100, 899)
    assert total == 450
    assert profit == 449
    assert margin == 50

def test_pricing_math_zero_price():
    total, profit, margin = calculate_pricing(100, 20, 30, 50, 0)
    assert total == 200
    assert profit == -200
    assert margin == 0

def test_pricing_math_negative_margin():
    total, profit, margin = calculate_pricing(500, 100, 100, 200, 400)
    assert total == 900
    assert profit == -500
    assert margin == -125

def test_finance_math_calculations():
    sales = [
        {"qty": 2, "price": 500, "status": "Paid"},
        {"qty": 1, "price": 1200, "status": "Unpaid"},
        {"qty": 3, "price": 300, "status": "Paid"}
    ]
    expenses = [
        {"amount": 400},
        {"amount": 250},
        {"amount": 150}
    ]
    # Revenue = 2*500 + 1*1200 + 3*300 = 1000 + 1200 + 900 = 3100
    # Expenses = 400 + 250 + 150 = 800
    # Profit = 3100 - 800 = 2300
    # Orders = 3
    # AOV = round(3100 / 3) = 1033
    # Cash = 1000 + 900 = 1900 (only Paid)
    rev, exp, prof, orders, aov, cash = calculate_finance(sales, expenses)
    assert rev == 3100
    assert exp == 800
    assert prof == 2300
    assert orders == 3
    assert aov == 1033
    assert cash == 1900
