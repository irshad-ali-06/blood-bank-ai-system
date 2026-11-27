from .model_service import model_service
from .inventory_service import (
    seed_inventory, get_all_inventory, get_inventory_dict,
    get_stock, update_stock
)
from .redistribution_service import generate_recommendations, approve_transfer
