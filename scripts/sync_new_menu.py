# -*- coding: utf-8 -*-
import json
import re
import urllib.request
import time
from new_menu_data import NEW_MENU_ITEMS

def normalize(s):
    if not s:
        return ""
    # remove punctuation, multiple spaces, lowercase
    s = s.lower()
    s = re.sub(r'[^a-z0-9]', ' ', s)
    return " ".join(s.split())

# Load local db.json
with open('D:/la-mensa-menu-main/data/db.json', 'r', encoding='utf-8') as f:
    local_db = json.load(f)

# Fetch cloud data
cloud_url = "https://la-mensa-menu-default-rtdb.firebaseio.com/menu.json"
try:
    req = urllib.request.Request(cloud_url, headers={'User-Agent': 'Mozilla/5.0'})
    with urllib.request.urlopen(req, timeout=10) as response:
        cloud_data = json.loads(response.read().decode('utf-8'))
        print(f"Fetched live Firebase RTDB: {len(cloud_data.get('items', []))} items")
except Exception as e:
    print(f"Using local db due to error fetching Firebase: {e}")
    cloud_data = local_db

db = cloud_data
existing_items = db.get('items', [])
categories = db.get('categories', [])

cat_default_images = {c['id']: c.get('defaultImage') or c.get('image') or '' for c in categories}

matched_count = 0
new_items_added = []
special_dish_ids = set()

# Index existing items by normalized name
norm_map = {}
for item in existing_items:
    n = normalize(item.get('name', ''))
    norm_map[n] = item

for idx, new_item in enumerate(NEW_MENU_ITEMS):
    new_norm = normalize(new_item['name'])
    matched = norm_map.get(new_norm)
    
    # Try fuzzy / substring match if exact normalized match fails
    if not matched:
        for n, item in norm_map.items():
            # if one is substring of other or word overlap > 80%
            words_a = set(new_norm.split())
            words_b = set(n.split())
            overlap = words_a.intersection(words_b)
            if len(overlap) >= 2 and (len(overlap) / max(len(words_a), len(words_b)) >= 0.6):
                matched = item
                break

    if matched:
        matched_count += 1
        # Update existing item with correct name, price, description and category
        matched['name'] = new_item['name']
        matched['price'] = new_item['price']
        matched['description'] = new_item['description']
        matched['categoryId'] = new_item['category']
        matched['veg'] = True
        matched['isVeg'] = True
        matched['isAvailable'] = True
        
        # Ensure menuIds contains menu-special and menu-regular
        m_ids = matched.get('menuIds', [])
        if not isinstance(m_ids, list):
            m_ids = ['menu-regular']
        if 'menu-special' not in m_ids:
            m_ids.append('menu-special')
        if 'menu-regular' not in m_ids:
            m_ids.append('menu-regular')
        matched['menuIds'] = m_ids
        special_dish_ids.add(matched['id'])
    else:
        # Create fresh dish
        new_id = f"dish-special-{int(time.time()*1000) % 1000000}-{idx:03d}"
        img = cat_default_images.get(new_item['category'], 'https://i.ibb.co/hjDxVTw/Delicious-Food-Placeholder-Menu.png')
        fresh_dish = {
            "id": new_id,
            "name": new_item['name'],
            "price": new_item['price'],
            "description": new_item['description'],
            "categoryId": new_item['category'],
            "isAvailable": True,
            "veg": True,
            "isVeg": True,
            "image": img,
            "menuIds": ['menu-special', 'menu-regular'],
            "spicyLevel": 0
        }
        existing_items.append(fresh_dish)
        special_dish_ids.add(new_id)
        new_items_added.append(fresh_dish)

# For items that are NOT in special_dish_ids, remove 'menu-special' so Naya Menu is clean!
removed_from_special = 0
for item in existing_items:
    if item['id'] not in special_dish_ids:
        m_ids = item.get('menuIds', ['menu-regular'])
        if 'menu-special' in m_ids:
            item['menuIds'] = [m for m in m_ids if m != 'menu-special']
            if not item['menuIds']:
                item['menuIds'] = ['menu-regular']
            removed_from_special += 1

print(f"Summary:")
print(f"- Total new menu items from sheets: {len(NEW_MENU_ITEMS)}")
print(f"- Matched & updated with sheet price & corrected spelling: {matched_count}")
print(f"- Fresh dishes created: {len(new_items_added)}")
print(f"- Non-sheet dishes cleanly removed from Special Menu: {removed_from_special}")
print(f"- Total items now in Special Menu (Naya Menu): {len(special_dish_ids)}")
print(f"- Total database items across all menus: {len(existing_items)}")

# Save to local db.json
db['items'] = existing_items
with open('D:/la-mensa-menu-main/data/db.json', 'w', encoding='utf-8') as f:
    json.dump(db, f, indent=2, ensure_ascii=False)
print("Saved to D:/la-mensa-menu-main/data/db.json")

# Push to Firebase RTDB
put_data = json.dumps(db).encode('utf-8')
put_req = urllib.request.Request(cloud_url, data=put_data, headers={'Content-Type': 'application/json'}, method='PUT')
try:
    with urllib.request.urlopen(put_req, timeout=30) as res:
        print(f"Successfully synced entire updated database to Firebase RTDB! Status: {res.status}")
except Exception as e:
    print(f"Firebase PUT error: {e}")
