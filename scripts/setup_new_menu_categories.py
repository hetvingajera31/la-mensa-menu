# -*- coding: utf-8 -*-
import json
import urllib.request
import re

# Exact category list matching the 13 WhatsApp menu images
NEW_CATEGORIES = [
    { "id": "cat-new-soups", "name": "Soups", "icon": "🥣", "subtitle": "Comforting & Aromatic Warmers", "order": 1 },
    { "id": "cat-new-salads", "name": "Salads", "icon": "🥗", "subtitle": "Crisp Garden Greens & Tossed Delights", "order": 2 },
    { "id": "cat-new-appetizers", "name": "Appetizers - Western Cuisine", "icon": "🧀", "subtitle": "Gourmet Western Finger Foods & Starters", "order": 3 },
    { "id": "cat-new-mexican", "name": "Mexican", "icon": "🌮", "subtitle": "Loaded Nachos, Burrito Bowls & Mexican Platters", "order": 4 },
    { "id": "cat-new-oriental-chinese", "name": "Oriental & Chinese Cuisine", "icon": "🥢", "subtitle": "Crispy Indo-Chinese Appetizers & Starters", "order": 5 },
    { "id": "cat-new-tandoor", "name": "Tandoor Se", "icon": "🔥", "subtitle": "Clay-Oven Charred Tikkas & Kebabs", "order": 6 },
    { "id": "cat-new-breads-bruschetta", "name": "Breads & Bruschetta", "icon": "🥖", "subtitle": "Artisan Garlic Breads & Toasted Bruschetta", "order": 7 },
    { "id": "cat-new-pizza", "name": "Pizza (Neapolitan & Thin Crust)", "icon": "🍕", "subtitle": "Hand-Tossed Brick Oven Gourmet Pizzas", "order": 8 },
    { "id": "cat-new-indian-mains", "name": "Mains - Indian Cuisine", "icon": "🍛", "subtitle": "Royal Curries, Paneer & Kaju Specialties", "order": 9 },
    { "id": "cat-new-oriental-mains", "name": "Oriental Cuisine (Mains)", "icon": "🥡", "subtitle": "Authentic Burmese Khow Suey & Thai Curries", "order": 10 },
    { "id": "cat-new-arabic", "name": "Arabic Cuisine", "icon": "🧆", "subtitle": "Hummus, Falafel Pockets & Grand Feast Platters", "order": 11 },
    { "id": "cat-new-italian-mains", "name": "Italian Main Course", "icon": "🍝", "subtitle": "Grilled Cottage Cheese & Herb Steaks", "order": 12 },
    { "id": "cat-new-sizzler", "name": "Sizzler", "icon": "♨️", "subtitle": "Served with Butter Tossed Rice, Veggies, Spinach & Fries", "order": 13 },
    { "id": "cat-new-fondue", "name": "Fondue", "icon": "🫕", "subtitle": "Warm Melted Cheese Pots with Artisan Accompaniments", "order": 14 },
    { "id": "cat-new-pasta", "name": "Pasta", "icon": "🍝", "subtitle": "Choice of Penne, Spaghetti, Macaroni & Rich Sauces", "order": 15 },
    { "id": "cat-new-risotto", "name": "Risotto", "icon": "🍚", "subtitle": "Slow-Simmered Arborio Rice Delicacies", "order": 16 },
    { "id": "cat-new-baked-dish", "name": "Baked Dish", "icon": "🍲", "subtitle": "Golden Baked Mac & Cheese and Lasagne Casseroles", "order": 17 },
    { "id": "cat-new-rice-noodles", "name": "Rice and Noodles", "icon": "🍜", "subtitle": "Wok-Tossed Fried Rice, Hakka Noodles & Biryanis", "order": 18 },
    { "id": "cat-new-daal", "name": "Daal", "icon": "🥘", "subtitle": "Desi Ghee Tempered Dal Tadka & Slow-Cooked Dal Makhani", "order": 19 },
    { "id": "cat-new-sides-breads", "name": "Sides & Breads", "icon": "🫓", "subtitle": "Fresh Tandoori Rotis, Naans, Parathas & Papads", "order": 20 },
    { "id": "cat-new-raita", "name": "Raita", "icon": "🥣", "subtitle": "Cooling Chilled Yogurt Preparations & Buttermilk", "order": 21 },
    { "id": "cat-new-desserts", "name": "Desserts", "icon": "🍰", "subtitle": "Royal Shahi Tukda, Phirni & Sizzling Brownies", "order": 22 },
    { "id": "cat-new-hot-coffee", "name": "Hot Coffee", "icon": "☕", "subtitle": "Artisan Arabica Espressos, Cappuccinos & Lattes", "order": 23 },
    { "id": "cat-new-iced-coffee", "name": "Iced Coffee", "icon": "🧊", "subtitle": "Chilled Cold Brews, Tonics, Affogato & Iced Lattes", "order": 24 },
    { "id": "cat-new-manual-brew", "name": "Manual Brew", "icon": "☕", "subtitle": "V60 Pour Over, AeroPress, Syphon & French Press", "order": 25 },
    { "id": "cat-new-frappes", "name": "Frappes", "icon": "🥤", "subtitle": "Blended Iced Frappes with Rich Flavors", "order": 26 },
    { "id": "cat-new-ice-cream-blends", "name": "Ice-Cream Blends", "icon": "🍨", "subtitle": "Thick Ice Cream Blends with Decadent Mix-ins", "order": 27 },
    { "id": "cat-new-shakes", "name": "Shakes", "icon": "🥛", "subtitle": "Creamy Thick Milkshakes", "order": 28 },
    { "id": "cat-new-hot-chocolate", "name": "Hot Chocolate", "icon": "🍫", "subtitle": "Velvety Belgian Hot Chocolates", "order": 29 },
    { "id": "cat-new-ice-teas", "name": "Ice Teas", "icon": "🧋", "subtitle": "Crisp Chilled Fruit & Herb Infused Iced Teas", "order": 30 },
    { "id": "cat-new-mocktails", "name": "Mocktails", "icon": "🍹", "subtitle": "Crafted Refreshing Signature Mocktails & Mojitos", "order": 31 }
]

