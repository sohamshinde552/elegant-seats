import uuid
from typing import List, Optional
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, status, Request, UploadFile, File
from sqlalchemy import select, update
from sqlalchemy.orm import selectinload
from sqlalchemy.ext.asyncio import AsyncSession
from app.database import get_db
from app.models.menu import MenuCategory, MenuItem
from app.models.user import User, UserRole
from app.schemas.menu import (
    MenuCategoryCreate,
    MenuCategoryResponse,
    MenuCategoryWithItemsResponse,
    MenuItemCreate,
    MenuItemUpdate,
    MenuItemResponse,
    OCRPreviewResponse,
    OCRBulkImportRequest,
    OCRBulkImportResponse
)
from app.core.dependencies import get_current_user, require_roles
from app.core.audit_logger import log_audit_event
from app.core.menu_importer import parse_menu_with_gemini, parse_menu_spreadsheet

router = APIRouter(prefix="/menu", tags=["Menu"])


# --- Categories ---

@router.get("/categories", response_model=List[MenuCategoryResponse])
async def list_categories(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    stmt = (
        select(MenuCategory)
        .where(MenuCategory.restaurant_id == current_user.restaurant_id)
        .order_by(MenuCategory.display_order.asc(), MenuCategory.name.asc())
    )
    result = await db.execute(stmt)
    return result.scalars().all()


@router.post("/categories", response_model=MenuCategoryResponse, status_code=status.HTTP_201_CREATED)
async def create_category(
    data: MenuCategoryCreate,
    request: Request,
    current_user: User = Depends(require_roles([UserRole.OWNER, UserRole.MANAGER])),
    db: AsyncSession = Depends(get_db)
):
    category = MenuCategory(
        restaurant_id=current_user.restaurant_id,
        name=data.name.strip(),
        display_order=data.display_order
    )
    db.add(category)
    await db.commit()
    await db.refresh(category)
    return category


@router.patch("/categories/{category_id}", response_model=MenuCategoryResponse)
async def update_category(
    category_id: uuid.UUID,
    data: MenuCategoryCreate,
    current_user: User = Depends(require_roles([UserRole.OWNER, UserRole.MANAGER])),
    db: AsyncSession = Depends(get_db)
):
    stmt = select(MenuCategory).where(
        MenuCategory.id == category_id,
        MenuCategory.restaurant_id == current_user.restaurant_id
    )
    res = await db.execute(stmt)
    category = res.scalar_one_or_none()
    if not category:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Category not found.")

    category.name = data.name.strip()
    category.display_order = data.display_order
    await db.commit()
    await db.refresh(category)
    return category


@router.delete("/categories/{category_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_category(
    category_id: uuid.UUID,
    current_user: User = Depends(require_roles([UserRole.OWNER, UserRole.MANAGER])),
    db: AsyncSession = Depends(get_db)
):
    stmt = select(MenuCategory).where(
        MenuCategory.id == category_id,
        MenuCategory.restaurant_id == current_user.restaurant_id
    )
    res = await db.execute(stmt)
    category = res.scalar_one_or_none()
    if not category:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Category not found.")

    await db.delete(category)
    await db.commit()
    return None


# --- Menu Import Endpoints (Gemini Vision LLM & CSV/Excel Spreadsheet) ---

@router.post("/import/vision", response_model=OCRPreviewResponse)
async def import_menu_vision(
    file: UploadFile = File(...),
    current_user: User = Depends(require_roles([UserRole.OWNER, UserRole.MANAGER]))
):
    """
    Accepts a photographed physical restaurant menu image (JPEG/PNG/WebP).
    Uses Gemini Vision LLM with strict structured output and prompt-injection guardrails.
    """
    if not file.content_type or not file.content_type.startswith("image/"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="File must be an image (JPEG, PNG, WebP)"
        )

    content = await file.read()
    if len(content) > 10 * 1024 * 1024:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Image size exceeds 10MB limit."
        )

    try:
        return parse_menu_with_gemini(content, mime_type=file.content_type)
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"AI menu extraction failed: {str(e)}"
        )


