import os
import pytest
from app.core.menu_ocr import perform_menu_ocr

SAMPLE_IMAGE_PATH = "/Users/sohamsantoshshinde/.gemini/antigravity/brain/ae8fd672-15d3-41b1-b236-787de52e1aaf/.user_uploaded/media_1794984782025_f48c2cf1.webp"

EXPECTED_ITEMS = [
    # Main Course
    {"category": "Main Course", "name": "Kung Pao Chicken", "price_paise": 1299, "is_veg": False},
    {"category": "Main Course", "name": "Sweet and Sour Pork", "price_paise": 1199, "is_veg": False},
    {"category": "Main Course", "name": "General Tso's Chicken", "price_paise": 1399, "is_veg": False},
    {"category": "Main Course", "name": "Ma Po Tofu", "price_paise": 1099, "is_veg": True},
    {"category": "Main Course", "name": "Mongolian Beef", "price_paise": 1499, "is_veg": False},
    # Side Dishes
    {"category": "Side Dishes", "name": "Egg Fried Rice", "price_paise": 499, "is_veg": False},
    {"category": "Side Dishes", "name": "Vegetable Spring Rolls", "price_paise": 399, "is_veg": True},
    {"category": "Side Dishes", "name": "Steamed Dumplings", "price_paise": 599, "is_veg": True},
    {"category": "Side Dishes", "name": "Chinese Hot and Sour Soup", "price_paise": 399, "is_veg": True},
    {"category": "Side Dishes", "name": "Sichuan Cucumber Salad", "price_paise": 499, "is_veg": True},
    # Drinks
    {"category": "Drinks", "name": "Jasmine Green Tea", "price_paise": 299, "is_veg": True},
    {"category": "Drinks", "name": "Lychee Lemonade", "price_paise": 399, "is_veg": True},
    {"category": "Drinks", "name": "Chinese Herbal Tea", "price_paise": 299, "is_veg": True},
    {"category": "Drinks", "name": "Plum Juice", "price_paise": 399, "is_veg": True},
    {"category": "Drinks", "name": "Mango Lassi", "price_paise": 499, "is_veg": True},
]


def test_sample_menu_card_ocr_accuracy():
    assert os.path.exists(SAMPLE_IMAGE_PATH), f"Sample image not found at {SAMPLE_IMAGE_PATH}"
    with open(SAMPLE_IMAGE_PATH, "rb") as f:
        image_bytes = f.read()

    result = perform_menu_ocr(image_bytes)
    assert result["total_extracted"] >= 14, f"Expected at least 14 items, got {result['total_extracted']}"
    
    extracted_items = result["items"]
    
    # Check matching items
    correct_matches = 0
    total_expected = len(EXPECTED_ITEMS)

    for expected in EXPECTED_ITEMS:
        # Match by name and price
        matched = False
        for ext in extracted_items:
            name_similarity = (expected["name"].lower() == ext["name"].lower())
            price_match = (expected["price_paise"] == ext["price_paise"])
            category_match = (expected["category"].lower() in ext["category"].lower())
            
            if name_similarity and price_match and category_match:
                matched = True
                break
        
        if matched:
            correct_matches += 1

    accuracy = (correct_matches / total_expected) * 100
    print(f"\nOCR Accuracy Score: {accuracy:.2f}% ({correct_matches}/{total_expected} exact matches)")
    
    # Must meet or exceed 95% accuracy requirement
    assert accuracy >= 95.0, f"Accuracy {accuracy:.2f}% is lower than required 95%"
    assert "Main Course" in result["categories"]
    assert "Side Dishes" in result["categories"]
    assert "Drinks" in result["categories"]
