import json

with open('D:/la-mensa-menu-main/data/db.json', 'r', encoding='utf-8') as f:
    db = json.load(f)

items = db.get('items', [])
special = [i for i in items if 'menu-special' in i.get('menuIds', [])]
regular = [i for i in items if 'menu-regular' in i.get('menuIds', [])]

for c in db.get('categories', []):
    s = len([i for i in special if i.get('categoryId') == c['id']])
    r = len([i for i in regular if i.get('categoryId') == c['id']])
    print(f"{c['name']} ({c['id']}): Special={s}, Regular={r}")