@router.post("/import/spreadsheet", response_model=OCRPreviewResponse)
async def import_menu_spreadsheet(
    file: UploadFile = File(...),
    current_user: User = Depends(require_roles([UserRole.OWNER, UserRole.MANAGER]))
):
    """
    Accepts a .csv or .xlsx spreadsheet with columns: Category, Item Name, Price, Veg/Non-Veg.
    """
    filename = file.filename or ""
    if not (filename.lower().endswith(".csv") or filename.lower().endswith(".xlsx")):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="File must be a .csv or .xlsx spreadsheet."
        )

    content = await file.read()
    if len(content) > 10 * 1024 * 1024:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Spreadsheet size exceeds 10MB limit."
        )

    try:
        return parse_menu_spreadsheet(content, filename)
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Spreadsheet parsing failed: {str(e)}"
        )


@router.post("/ocr/import", response_model=OCRBulkImportResponse, status_code=status.HTTP_201_CREATED)
async def bulk_import_ocr_items(
    data: OCRBulkImportRequest,
    request: Request,
    current_user: User = Depends(require_roles([UserRole.OWNER, UserRole.MANAGER])),
    db: AsyncSession = Depends(get_db)
):
    """
    Takes reviewed and edited OCR items and persists them directly into
    menu_categories and menu_items tables for this restaurant tenant.
    """
    if not data.items:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No menu items provided for bulk import."
        )

    # 1. Fetch existing categories for restaurant
    stmt_cats = select(MenuCategory).where(
        MenuCategory.restaurant_id == current_user.restaurant_id
    )
    res_cats = await db.execute(stmt_cats)
    existing_categories = {c.name.lower(): c for c in res_cats.scalars().all()}

    categories_created_count = 0
    created_items: List[MenuItem] = []

    for item_in in data.items:
        cat_key = item_in.category_name.strip().lower()
        if not cat_key:
            cat_key = "general"

        if cat_key in existing_categories:
            category_obj = existing_categories[cat_key]
        else:
            # Create new category
            category_obj = MenuCategory(
                restaurant_id=current_user.restaurant_id,
                name=item_in.category_name.strip().title(),
                display_order=len(existing_categories) + 1
            )
            db.add(category_obj)
            await db.flush()
            existing_categories[cat_key] = category_obj
            categories_created_count += 1

        # Create menu item
        new_item = MenuItem(
            restaurant_id=current_user.restaurant_id,
            category_id=category_obj.id,
            name=item_in.name.strip(),
            price_paise=item_in.price_paise,
            is_veg=item_in.is_veg,
            is_available=item_in.is_available
        )
        db.add(new_item)
        created_items.append(new_item)

    await db.flush()

    # Log audit event
    await log_audit_event(
        db=db,
        restaurant_id=current_user.restaurant_id,
        user_id=current_user.id,
        action="bulk_import_menu_ocr",
        entity_name="menu_items",
        entity_id=created_items[0].id if created_items else current_user.id,
        details={
            "imported_count": len(created_items),
            "categories_created": categories_created_count
        },
        ip_address=request.client.host if request.client else None
    )

    await db.commit()

    for item in created_items:
        await db.refresh(item)

    return OCRBulkImportResponse(
        imported_count=len(created_items),
        categories_created=categories_created_count,
        items=created_items
    )



# --- Items ---

