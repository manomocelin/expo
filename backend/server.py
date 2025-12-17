from fastapi import FastAPI, APIRouter, HTTPException, UploadFile, File, Form
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional
import uuid
from datetime import datetime
import base64

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Define Models
class Product(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    description: str
    price: float
    category: str
    sizes: List[str] = []
    colors: List[str] = []
    images: List[str] = []  # Base64 images
    in_stock: bool = True
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

class ProductCreate(BaseModel):
    name: str
    description: str
    price: float
    category: str
    sizes: List[str] = []
    colors: List[str] = []
    images: List[str] = []
    in_stock: bool = True

class ProductUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    price: Optional[float] = None
    category: Optional[str] = None
    sizes: Optional[List[str]] = None
    colors: Optional[List[str]] = None
    images: Optional[List[str]] = None
    in_stock: Optional[bool] = None

class Category(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    description: str = ""
    image: str = ""  # Base64 image
    created_at: datetime = Field(default_factory=datetime.utcnow)

class CategoryCreate(BaseModel):
    name: str
    description: str = ""
    image: str = ""

class CartItem(BaseModel):
    product_id: str
    quantity: int
    size: str = ""
    color: str = ""

class Cart(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    device_id: str
    items: List[CartItem] = []
    updated_at: datetime = Field(default_factory=datetime.utcnow)

class CartItemAdd(BaseModel):
    device_id: str
    product_id: str
    quantity: int = 1
    size: str = ""
    color: str = ""

class CartItemUpdate(BaseModel):
    device_id: str
    product_id: str
    quantity: int
    size: str = ""
    color: str = ""

class StoreSettings(BaseModel):
    id: str = "store_settings"
    store_name: str = "Mocelin'S Atelier"
    whatsapp: str = "5551997487354"
    instagram: str = "mocelins.atelier"
    welcome_message: str = "Bem-vindo à Mocelin'S Atelier!"
    about: str = "Sua loja de roupas exclusivas"
    logo: str = ""

# Routes

@api_router.get("/")
async def root():
    return {"message": "Mocelin'S Atelier API"}

# Store Settings
@api_router.get("/settings", response_model=StoreSettings)
async def get_settings():
    settings = await db.settings.find_one({"id": "store_settings"})
    if not settings:
        default_settings = StoreSettings()
        await db.settings.insert_one(default_settings.dict())
        return default_settings
    return StoreSettings(**settings)

@api_router.put("/settings", response_model=StoreSettings)
async def update_settings(settings: StoreSettings):
    settings.id = "store_settings"
    await db.settings.update_one(
        {"id": "store_settings"},
        {"$set": settings.dict()},
        upsert=True
    )
    return settings

# Categories
@api_router.post("/categories", response_model=Category)
async def create_category(category: CategoryCreate):
    cat_obj = Category(**category.dict())
    await db.categories.insert_one(cat_obj.dict())
    return cat_obj

@api_router.get("/categories", response_model=List[Category])
async def get_categories():
    categories = await db.categories.find().to_list(100)
    return [Category(**cat) for cat in categories]

@api_router.delete("/categories/{category_id}")
async def delete_category(category_id: str):
    result = await db.categories.delete_one({"id": category_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Category not found")
    return {"message": "Category deleted"}

# Products
@api_router.post("/products", response_model=Product)
async def create_product(product: ProductCreate):
    prod_obj = Product(**product.dict())
    await db.products.insert_one(prod_obj.dict())
    return prod_obj

@api_router.get("/products", response_model=List[Product])
async def get_products(category: Optional[str] = None, search: Optional[str] = None):
    query = {}
    if category:
        query["category"] = category
    if search:
        query["$or"] = [
            {"name": {"$regex": search, "$options": "i"}},
            {"description": {"$regex": search, "$options": "i"}}
        ]
    products = await db.products.find(query).sort("created_at", -1).to_list(1000)
    return [Product(**prod) for prod in products]

@api_router.get("/products/{product_id}", response_model=Product)
async def get_product(product_id: str):
    product = await db.products.find_one({"id": product_id})
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    return Product(**product)

@api_router.put("/products/{product_id}", response_model=Product)
async def update_product(product_id: str, product: ProductUpdate):
    update_data = {k: v for k, v in product.dict().items() if v is not None}
    update_data["updated_at"] = datetime.utcnow()
    
    result = await db.products.update_one(
        {"id": product_id},
        {"$set": update_data}
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Product not found")
    
    updated = await db.products.find_one({"id": product_id})
    return Product(**updated)

@api_router.delete("/products/{product_id}")
async def delete_product(product_id: str):
    result = await db.products.delete_one({"id": product_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Product not found")
    return {"message": "Product deleted"}

# Cart
@api_router.get("/cart/{device_id}", response_model=Cart)
async def get_cart(device_id: str):
    cart = await db.carts.find_one({"device_id": device_id})
    if not cart:
        new_cart = Cart(device_id=device_id)
        await db.carts.insert_one(new_cart.dict())
        return new_cart
    return Cart(**cart)

@api_router.post("/cart/add")
async def add_to_cart(item: CartItemAdd):
    cart = await db.carts.find_one({"device_id": item.device_id})
    
    if not cart:
        new_cart = Cart(
            device_id=item.device_id,
            items=[CartItem(
                product_id=item.product_id,
                quantity=item.quantity,
                size=item.size,
                color=item.color
            )]
        )
        await db.carts.insert_one(new_cart.dict())
        return new_cart
    
    # Check if item already exists
    items = cart.get("items", [])
    found = False
    for i, existing in enumerate(items):
        if existing["product_id"] == item.product_id and existing.get("size", "") == item.size and existing.get("color", "") == item.color:
            items[i]["quantity"] += item.quantity
            found = True
            break
    
    if not found:
        items.append({
            "product_id": item.product_id,
            "quantity": item.quantity,
            "size": item.size,
            "color": item.color
        })
    
    await db.carts.update_one(
        {"device_id": item.device_id},
        {"$set": {"items": items, "updated_at": datetime.utcnow()}}
    )
    
    updated_cart = await db.carts.find_one({"device_id": item.device_id})
    return Cart(**updated_cart)

@api_router.put("/cart/update")
async def update_cart_item(item: CartItemUpdate):
    cart = await db.carts.find_one({"device_id": item.device_id})
    if not cart:
        raise HTTPException(status_code=404, detail="Cart not found")
    
    items = cart.get("items", [])
    
    if item.quantity <= 0:
        # Remove item
        items = [i for i in items if not (i["product_id"] == item.product_id and i.get("size", "") == item.size and i.get("color", "") == item.color)]
    else:
        # Update quantity
        for i, existing in enumerate(items):
            if existing["product_id"] == item.product_id and existing.get("size", "") == item.size and existing.get("color", "") == item.color:
                items[i]["quantity"] = item.quantity
                break
    
    await db.carts.update_one(
        {"device_id": item.device_id},
        {"$set": {"items": items, "updated_at": datetime.utcnow()}}
    )
    
    updated_cart = await db.carts.find_one({"device_id": item.device_id})
    return Cart(**updated_cart)

@api_router.delete("/cart/{device_id}")
async def clear_cart(device_id: str):
    await db.carts.update_one(
        {"device_id": device_id},
        {"$set": {"items": [], "updated_at": datetime.utcnow()}}
    )
    return {"message": "Cart cleared"}

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
