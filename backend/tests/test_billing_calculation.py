import pytest
from app.core.billing_calc import calculate_bill_totals, calculate_basis_points_amount


def test_basis_points_rounding_half_up():
    # 100 paise at 1800 bps (18%) -> 18 paise
    assert calculate_basis_points_amount(100, 1800) == 18
    
    # 25 paise at 500 bps (5%) -> 25 * 500 = 12500; (12500 + 5000) // 10000 = 1 paise
    assert calculate_basis_points_amount(25, 500) == 1

    # 35 paise at 500 bps (5%) -> 35 * 500 = 17500; (17500 + 5000) // 10000 = 2 paise
    assert calculate_basis_points_amount(35, 500) == 2


def test_hand_calculated_restaurant_bill_scenario():
    """
    Scenario:
    - 2x Paneer Tikka @ Rs 260.00 = 52000 paise
    - 4x Butter Naan @ Rs 50.00 = 20000 paise
    - 1x Crispy Corn @ Rs 190.00 = 19000 paise (VOIDED -> should be excluded)
    - Subtotal: 72000 paise (Rs 720.00)
    - Discount: 10.00% (1000 bps) -> 7200 paise (Rs 72.00)
    - Taxable: 72000 - 7200 = 64800 paise (Rs 648.00)
    - Service charge: 5.00% (500 bps) -> 3240 paise (Rs 32.40)
    - GST: 18.00% (1800 bps) -> 11664 paise (Rs 116.64)
    - Grand Total: 64800 + 3240 + 11664 = 79704 paise (Rs 797.04)
    """
    items = [
        {"unit_price_paise": 26000, "quantity": 2, "is_voided": False},
        {"unit_price_paise": 5000, "quantity": 4, "is_voided": False},
        {"unit_price_paise": 19000, "quantity": 1, "is_voided": True},  # voided
    ]
    result = calculate_bill_totals(
        items=items,
        discount_bps=1000,
        gst_rate_bps=1800,
        service_charge_bps=500
    )
    assert result.subtotal_paise == 72000
    assert result.discount_paise == 7200
    assert result.taxable_amount_paise == 64800
    assert result.service_charge_paise == 3240
    assert result.gst_paise == 11664
    assert result.grand_total_paise == 79704


def test_zero_discount_and_zero_service_charge():
    items = [
        {"unit_price_paise": 10000, "quantity": 1, "is_voided": False},  # Rs 100
    ]
    result = calculate_bill_totals(
        items=items,
        discount_bps=0,
        gst_rate_bps=500,  # 5% GST
        service_charge_bps=0
    )
    assert result.subtotal_paise == 10000
    assert result.discount_paise == 0
    assert result.taxable_amount_paise == 10000
    assert result.service_charge_paise == 0
    assert result.gst_paise == 500  # Rs 5
    assert result.grand_total_paise == 10500  # Rs 105


def test_empty_order_items():
    items = []
    result = calculate_bill_totals(
        items=items,
        discount_bps=1000,
        gst_rate_bps=1800,
        service_charge_bps=500
    )
    assert result.subtotal_paise == 0
    assert result.discount_paise == 0
    assert result.grand_total_paise == 0


def test_invalid_basis_points_raise_value_error():
    with pytest.raises(ValueError, match="discount_bps"):
        calculate_bill_totals([], discount_bps=15000, gst_rate_bps=1800, service_charge_bps=500)

    with pytest.raises(ValueError, match="service_charge_bps"):
        calculate_bill_totals([], discount_bps=0, gst_rate_bps=1800, service_charge_bps=4000)
