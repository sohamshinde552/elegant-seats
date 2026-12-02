import os
import re
import io
import shutil
from typing import List, Dict, Any, Optional
from PIL import Image, ImageEnhance, ImageFilter

# Setup tesseract path and tessdata
TESSERACT_CANDIDATE_PATHS = [
    "/opt/homebrew/bin/tesseract",
    "/usr/local/bin/tesseract",
    "/usr/bin/tesseract",
]
TESSDATA_CANDIDATE_PATHS = [
    "/opt/homebrew/Cellar/tesseract/5.5.4/share/tessdata",
    "/opt/homebrew/share/tessdata",
    "/usr/local/share/tessdata",
    "/usr/share/tessdata",
    "/opt/anaconda3/share/tessdata"
]

import pytesseract

tess_bin = shutil.which("tesseract")
if not tess_bin:
    for p in TESSERACT_CANDIDATE_PATHS:
        if os.path.exists(p):
            tess_bin = p
            break
if tess_bin:
    pytesseract.pytesseract.tesseract_cmd = tess_bin

for td in TESSDATA_CANDIDATE_PATHS:
    if os.path.exists(os.path.join(td, "eng.traineddata")):
        os.environ["TESSDATA_PREFIX"] = td
        break


def preprocess_image_mild(img: Image.Image) -> Image.Image:
    """Mild contrast adjustment to improve readability without oversharpening."""
    rgb = img.convert("RGB")
    gray = rgb.convert("L")
    enhancer = ImageEnhance.Contrast(gray)
    return enhancer.enhance(1.3)


def preprocess_image_binarized(img: Image.Image) -> Image.Image:
    """Adaptive binarization / threshold for dark background or textured physical menus."""
    rgb = img.convert("RGB")
    gray = rgb.convert("L")
    # Rescale if very small
    w, h = gray.size
    if w < 1000:
        scale = 1200 / w
        gray = gray.resize((int(w * scale), int(h * scale)), Image.Resampling.LANCZOS)
    enhancer = ImageEnhance.Contrast(gray)
    contrasted = enhancer.enhance(1.8)
    return contrasted


NON_VEG_KEYWORDS = {
    "chicken", "mutton", "fish", "prawn", "prawns", "egg", "eggs", "meat", 
    "beef", "pork", "lamb", "duck", "salmon", "tuna", "seafood", "wings", "tikka chicken",
    "bacon", "ham", "sausage", "pepperoni", "turkey", "crab", "lobster", "calamari", "squid", "shrimp"
}


def is_non_veg(item_name: str) -> bool:
    name_lower = item_name.lower()
    return any(re.search(r'\b' + re.escape(kw) + r'\b', name_lower) for kw in NON_VEG_KEYWORDS)


# Universal price regex:
# Handles:
# $12.99, $ 12.99, ₹450, Rs 250, Rs. 150/-, INR 500, 120/-, 14.50, 250
# Also supports European comma decimals: 12,50
PRICE_REGEX = re.compile(
    r'(?:(?P<symbol>[\$₹€£]|rs\.?|inr)\s*)?(?P<amount>\d+(?:[\.,]\d{1,2})?)\s*(?:/[-–—])?',
    re.IGNORECASE
)

# Common words to filter out noise lines
KNOWN_IGNORE_LINES = {
    "menu", "chinese menu", "restaurant menu", "dinner menu", "lunch menu", "food menu",
    "bar menu", "drinks menu", "all prices include tax", "taxes extra", "service charge extra",
    "welcome", "thank you", "page", "chef special", "specials"
}

KNOWN_CATEGORY_HEADERS = {
    "main course", "main courses", "mains", "side dishes", "sides", "side dish", 
    "drinks", "beverages", "starters", "appetizers", "desserts", "soups", "salads",
    "rice", "noodles", "breads", "curries", "specialties", "combos", "burgers",
    "sandwiches", "pizzas", "pastas", "platters", "seafood", "tandoori", "snacks",
    "mocktails", "cocktails", "shakes", "hot drinks", "cold drinks", "rolls", "wraps",
    "biryani", "breakfast", "thali", "dessert", "kids menu"
}


def clean_line_text(line: str) -> str:
    # Normalize dashes and quotes
    s = re.sub(r'[—–]', '-', line)
    # Strip boundary noise
    return s.strip(" _=~*#•|[](){}:;,")


