from typing import List, Dict, Any
from dataclasses import dataclass


@dataclass(frozen=True)
class BillCalculationResult:
    subtotal_paise: int
    discount_bps: int
    discount_paise: int
    taxable_amount_paise: int
    service_charge_bps: int
    service_charge_paise: int
    gst_rate_bps: int
    gst_paise: int
    grand_total_paise: int


def calculate_basis_points_amount(base_paise: int, bps: int) -> int:
    """
    Computes integer amount from basis points using half-up integer rounding:
    amount = floor((base_paise * bps + 5000) / 10000)
    10000 bps = 100.00%
    """
    if base_paise <= 0 or bps <= 0:
        return 0
    return (base_paise * bps + 5000) // 10000


def calculate_bill_totals(
    items: List[Dict[str, Any]],
    discount_bps: int,
    gst_rate_bps: int,
    service_charge_bps: int
) -> BillCalculationResult:
    """
    Strict server-side financial calculation using integer paise and basis points.
    Items format: [{'unit_price_paise': int, 'quantity': int, 'is_voided': bool}]
    """
    if discount_bps < 0 or discount_bps > 10000:
        raise ValueError("discount_bps must be between 0 and 10000 (0% to 100%)")
    if gst_rate_bps < 0 or gst_rate_bps > 10000:
        raise ValueError("gst_rate_bps must be between 0 and 10000")
    if service_charge_bps < 0 or service_charge_bps > 3000:
        raise ValueError("service_charge_bps must be between 0 and 3000 (0% to 30%)")

    # 1. Subtotal for active (non-voided) items
    subtotal_paise = sum(
        item["unit_price_paise"] * item["quantity"]
        for item in items
        if not item.get("is_voided", False)
    )

    # 2. Discount in paise
    discount_paise = calculate_basis_points_amount(subtotal_paise, discount_bps)
    # Ensure discount does not exceed subtotal
    discount_paise = min(discount_paise, subtotal_paise)

    # 3. Taxable food subtotal
    taxable_amount_paise = subtotal_paise - discount_paise

    # 4. Service charge calculated on taxable subtotal
    service_charge_paise = calculate_basis_points_amount(taxable_amount_paise, service_charge_bps)

    # 5. GST calculated on taxable subtotal
    gst_paise = calculate_basis_points_amount(taxable_amount_paise, gst_rate_bps)

    # 6. Grand total
    grand_total_paise = taxable_amount_paise + service_charge_paise + gst_paise

    return BillCalculationResult(
        subtotal_paise=subtotal_paise,
        discount_bps=discount_bps,
        discount_paise=discount_paise,
        taxable_amount_paise=taxable_amount_paise,
        service_charge_bps=service_charge_bps,
        service_charge_paise=service_charge_paise,
        gst_rate_bps=gst_rate_bps,
        gst_paise=gst_paise,
        grand_total_paise=grand_total_paise
    )