with open('D:/la-mensa-menu-main/data/db.json', 'r', encoding='utf-8') as f:
    db = json.load(f)

existing_cats = db.get('categories', [])

# 1. Tag all existing categories as Regular Menu categories
for c in existing_cats:
    if not c.get('id', '').startswith('cat-new-'):
        c['menuIds'] = ['menu-regular']

# 2. Add New Menu categories (tagged as Special Menu categories)
# Keep only original cats + new cats
clean_cats = [c for c in existing_cats if not c.get('id', '').startswith('cat-new-')]

for nc in NEW_CATEGORIES:
    clean_cats.append({
        "id": nc["id"],
        "name": nc["name"],
        "icon": nc["icon"],
        "subtitle": nc["subtitle"],
        "order": nc["order"],
        "isShown": True,
        "isActive": True,
        "menuIds": ["menu-special"],
        "defaultImage": "https://i.ibb.co/hjDxVTw/Delicious-Food-Placeholder-Menu.png"
    })

db['categories'] = clean_cats
print(f"Total categories now: {len(clean_cats)} (Original: {len(existing_cats)}, New: {len(NEW_CATEGORIES)})")

# 3. Map dishes in Special Menu to their corresponding New Categories
items = db.get('items', [])

# Matching rules for Special Menu dishes to their new categories
def get_new_category_id(dish):
    name = dish.get('name', '').lower()
    desc = (dish.get('description', '')).lower()
    old_cat = dish.get('categoryId', '')

    # Soups
    if 'soup' in name or old_cat == 'cat-soups' or 'consomme' in desc or 'khow suey' in name:
        if 'burmese' not in name:
            return 'cat-new-soups'

    # Salads
    if 'salad' in name or old_cat == 'cat-salads':
        return 'cat-new-salads'

    # Mexican
    if 'nachos' in name or 'burrito' in name:
        return 'cat-new-mexican'

    # Western Appetizers
    if 'mushroom' in name and ('sautéed' in name or 'saute' in name):
        return 'cat-new-appetizers'
    if 'peri peri cottage cheese' in name or 'cheese corn ball' in name:
        return 'cat-new-appetizers'

    # Tandoor Se
    if old_cat == 'cat-tandoor' or 'tikka' in name or 'kebab' in name or 'banjara' in name or 'chermoula' in name or 'soya chaap' in name or 'tandoori platter' in name:
        if 'pizza' not in name and 'biryani' not in name:
            return 'cat-new-tandoor'

    # Breads & Bruschetta
    if 'bruschetta' in name or 'garlic bread' in name:
        return 'cat-new-breads-bruschetta'

    # Pizza
    if 'pizza' in name or old_cat == 'cat-pizza':
        return 'cat-new-pizza'

    # Sizzler
    if 'sizzler' in name or old_cat == 'cat-1791451354388':
        if 'brownie' not in name:
            return 'cat-new-sizzler'

    # Fondue
    if 'fondue' in name:
        return 'cat-new-fondue'

    # Pasta
    if 'pasta' in name or 'alfredo' in name or 'mafia' in name or 'arrabiata' in name or 'aglio' in name or 'pomodoro' in name or 'pesto' in name:
        if 'pizza' not in name:
            return 'cat-new-pasta'

    # Risotto
    if 'risotto' in name:
        return 'cat-new-risotto'

    # Baked Dish
    if 'baked' in name or 'mac and cheese' in name or 'lasagne' in name:
        if 'lasagna paneer' not in name:
            return 'cat-new-baked-dish'

    # Oriental Mains vs Starters
    if 'burmese khow suey' in name or 'thai curry' in name:
        return 'cat-new-oriental-mains'
    if 'hot garlic sauce' in name:
        return 'cat-new-oriental-mains'
    if old_cat == 'cat-chinese':
        if 'fried rice' in name or 'noodles' in name or 'chop suey' in name:
            return 'cat-new-rice-noodles'
        return 'cat-new-oriental-chinese'

    # Arabic
    if 'hummus' in name or 'falafel' in name or old_cat == 'cat-lebanese-sizzler':
        return 'cat-new-arabic'

    # Italian Mains
    if 'grilled cottage cheese' in name or 'spinach cottage cheese steak' in name:
        return 'cat-new-italian-mains'

    # Daal
    if 'dal ' in name or name.startswith('dal') or 'daal' in name:
        if 'khichdi' not in name:
            return 'cat-new-daal'

    # Rice and Noodles
    if 'rice' in name or 'noodles' in name or 'khichdi' in name or 'pulao' in name or 'biryani' in name:
        return 'cat-new-rice-noodles'

    # Sides & Breads (Tandoori Roti, Naan, Paratha, Kulcha, Roomali, Papad)
    if 'roti' in name or 'naan' in name or 'paratha' in name or 'kulcha' in name or 'papad' in name or old_cat == 'cat-breads':
        return 'cat-new-sides-breads'

    # Raita
    if 'raita' in name or 'curd' in name or 'butter milk' in name:
        return 'cat-new-raita'

    # Desserts
    if old_cat == 'cat-desserts' or 'tukda' in name or 'phirni' in name or 'sundae' in name or 'brownie' in name:
        return 'cat-new-desserts'

    # Hot Coffee
    if old_cat == 'cat-coffee' or name in ['espresso', 'caffe americano', 'caffe romano', 'caffe macchiato', 'cappuccino', 'biscoff cappuccino', 'caffe latte', 'cinnamon latte', 'caffe mocha', 'cardamom mocha', 'cortado', 'flat white']:
        return 'cat-new-hot-coffee'

    # Iced Coffee
    if old_cat == 'cat-1791455573207' or 'cold brew' in name or 'affogato' in name or 'cold coffee' in name or name.startswith('ice ') or 'espresso tonic' in name:
        return 'cat-new-iced-coffee'

    # Manual Brew
    if old_cat == 'cat-1791456035693' or 'pour over' in name or 'aeropress' in name or 'syphon' in name or 'french press' in name or 'eye coffee' in name:
        return 'cat-new-manual-brew'

    # Frappes
    if old_cat == 'cat-1791456309169' or 'frappe' in name:
        return 'cat-new-frappes'

    # Ice Cream Blends
    if old_cat == 'cat-1791456648428' or 'blend' in name:
        return 'cat-new-ice-cream-blends'

    # Shakes
    if old_cat == 'cat-1791457069283' or 'shake' in name:
        return 'cat-new-shakes'

    # Hot Chocolate
    if old_cat == 'cat-1791457269174' or 'hot chocolate' in name:
        return 'cat-new-hot-chocolate'

    # Ice Teas
    if old_cat == 'cat-1791457426923' or 'ice tea' in name:
        return 'cat-new-ice-teas'

    # Mocktails
    if old_cat == 'cat-mocktails' or 'cooler' in name or 'mojito' in name or 'breeza' in name or 'lagoon' in name or 'soda' in name or 'potion' in name:
        return 'cat-new-mocktails'

    # Indian Mains (Default for curry/paneer/veg)
    return 'cat-new-indian-mains'

special_updated = 0
for item in items:
    m_ids = item.get('menuIds', [])
    if 'menu-special' in m_ids:
        new_cat = get_new_category_id(item)
        item['categoryId'] = new_cat
        special_updated += 1

print(f"Updated {special_updated} Special Menu dishes with their dedicated New Categories!")

# Save to db.json
with open('D:/la-mensa-menu-main/data/db.json', 'w', encoding='utf-8') as f:
    json.dump(db, f, indent=2, ensure_ascii=False)
print("Saved to D:/la-mensa-menu-main/data/db.json")

# Sync to Firebase RTDB
cloud_url = 'https://la-mensa-menu-default-rtdb.firebaseio.com/menu.json'
put_data = json.dumps(db).encode('utf-8')
put_req = urllib.request.Request(cloud_url, data=put_data, headers={'Content-Type': 'application/json'}, method='PUT')
try:
    with urllib.request.urlopen(put_req, timeout=30) as res:
        print(f"Successfully synced entire updated categories and dishes to Firebase RTDB! Status: {res.status}")
except Exception as e:
    print(f"Error updating Firebase: {e}")
