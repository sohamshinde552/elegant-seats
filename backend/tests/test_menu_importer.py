import io
import openpyxl
from app.core.menu_importer import parse_menu_spreadsheet, _sanitize_text


def test_parse_csv_menu_spreadsheet():
    csv_data = (
        "Category,Item Name,Price,Veg/Non-Veg\n"
        "Main Course,Kung Pao Chicken,12.99,Non-Veg\n"
        "Main Course,Ma Po Tofu,10.99,Veg\n"
        "Drinks,Jasmine Green Tea,2.99,Veg\n"
    ).encode("utf-8")

    result = parse_menu_spreadsheet(csv_data, "menu.csv")
    assert result["total_extracted"] == 3
    assert result["categories"] == ["Main Course", "Drinks"]
    assert result["items"][0]["name"] == "Kung Pao Chicken"
    assert result["items"][0]["price_paise"] == 1299
    assert result["items"][0]["is_veg"] is False
    assert result["items"][1]["is_veg"] is True


def test_parse_xlsx_menu_spreadsheet():
    wb = openpyxl.Workbook()
    ws = wb.active
    ws.append(["Category", "Dish", "Price"])
    ws.append(["Starters", "Paneer Tikka", 280])
    ws.append(["Starters", "Chicken Tikka", 340])

    buf = io.BytesIO()
    wb.save(buf)

    result = parse_menu_spreadsheet(buf.getvalue(), "menu.xlsx")
    assert result["total_extracted"] == 2
    assert result["items"][0]["name"] == "Paneer Tikka"
    assert result["items"][0]["price_paise"] == 28000
    assert result["items"][0]["is_veg"] is True
    assert result["items"][1]["is_veg"] is False


def test_sanitize_strips_html_and_control_chars():
    dirty = "<script>alert(1)</script>Butter\x00 Naan\n"
    assert _sanitize_text(dirty) == "alert(1)Butter Naan"