@router.get("/items", response_model=List[MenuItemResponse])
async def list_items(
    category_id: Optional[uuid.UUID] = None,
    available_only: bool = False,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    stmt = select(MenuItem).where(
        MenuItem.restaurant_id == current_user.restaurant_id,
        MenuItem.deleted_at == None
    )
    if category_id:
        stmt = stmt.where(MenuItem.category_id == category_id)
    if available_only:
        stmt = stmt.where(MenuItem.is_available == True)

    stmt = stmt.order_by(MenuItem.name.asc())
    result = await db.execute(stmt)
    return result.scalars().all()


@router.post("/items", response_model=MenuItemResponse, status_code=status.HTTP_201_CREATED)
async def create_item(
    data: MenuItemCreate,
    request: Request,
    current_user: User = Depends(require_roles([UserRole.OWNER, UserRole.MANAGER])),
    db: AsyncSession = Depends(get_db)
):
    # Verify category exists in this restaurant
    stmt_cat = select(MenuCategory).where(
        MenuCategory.id == data.category_id,
        MenuCategory.restaurant_id == current_user.restaurant_id
    )
    cat_res = await db.execute(stmt_cat)
    if not cat_res.scalar_one_or_none():
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid category ID.")

    item = MenuItem(
        restaurant_id=current_user.restaurant_id,
        category_id=data.category_id,
        name=data.name.strip(),
        price_paise=data.price_paise,
        is_veg=data.is_veg,
        is_available=data.is_available
    )
    db.add(item)
    await db.flush()

    await log_audit_event(
        db=db,
        restaurant_id=current_user.restaurant_id,
        user_id=current_user.id,
        action="create_menu_item",
        entity_name="menu_item",
        entity_id=item.id,
        details={"name": item.name, "price_paise": item.price_paise},
        ip_address=request.client.host if request.client else None
    )

    await db.commit()
    await db.refresh(item)
    return item


@router.patch("/items/{item_id}", response_model=MenuItemResponse)
async def update_item(
    item_id: uuid.UUID,
    data: MenuItemUpdate,
    request: Request,
    current_user: User = Depends(require_roles([UserRole.OWNER, UserRole.MANAGER])),
    db: AsyncSession = Depends(get_db)
):
    stmt = select(MenuItem).where(
        MenuItem.id == item_id,
        MenuItem.restaurant_id == current_user.restaurant_id,
        MenuItem.deleted_at == None
    )
    res = await db.execute(stmt)
    item = res.scalar_one_or_none()
    if not item:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Menu item not found.")

    if data.category_id is not None:
        stmt_cat = select(MenuCategory).where(
            MenuCategory.id == data.category_id,
            MenuCategory.restaurant_id == current_user.restaurant_id
        )
        cat_res = await db.execute(stmt_cat)
        if not cat_res.scalar_one_or_none():
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid category ID.")
        item.category_id = data.category_id

    if data.name is not None:
        item.name = data.name.strip()
    if data.price_paise is not None:
        item.price_paise = data.price_paise
    if data.is_veg is not None:
        item.is_veg = data.is_veg
    if data.is_available is not None:
        item.is_available = data.is_available

    await db.commit()
    await db.refresh(item)
    return item


@router.delete("/items/{item_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_item(
    item_id: uuid.UUID,
    request: Request,
    current_user: User = Depends(require_roles([UserRole.OWNER, UserRole.MANAGER])),
    db: AsyncSession = Depends(get_db)
):
    stmt = select(MenuItem).where(
        MenuItem.id == item_id,
        MenuItem.restaurant_id == current_user.restaurant_id,
        MenuItem.deleted_at == None
    )
    res = await db.execute(stmt)
    item = res.scalar_one_or_none()
    if not item:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Menu item not found.")

    # Soft delete so historical orders preserve integrity
    item.deleted_at = datetime.now(timezone.utc)
    await log_audit_event(
        db=db,
        restaurant_id=current_user.restaurant_id,
        user_id=current_user.id,
        action="delete_menu_item",
        entity_name="menu_item",
        entity_id=item.id,
        details={"name": item.name},
        ip_address=request.client.host if request.client else None
    )
    await db.commit()
    return None


# --- Menu Import Endpoints (Gemini Vision LLM & CSV/Excel Spreadsheet) ---

@router.post("/import/vision", response_model=OCRPreviewResponse)
async def import_menu_vision(
    file: UploadFile = File(...),
    current_user: User = Depends(require_roles([UserRole.OWNER, UserRole.MANAGER]))
):
    """
    Accepts a photographed physical restaurant menu image (JPEG/PNG/WebP).
    Uses Gemini Vision LLM with strict structured output and prompt-injection guardrails.
    """
    if not file.content_type or not file.content_type.startswith("image/"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="File must be an image (JPEG, PNG, WebP)"
        )

    content = await file.read()
    if len(content) > 10 * 1024 * 1024:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Image size exceeds 10MB limit."
        )

    try:
        return parse_menu_with_gemini(content, mime_type=file.content_type)
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"AI menu extraction failed: {str(e)}"
        )