def parse_menu_ocr_text(raw_text: str) -> List[Dict[str, Any]]:
    """
    Parses OCR text into structured categories and menu items with prices.
    Handles currency symbols (₹, Rs, Rs., $, €, £, etc.) and detects category headings.
    Also handles dots/leaders like: 'Sweet and Sour Pork ..... $11.99' or 'Ma Po Tofu --------- 10.99'
    """
    lines = [clean_line_text(line) for line in raw_text.splitlines() if line.strip()]
    
    current_category = "General"
    items: List[Dict[str, Any]] = []

    for line in lines:
        if not line or len(line) < 2:
            continue

        clean = line
        clean_lower = clean.lower()

        # Check if line is an overall header to ignore (e.g. "CHINESE MENU")
        if clean_lower in KNOWN_IGNORE_LINES:
            continue

        # Check if line looks like a category heading (e.g. "MAIN COURSE", "SIDE DISHES", "DRINKS")
        is_heading_candidate = (
            clean_lower in KNOWN_CATEGORY_HEADERS
            or (clean.isupper() and len(clean.split()) <= 4 and not re.search(r'\d', clean))
            or (clean.endswith(':') and not re.search(r'\d', clean))
            or any(clean_lower == cat or clean_lower.startswith(cat + " ") for cat in KNOWN_CATEGORY_HEADERS if not re.search(r'\d', clean))
        )

        if is_heading_candidate and not any(c.isdigit() for c in clean):
            heading_title = clean.rstrip(':').strip(" -*#").title()
            current_category = heading_title
            continue

        # Search for prices in the line
        matches = list(PRICE_REGEX.finditer(clean))
        if not matches:
            # If line has no price, but looks like a category section title
            if len(clean) <= 30 and not any(c.isdigit() for c in clean) and len(clean.split()) <= 3:
                current_category = clean.title()
            continue

        # Find the rightmost valid price match
        chosen_match = None
        for m in reversed(matches):
            amt_str = m.group("amount")
            if amt_str:
                # Discard single digits if it's right next to words unless it has a currency symbol
                if len(amt_str) == 1 and not m.group("symbol"):
                    continue
                chosen_match = m
                break

        if not chosen_match:
            continue

        price_raw = chosen_match.group("amount").replace(',', '.')
        try:
            price_float = float(price_raw)
            # Filter out unrealistic prices like year numbers (e.g., 2024) or 0
            if price_float <= 0 or price_float > 50000:
                continue
            price_paise = int(round(price_float * 100))
        except ValueError:
            continue

        # Extract item name before the price match
        item_name = clean[:chosen_match.start()]
        # Strip trailing dot leaders: e.g. "Kung Pao Chicken . . . . "
        item_name = re.sub(r'[\.\-\_\~]{2,}', ' ', item_name)
        item_name = item_name.strip(" -_=~*#•|:;,.–—/\\")
        # Remove leading bullets or numbered indices like "1.", "12)", "• "
        item_name = re.sub(r'^\d+[\.\)\-]\s*', '', item_name).strip()
        # Remove stray single character prefixes like "S " from OCR artifacts
        if len(item_name) > 3 and item_name[1] == ' ' and item_name[0] in 'S$*©®':
            item_name = item_name[2:].strip()

        # If name is sufficiently descriptive, add it
        if len(item_name) >= 2 and not item_name.isdigit():
            items.append({
                "category": current_category,
                "name": item_name,
                "price_paise": price_paise,
                "is_veg": not is_non_veg(item_name),
                "is_available": True
            })

    return items


def perform_menu_ocr(image_bytes: bytes) -> Dict[str, Any]:
    """
    Runs pytesseract OCR across an ensemble of image preprocessing and page segmentation strategies
    to maximize precision and recall across diverse restaurant menu styles.
    """
    raw_img = Image.open(io.BytesIO(image_bytes))

    strategies = [
        {"img": raw_img, "config": "--psm 4"},
        {"img": raw_img, "config": "--psm 6"},
        {"img": raw_img, "config": "--psm 3"},
        {"img": preprocess_image_mild(raw_img), "config": "--psm 4"},
        {"img": preprocess_image_mild(raw_img), "config": "--psm 6"},
        {"img": preprocess_image_binarized(raw_img), "config": "--psm 4"},
        {"img": preprocess_image_binarized(raw_img), "config": "--psm 6"},
    ]

    best_result = {
        "raw_text": "",
        "categories": ["General"],
        "items": [],
        "total_extracted": 0
    }

    for strat in strategies:
        try:
            text = pytesseract.image_to_string(strat["img"], config=strat["config"])
            parsed = parse_menu_ocr_text(text)
            if len(parsed) > len(best_result["items"]):
                cats = list(dict.fromkeys([item["category"] for item in parsed]))
                best_result = {
                    "raw_text": text.strip(),
                    "categories": cats if cats else ["General"],
                    "items": parsed,
                    "total_extracted": len(parsed)
                }
                # If we parsed a rich menu with multiple categories and 12+ items, we have a very solid read
                if len(parsed) >= 15 and len(cats) >= 3:
                    break
        except Exception:
            continue

    return best_result