@router.post("/import/spreadsheet", response_model=OCRPreviewResponse)
async def import_menu_spreadsheet(
    file: UploadFile = File(...),
    current_user: User = Depends(require_roles([UserRole.OWNER, UserRole.MANAGER]))
):
    """
    Accepts a .csv or .xlsx spreadsheet with columns: Category, Item Name, Price, Veg/Non-Veg.
    """
    filename = file.filename or ""
    if not (filename.lower().endswith(".csv") or filename.lower().endswith(".xlsx")):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="File must be a .csv or .xlsx spreadsheet."
        )

    content = await file.read()
    if len(content) > 10 * 1024 * 1024:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Spreadsheet size exceeds 10MB limit."
        )

    try:
        return parse_menu_spreadsheet(content, filename)
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Spreadsheet parsing failed: {str(e)}"
        )


@router.post("/ocr/import", response_model=OCRBulkImportResponse, status_code=status.HTTP_201_CREATED)
async def bulk_import_ocr_items(
    data: OCRBulkImportRequest,
    request: Request,
    current_user: User = Depends(require_roles([UserRole.OWNER, UserRole.MANAGER])),
    db: AsyncSession = Depends(get_db)
):
    """
    Takes reviewed and edited OCR items and persists them directly into
    menu_categories and menu_items tables for this restaurant tenant.
    """
    if not data.items:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No menu items provided for bulk import."
        )

    # 1. Fetch existing categories for restaurant
    stmt_cats = select(MenuCategory).where(
        MenuCategory.restaurant_id == current_user.restaurant_id
    )
    res_cats = await db.execute(stmt_cats)
    existing_categories = {c.name.lower(): c for c in res_cats.scalars().all()}

    categories_created_count = 0
    created_items: List[MenuItem] = []

    for item_in in data.items:
        cat_key = item_in.category_name.strip().lower()
        if not cat_key:
            cat_key = "general"

        if cat_key in existing_categories:
            category_obj = existing_categories[cat_key]
        else:
            # Create new category
            category_obj = MenuCategory(
                restaurant_id=current_user.restaurant_id,
                name=item_in.category_name.strip().title(),
                display_order=len(existing_categories) + 1
            )
            db.add(category_obj)
            await db.flush()
            existing_categories[cat_key] = category_obj
            categories_created_count += 1

        # Create menu item
        new_item = MenuItem(
            restaurant_id=current_user.restaurant_id,
            category_id=category_obj.id,
            name=item_in.name.strip(),
            price_paise=item_in.price_paise,
            is_veg=item_in.is_veg,
            is_available=item_in.is_available
        )
        db.add(new_item)
        created_items.append(new_item)

    await db.flush()

    # Log audit event
    await log_audit_event(
        db=db,
        restaurant_id=current_user.restaurant_id,
        user_id=current_user.id,
        action="bulk_import_menu_ocr",
        entity_name="menu_items",
        entity_id=created_items[0].id if created_items else current_user.id,
        details={
            "imported_count": len(created_items),
            "categories_created": categories_created_count
        },
        ip_address=request.client.host if request.client else None
    )

    await db.commit()

    for item in created_items:
        await db.refresh(item)

    return OCRBulkImportResponse(
        imported_count=len(created_items),
        categories_created=categories_created_count,
        items=created_items
    )

