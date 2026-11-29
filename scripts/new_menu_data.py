# -*- coding: utf-8 -*-
import json
import re
import urllib.request

# Complete transcription of all 242 items from the 13 WhatsApp menu images
NEW_MENU_ITEMS = [
    # --- SOUPS (cat-soups) ---
    {
        "category": "cat-soups",
        "name": "Lemon Coriander Soup",
        "description": "A clear vegetable soup flavoured with lemon & fresh coriander leaves",
        "price": 299,
        "isVeg": True
    },
    {
        "category": "cat-soups",
        "name": "Tom Yum Thai Soup",
        "description": "Spicy & sour soup with fragrant spices & herbs, lemongrass, kaffir lime leaves & galangal",
        "price": 299,
        "isVeg": True
    },
    {
        "category": "cat-soups",
        "name": "Khow Suey Soup",
        "description": "Rich and creamy yet tangy and savory Thai coconut flavoured soup",
        "price": 399,
        "isVeg": True
    },
    {
        "category": "cat-soups",
        "name": "Almond Broccoli Soup",
        "description": "Protein-rich creamy soup with delicious nutty roasted almond flavor",
        "price": 399,
        "isVeg": True
    },
    {
        "category": "cat-soups",
        "name": "Hot & Sour Soup",
        "description": "A lot of fresh vegetables with hot soy sauce, vinegar and crushed pepper",
        "price": 299,
        "isVeg": True
    },
    {
        "category": "cat-soups",
        "name": "Dumpling Soup",
        "description": "Mildly spiced carrot & tangy orange made with vegetable stock served with a side of cheese bread",
        "price": 299,
        "isVeg": True
    },
    {
        "category": "cat-soups",
        "name": "Broccoli & Cheddar Soup",
        "description": "Rich broccoli & cheddar soup served with crisp lavash topped with cream cheese",
        "price": 399,
        "isVeg": True
    },
    {
        "category": "cat-soups",
        "name": "Tomato Basil Soup",
        "description": "Rich & fragrant slow-simmered tomato soup served with crunchy breadsticks",
        "price": 299,
        "isVeg": True
    },
    {
        "category": "cat-soups",
        "name": "Manchow Soup",
        "description": "The all-time favourite Chinese soup with soy, chilli, veggies and crispy fried noodles",
        "price": 299,
        "isVeg": True
    },
    {
        "category": "cat-soups",
        "name": "Hot Garlic Soup",
        "description": "Assorted fresh vegetables stewed in a hot tangy consomme",
        "price": 299,
        "isVeg": True
    },

    # --- SALADS (cat-salads) ---
    {
        "category": "cat-salads",
        "name": "Garden Fresh Salad",
        "description": "Assorted seasonal fresh green garden vegetables served with lemon wedges",
        "price": 199,
        "isVeg": True
    },
    {
        "category": "cat-salads",
        "name": "Caesar Salad",
        "description": "Crisp fresh lettuce and herb croutons tossed in rich homemade Caesar dressing",
        "price": 369,
        "isVeg": True
    },
    {
        "category": "cat-salads",
        "name": "Watermelon Feta Salad",
        "description": "Juicy watermelon slices with salty crumbled feta and fresh mint over extra virgin olive oil & balsamic glaze",
        "price": 399,
        "isVeg": True
    },
    {
        "category": "cat-salads",
        "name": "Avocado Fattoush Salad",
        "description": "Bell peppers, onion, cucumber & Parmesan cheese croutons in tangy lemon dressing topped with fresh avocado slices",
        "price": 499,
        "isVeg": True
    },
    {
        "category": "cat-salads",
        "name": "Hot Antipasti Salad",
        "description": "Sautéed exotic vegetables finished with aged balsamic glaze and parmesan",
        "price": 499,
        "isVeg": True
    },

    # --- APPETIZERS: WESTERN CUISINE (cat-titbits) ---
    {
        "category": "cat-titbits",
        "name": "Sautéed Mushroom",
        "description": "Tender button mushrooms sautéed in garlic herb butter with black pepper",
        "price": 399,
        "isVeg": True
    },
    {
        "category": "cat-titbits",
        "name": "Peri Peri Cottage Cheese",
        "description": "Golden fried chunks of fresh paneer tossed in fiery peri peri seasoning and sauce",
        "price": 499,
        "isVeg": True
    },
    {
        "category": "cat-titbits",
        "name": "Cheese Corn Balls",
        "description": "Crispy golden croquettes filled with melted cheese, sweet corn, chilli & jalapenos",
        "price": 499,
        "isVeg": True
    },

    # --- MEXICAN (cat-fondue-mexican) ---
    {
        "category": "cat-fondue-mexican",
        "name": "Tex Mex Nachos",
        "description": "Crispy corn nachos chips topped with shredded lettuce, salsa, refried beans, sour cream & warm liquid cheese",
        "price": 499,
        "isVeg": True
    },
    {
        "category": "cat-fondue-mexican",
        "name": "Burrito Bowl",
        "description": "Zesty cilantro & paprika rice layered with kidney beans, crisp salad veggies, pico de gallo and sour cream",
        "price": 529,
        "isVeg": True
    },
    {
        "category": "cat-fondue-mexican",
        "name": "Nachos Platter",
        "description": "Generous platter of loaded tortilla chips served with refried beans, cheese sauce, salsa and jalapenos",
        "price": 649,
        "isVeg": True
    },

    # --- ORIENTAL & CHINESE CUISINE (cat-chinese) ---
    {
        "category": "cat-chinese",
        "name": "Veg. Manchurian",
        "description": "Everyone's all-time favourite Indo-Chinese crispy vegetable balls in savory dark soy-garlic gravy",
        "price": 369,
        "isVeg": True
    },
    {
        "category": "cat-chinese",
        "name": "Thread Paneer (Must Try)",
        "description": "Our chef's highly recommended specialty: succulent paneer fingers wrapped in crispy golden wonton threads",
        "price": 499,
        "isVeg": True
    },
    {
        "category": "cat-chinese",
        "name": "Chilli Cottage Cheese",
        "description": "Fried paneer chunks tossed with bell peppers, onions and green chillies in spicy garlic sauce",
        "price": 459,
        "isVeg": True
    },
    {
        "category": "cat-chinese",
        "name": "Thai Chilli Cottage Cheese",
        "description": "Fried paneer cooked in spicy chilli garlic sauce infused with coconut sauce, curry paste & spice powder",
        "price": 459,
        "isVeg": True
    },
    {
        "category": "cat-chinese",
        "name": "Thai Veg Crispy",
        "description": "Batter-fried baton vegetables stir-fried in fragrant coconut green chilli sauce",
        "price": 349,
        "isVeg": True
    },
    {
        "category": "cat-chinese",
        "name": "Crispy Lotus Stem with Curry Leaves & Black Pepper",
        "description": "Crispy crunchy lotus root slices tossed with fragrant curry leaves and freshly cracked black pepper",
        "price": 499,
        "isVeg": True
    },
    {
        "category": "cat-chinese",
        "name": "Veg Crispy (Red / Green)",
        "description": "Crunchy batter-fried baton vegetables stir-fried in spicy soy chilli sauce",
        "price": 349,
        "isVeg": True
    },
    {
        "category": "cat-chinese",
        "name": "American Corn Salt & Pepper",
        "description": "Crisp fried sweet corn tossed with tri-color bell peppers, spring onion and cracked peppercorns",
        "price": 369,
        "isVeg": True
    },
    {
        "category": "cat-chinese",
        "name": "Butter Garlic Vegetable",
        "description": "Our chef's highly recommended medley of garden vegetables sautéed in aromatic garlic butter",
        "price": 429,
        "isVeg": True
    },

    # --- TANDOOR SE (cat-tandoor) ---
    {
        "category": "cat-tandoor",
        "name": "Chermoula Paneer",
        "description": "Chef's highly recommended: cottage cheese marinated in fragrant North African chermoula herbs and grilled",
        "price": 519,
        "isVeg": True
    },
    {
        "category": "cat-tandoor",
        "name": "Paneer Banjara",
        "description": "Chunks of paneer marinated in spicy yellow yoghurt, garlic and Indian herbs, grilled in tandoor",
        "price": 519,
        "isVeg": True
    },
    {
        "category": "cat-tandoor",
        "name": "Paneer Jalapeno Tikka",
        "description": "Cottage cheese skewers marinated with fiery Mexican jalapenos and rich tandoori spices",
        "price": 519,
        "isVeg": True
    },
    {
        "category": "cat-tandoor",
        "name": "Pahadi Paneer Tikka",
        "description": "Succulent paneer cubes marinated in mountain mint, coriander and green chilli paste",
        "price": 519,
        "isVeg": True
    },
    {
        "category": "cat-tandoor",
        "name": "Awadhi Seekh Kebab",
        "description": "Finely minced fresh vegetables and spices threaded into skewers and char-grilled in tandoor",
        "price": 505,
        "isVeg": True
    },
    {
        "category": "cat-tandoor",
        "name": "Velvet Seekh Kebab",
        "description": "Melt-in-mouth soft vegetable and cheese seekh kebabs subtly spiced and golden grilled",
        "price": 549,
        "isVeg": True
    },
    {
        "category": "cat-tandoor",
        "name": "Lasooni Broccoli",
        "description": "Fresh broccoli florets marinated in wholesome garlic spiced yoghurt and grilled in tandoor",
        "price": 519,
        "isVeg": True
    },
    {
        "category": "cat-tandoor",
        "name": "Mushroom Bharwan (Parloopt)",
        "description": "Juicy button mushrooms stuffed with spiced cheese and herbs, char-grilled in tandoor",
        "price": 519,
        "isVeg": True
    },
    {
        "category": "cat-tandoor",
        "name": "Tandoori Platter (21 Pcs)",
        "description": "Grand feast of chef's finest tandoori assortment: Paneer Tikka, Seekh Kebab, Soya Chaap & Mushrooms",
        "price": 1199,
        "isVeg": True
    },
    {
        "category": "cat-tandoor",
        "name": "Paneer Tikka",
        "description": "Classic tender cottage cheese cubes marinated in spiced mustard oil yoghurt and roasted in clay oven",
        "price": 519,
        "isVeg": True
    },
    {
        "category": "cat-tandoor",
        "name": "Lasooni Paneer Tikka",
        "description": "Chunks of paneer marinated with roasted crushed garlic and aromatic tandoori masala",
        "price": 519,
        "isVeg": True
    },
    {
        "category": "cat-tandoor",
        "name": "Soya Chaap Tikka",
        "description": "Protein-rich soya chaap skewers marinated in rich yoghurt spices and roasted in tandoor",
        "price": 519,
        "isVeg": True
    },
    {
        "category": "cat-tandoor",
        "name": "Chef's Special Mushroom",
        "description": "Fresh button mushrooms coated in signature house tandoori glaze and slow-roasted",
        "price": 569,
        "isVeg": True
    },
    {
        "category": "cat-tandoor",
        "name": "LM Chef Special Paneer",
        "description": "Chef's secret marinade layered over royal cottage cheese slices grilled to perfection",
        "price": 569,
        "isVeg": True
    },

    # --- BREADS & BRUSCHETTA (cat-titbits / cat-pizza) ---
    {
        "category": "cat-titbits",
        "name": "Cheese Garlic Bread",
        "description": "Fresh toasted baguette slices brushed with fragrant garlic butter and loaded with melted mozzarella",
        "price": 319,
        "isVeg": True
    },
    {
        "category": "cat-titbits",
        "name": "Vegetables Bruschetta",
        "description": "Crisp toasted Italian bread topped with marinated diced tomatoes, basil, garlic and olive oil",
        "price": 369,
        "isVeg": True
    },
    {
        "category": "cat-titbits",
        "name": "Avocado Bruschetta",
        "description": "Crusty toasted bread topped with creamy seasoned avocado mash, cherry tomatoes and herbs",
        "price": 469,
        "isVeg": True
    },
    {
        "category": "cat-titbits",
        "name": "LM Smoky Garlic Bread",
        "description": "Chef's signature smoky charcoal-fired garlic bread loaded with blend of artisan cheeses",
        "price": 389,
        "isVeg": True
    },

    # --- PIZZA (Choice of Neapolitan & Thin Crust) (cat-pizza) ---
    {
        "category": "cat-pizza",
        "name": "Classic Italian Margherita Pizza",
        "description": "Authentic marinara sauce, fresh mozzarella cheese, sweet cherry tomatoes and aromatic basil leaves",
        "price": 649,
        "isVeg": True
    },
    {
        "category": "cat-pizza",
        "name": "Basil Pesto Pizza",
        "description": "Pesto sauce base, mozzarella cheese, onion relish, tender broccoli, black olives and cherry tomatoes",
        "price": 799,
        "isVeg": True
    },
    {
        "category": "cat-pizza",
        "name": "Bianco Pizza",
        "description": "Marinara sauce, artichokes, cherry tomatoes, feta cheese, smoked cheese and fresh arugula",
        "price": 799,
        "isVeg": True
    },
    {
        "category": "cat-pizza",
        "name": "LM Special Cheese Garden Fresh Pizza",
        "description": "Chef special sauce, cherry tomatoes, mascarpone cheese, parmesan cheese and peppery arugula",
        "price": 799,
        "isVeg": True
    },
    {
        "category": "cat-pizza",
        "name": "Four Cheese Pizza",
        "description": "Decadent quartet of cheeses: rich feta cheese, smoked cheese, ricotta cheese and mozzarella",
        "price": 899,
        "isVeg": True
    },
    {
        "category": "cat-pizza",
        "name": "Peri Peri Paneer Pizza",
        "description": "Marinara sauce, onion, bell pepper, tomato, black olives, spicy peri peri paneer, garlic and green chilli",
        "price": 769,
        "isVeg": True
    },
    {
        "category": "cat-pizza",
        "name": "Sundried Tomato Pesto Pizza",
        "description": "Sundried tomato pesto sauce base, mozzarella & cheddar cheese topped with fresh exotic vegetables",
        "price": 749,
        "isVeg": True
    },
    {
        "category": "cat-pizza",
        "name": "Veg Exotica Pizza",
        "description": "Pizza sauce, mozzarella cheese, crunchy onion, French beans, bell peppers, black olives and Italian herbs",
        "price": 799,
        "isVeg": True
    },
    {
        "category": "cat-pizza",
        "name": "Mexican Delight Pizza",
        "description": "Zesty Mexican sauce, refried baked beans, exotic veggies, sweet corn, sundried tomato, mozzarella & cheddar cheese",
        "price": 969,
        "isVeg": True
    },
    {
        "category": "cat-pizza",
        "name": "RRR Pizza",
        "description": "Chef's special blockbuster three-flavor pizza loaded with royal toppings and gourmet cheese",
        "price": 799,
        "isVeg": True
    },
    {
        "category": "cat-pizza",
        "name": "Spinach Basil Pesto Pizza",
        "description": "Pesto sauce, mozzarella & cheddar cheese, garlic, baby spinach, parmesan cheese, bell pepper, corn and olives",
        "price": 649,
        "isVeg": True
    },
    {
        "category": "cat-pizza",
        "name": "Tandoori Paneer Delight Pizza",
        "description": "Marinara sauce, mozzarella cheese, smoky tandoori paneer, bell pepper, garlic, black olives, onion and fresh coriander",
        "price": 649,
        "isVeg": True
    },
    {
        "category": "cat-pizza",
        "name": "Mushroom Right Pizza",
        "description": "Marinara sauce, roasted garlic, fresh green chilli and pan-sautéed mushrooms with mozzarella",
        "price": 649,
        "isVeg": True
    },
    {
        "category": "cat-pizza",
        "name": "Broccoli Corn Cheese Pizza",
        "description": "Marinara sauce, mozzarella cheese, broccoli florets, sweet American corn, cherry tomato and onions",
        "price": 649,
        "isVeg": True
    },
    {
        "category": "cat-pizza",
        "name": "Your Choice Pizza (Any 5 Toppings)",
        "description": "Signature pizza sauce, mozzarella cheese, customized with your choice of any 5 fresh toppings",
        "price": 999,
        "isVeg": True
    },
    {
        "category": "cat-pizza",
        "name": "Cilantro Chilli Pesto Pizza",
        "description": "Zesty cilantro pesto sauce, mozzarella & cheddar cheese, cottage cheese, bell peppers & sliced onions",
        "price": 549,
        "isVeg": True
    },

    # --- MAINS: INDIAN CUISINE (cat-main) ---
    {
        "category": "cat-main",
        "name": "Veg Kolhapuri",
        "description": "Fiery and robust mixed vegetable curry cooked in authentic Maharashtrian Kolhapuri spices",
        "price": 379,
        "isVeg": True
    },
    {
        "category": "cat-main",
        "name": "Veg Keema Masala",
        "description": "Minced garden vegetables and soy granules slow-cooked in spicy onion-tomato masala",
        "price": 469,
        "isVeg": True
    },
    {
        "category": "cat-main",
        "name": "Veg Laziz",
        "description": "Exquisite combination of assorted vegetables simmered in creamy rich Mughlai gravy",
        "price": 469,
        "isVeg": True
    },
    {
        "category": "cat-main",
        "name": "Veg Jaipuri",
        "description": "Rajasthani specialty of seasonal vegetables and roasted crushed papad in spicy red gravy",
        "price": 469,
        "isVeg": True
    },
    {
        "category": "cat-main",
        "name": "Veg Diwani Handi",
        "description": "Assorted garden vegetables cooked in traditional clay pot with spinach and rich brown gravy",
        "price": 399,
        "isVeg": True
    },
    {
        "category": "cat-main",
        "name": "Veg Sesame Kofta",
        "description": "Crispy vegetable dumplings coated with roasted sesame seeds simmered in creamy gravy",
        "price": 569,
        "isVeg": True
    },
    {
        "category": "cat-main",
        "name": "Kaju Kofta",
        "description": "Melt-in-mouth cashew and cottage cheese koftas simmered in luscious shahi saffron gravy",
        "price": 469,
        "isVeg": True
    },
    {
        "category": "cat-main",
        "name": "Kaju Curry / Masala",
        "description": "Whole golden roasted cashews simmered in rich velvety onion-tomato and cashew gravy",
        "price": 569,
        "isVeg": True
    },
    {
        "category": "cat-main",
        "name": "Kaju Paneer / Cheese",
        "description": "Whole cashews and fresh cottage cheese cooked in creamy makhani butter gravy",
        "price": 569,
        "isVeg": True
    },
    {
        "category": "cat-main",
        "name": "Paneer Lababdar",
        "description": "Succulent paneer cubes simmered in spiced tomato and onion gravy finished with grated paneer",
        "price": 489,
        "isVeg": True
    },
    {
        "category": "cat-main",
        "name": "Lasagna Paneer Masala",
        "description": "Innovative Italian-Indian fusion with layered paneer sheets baked in rich makhani gravy and cheese",
        "price": 599,
        "isVeg": True
    },
    {
        "category": "cat-main",
        "name": "Paneer Khurchan",
        "description": "Tawa-scraped shredded paneer tossed with tri-color capsicum, tomatoes and freshly pounded spices",
        "price": 489,
        "isVeg": True
    },
    {
        "category": "cat-main",
        "name": "Paneer Pasanda",
        "description": "Stuffed paneer sandwiches shallow-fried and simmered in aromatic royal cashew-cardamom gravy",
        "price": 489,
        "isVeg": True
    },
    {
        "category": "cat-main",
        "name": "Paneer Angara",
        "description": "Fiery charcoal-smoked cottage cheese curry with red chillies, whole spices and ginger juliennes",
        "price": 499,
        "isVeg": True
    },
    {
        "category": "cat-main",
        "name": "Lasooni Paneer",
        "description": "Paneer cubes simmered in burnt golden garlic and creamy green spinach-herb gravy",
        "price": 489,
        "isVeg": True
    },
    {
        "category": "cat-main",
        "name": "Paneer Butter Masala",
        "description": "All-time favourite tender paneer cubes in silky, mildly sweet buttery tomato gravy",
        "price": 489,
        "isVeg": True
    },
    {
        "category": "cat-main",
        "name": "Paneer Mughlai",
        "description": "Royal preparation of paneer cooked with ground dry fruits, saffron and rich white gravy",
        "price": 499,
        "isVeg": True
    },
    {
        "category": "cat-main",
        "name": "LM Chef's Special Sabji",
        "description": "Chef's signature exclusive hand-crafted preparation made with secret royal spices and fresh ingredients",
        "price": 599,
        "isVeg": True
    },

    # --- ORIENTAL CUISINE: MAINS (cat-chinese) ---
    {
        "category": "cat-chinese",
        "name": "Hot Garlic Sauce with Veg",
        "description": "Crisp stir-fried garden vegetables cooked in zesty hot garlic sauce",
        "price": 346,
        "isVeg": True
    },
    {
        "category": "cat-chinese",
        "name": "Hot Garlic Sauce with Paneer",
        "description": "Fresh cottage cheese cubes tossed in spicy pungent garlic chilli sauce",
        "price": 399,
        "isVeg": True
    },
    {
        "category": "cat-chinese",
        "name": "Burmese Khow Suey (Rice / Noodles)",
        "description": "Aromatic Burmese spiced coconut milk curry served with noodles or rice and an array of crunchy condiments",
        "price": 799,
        "isVeg": True
    },
    {
        "category": "cat-chinese",
        "name": "Thai Curry (Red / Green)",
        "description": "Authentic coconut milk curry with Thai basil, bamboo shoots, galangal and lemongrass served with steamed rice",
        "price": 599,
        "isVeg": True
    },

    # --- ARABIC CUISINE (cat-lebanese-sizzler) ---
    {
        "category": "cat-lebanese-sizzler",
        "name": "Hummus with Pita",
        "description": "Traditional velvety chickpea and tahini hummus drizzled with extra virgin olive oil, served with warm pita bread",
        "price": 369,
        "isVeg": True
    },
    {
        "category": "cat-lebanese-sizzler",
        "name": "Falafel Pita Pocket",
        "description": "Crispy golden herb falafels, Arabic hummus, tahini and pickled salad stuffed in fresh pita pockets",
        "price": 459,
        "isVeg": True
    },
    {
        "category": "cat-lebanese-sizzler",
        "name": "Grand Falafel Platter",
        "description": "Falafels, Arabic hummus, fattoush salad, baba ghanoush, garlic tahini, tzatziki, muhammara, Arabic pickles, olives and tamma tam dip with pita bread",
        "price": 1299,
        "isVeg": True
    },

    # --- ITALIAN MAIN COURSE (cat-main / cat-pasta) ---
    {
        "category": "cat-main",
        "name": "Grilled Cottage Cheese with Peri Peri Sauce",
        "description": "Grilled cottage cheese served with tossed vegetables, mashed potatoes, herbed rice & peri peri sauce",
        "price": 699,
        "isVeg": True
    },
    {
        "category": "cat-main",
        "name": "Spinach Cottage Cheese Steak with Garlic Mexican Sauce",
        "description": "Spinach cottage cheese steak served with tossed vegetables, mashed potatoes, herbed rice & garlic Mexican sauce",
        "price": 699,
        "isVeg": True
    },

    # --- SIZZLER (cat-1791451354388) ---
    {
        "category": "cat-1791451354388",
        "name": "Veg. Cutlet in Mexican Sauce Sizzler",
        "description": "Served with butter tossed rice, sauteed veggies, spinach & french fries on a smoking platter",
        "price": 699,
        "isVeg": True
    },
    {
        "category": "cat-1791451354388",
        "name": "Asian Fire Sizzler",
        "description": "Fiery stir-fried noodles, exotic vegetables, spring rolls and spicy Schezwan sauce on a hot sizzler iron",
        "price": 699,
        "isVeg": True
    },
    {
        "category": "cat-1791451354388",
        "name": "Paneer Shashlik Sizzler",
        "description": "Skewered paneer cubes grilled with capsicum and onions served over fragrant butter rice with pepper sauce and fries",
        "price": 739,
        "isVeg": True
    },
    {
        "category": "cat-1791451354388",
        "name": "Hot Pot Sizzler",
        "description": "Steaming hot platter with buttered rice, garlic potato wedges, tossed seasonal veggies and rich brown mushroom sauce",
        "price": 699,
        "isVeg": True
    },
    {
        "category": "cat-1791451354388",
        "name": "LM Chef Special Sizzler",
        "description": "Chef's grand sizzling feast with cottage cheese steaks, butter rice, exotic vegetables, pasta and garlic dips",
        "price": 799,
        "isVeg": True
    },

    # --- FONDUE (cat-fondue-mexican) ---
    {
        "category": "cat-fondue-mexican",
        "name": "Desi Treat Fondue",
        "description": "Rich hot cheese fondue pot served with paneer cube fries & butter tossed vegetables",
        "price": 749,
        "isVeg": True
    },
    {
        "category": "cat-fondue-mexican",
        "name": "Cheese Fondue",
        "description": "Warm melted Swiss cheese fondue served with artisan bread cubes, crisp nachos & golden potato wedges",
        "price": 685,
        "isVeg": True
    },

    # --- PASTA (Choice of Penne, Spaghetti, Macaroni) (cat-pasta) ---
    {
        "category": "cat-pasta",
        "name": "Cheese Alfredo Pasta",
        "description": "Choice of Penne, Spaghetti or Macaroni in rich cheesy white sauce with Italian herbs and lots of cheese",
        "price": 499,
        "isVeg": True
    },
    {
        "category": "cat-pasta",
        "name": "Masala Mafia Pasta",
        "description": "Choice of Penne, Spaghetti or Macaroni in Indian spiced white sauce infused with fresh coriander and green chillies",
        "price": 499,
        "isVeg": True
    },
    {
        "category": "cat-pasta",
        "name": "Pink Sauce Pasta",
        "description": "Choice of Penne, Spaghetti or Macaroni in creamy pink sauce offering sweet, tangy and cheesy flavour",
        "price": 499,
        "isVeg": True
    },
    {
        "category": "cat-pasta",
        "name": "Arrabiata Pasta",
        "description": "Choice of Penne, Spaghetti or Macaroni in spicy tomato concasse cooked in garlic, onion, tempered with basil, chilli flakes and herbs",
        "price": 499,
        "isVeg": True
    },
    {
        "category": "cat-pasta",
        "name": "Aglio-Olio Pasta",
        "description": "Choice of Penne or Spaghetti tossed in extra virgin olive oil, lot of browned garlic, chilli flakes and Italian herbs",
        "price": 499,
        "isVeg": True
    },
    {
        "category": "cat-pasta",
        "name": "Pomodoro Pasta",
        "description": "Choice of Penne, Spaghetti or Macaroni in fresh tomato concasse cooked in garlic, onion and tempered with sweet basil",
        "price": 499,
        "isVeg": True
    },
    {
        "category": "cat-pasta",
        "name": "Pesto Pasta",
        "description": "Choice of Penne or Spaghetti in classic nutty fresh basil pesto sauce made with pine nuts and olive oil",
        "price": 499,
        "isVeg": True
    },

    # --- RISOTTO (cat-pasta) ---
    {
        "category": "cat-pasta",
        "name": "Creamy Cheese Risotto",
        "description": "Italian Arborio rice, broccoli, bell peppers, zucchini and exotic veggies in rich creamy cheese sauce",
        "price": 499,
        "isVeg": True
    },
    {
        "category": "cat-pasta",
        "name": "Mushroom Risotto",
        "description": "Slow-cooked Arborio rice, mascarpone cheese sauce, sautéed button mushrooms and exotic veggies",
        "price": 499,
        "isVeg": True
    },
    {
        "category": "cat-pasta",
        "name": "Sundried Tomato Risotto",
        "description": "Arborio rice simmered with Italian sundried tomatoes in rich tomato concasse and melted parmesan",
        "price": 499,
        "isVeg": True
    },
    {
        "category": "cat-pasta",
        "name": "Avocado Risotto",
        "description": "Arborio rice cooked in rich avocado cream, mascarpone cheese and garden exotic veggies",
        "price": 499,
        "isVeg": True
    },

    # --- BAKED DISH (cat-pasta) ---
    {
        "category": "cat-pasta",
        "name": "Pineapple Mac and Cheese",
        "description": "Classic baked macaroni and cheese finished with a delicious twist of tangy sweet pineapple chunks",
        "price": 599,
        "isVeg": True
    },
    {
        "category": "cat-pasta",
        "name": "Veg Exotica Baked Dish",
        "description": "Exotica vegetables layered with cheesy tomato concasse sauce baked to golden perfection in a casserole",
        "price": 599,
        "isVeg": True
    },
    {
        "category": "cat-pasta",
        "name": "Veg Lasagne",
        "description": "Exotic baked layered pasta sheets with creamy cheese, ricotta, vegetables and rich tomato sauce",
        "price": 689,
        "isVeg": True
    },

    # --- RICE AND NOODLES (cat-dal-rice / cat-chinese) ---
    {
        "category": "cat-dal-rice",
        "name": "Steamed Rice",
        "description": "Fluffy, fragrant long-grain steamed basmati rice",
        "price": 259,
        "isVeg": True
    },
    {
        "category": "cat-dal-rice",
        "name": "Jeera Rice",
        "description": "Steamed basmati rice tempered with roasted cumin seeds and desi ghee",
        "price": 259,
        "isVeg": True
    },
    {
        "category": "cat-dal-rice",
        "name": "Chef's Special Dal Khichdi",
        "description": "Wholesome homestyle preparation of yellow lentils and rice tempered with cumin, garlic and pure ghee",
        "price": 299,
        "isVeg": True
    },
    {
        "category": "cat-dal-rice",
        "name": "Veg Pulao (Plain / Masala)",
        "description": "Fragrant basmati rice gently cooked with fresh seasonal vegetables and whole aromatic spices",
        "price": 349,
        "isVeg": True
    },
    {
        "category": "cat-dal-rice",
        "name": "Veg Hyderabadi Dum Biryani",
        "description": "Traditional slow-dum cooked fragrant basmati rice layered with spiced vegetables, saffron and fried onions",
        "price": 479,
        "isVeg": True
    },
    {
        "category": "cat-dal-rice",
        "name": "Paneer Tikka Dum Biryani",
        "description": "Char-grilled tandoori paneer tikkas layered with fragrant spiced biryani rice and mint",
        "price": 479,
        "isVeg": True
    },
    {
        "category": "cat-dal-rice",
        "name": "Malaysian Pot Rice",
        "description": "Clay-pot style seasoned aromatic rice topped with spicy stir-fry vegetables in savory Malaysian sauce",
        "price": 469,
        "isVeg": True
    },
    {
        "category": "cat-dal-rice",
        "name": "Mexican Rice with Salsa",
        "description": "Aromatic white rice cooked with bell peppers, tomatoes, chillies & sweet corn served with zesty salsa",
        "price": 549,
        "isVeg": True
    },
    {
        "category": "cat-chinese",
        "name": "Veg Fried Rice",
        "description": "Wok-tossed long grain rice with finely chopped garden vegetables and light soy seasoning",
        "price": 319,
        "isVeg": True
    },
    {
        "category": "cat-chinese",
        "name": "Veg Schezwan Fried Rice",
        "description": "Spicy wok-tossed fried rice infused with fiery homemade Schezwan sauce and scallions",
        "price": 319,
        "isVeg": True
    },
    {
        "category": "cat-chinese",
        "name": "Veg Burnt Garlic Fried Rice",
        "description": "Aromatic wok-tossed fried rice flavored with crunchy golden burnt garlic and vegetables",
        "price": 349,
        "isVeg": True
    },
    {
        "category": "cat-chinese",
        "name": "Wok Tossed Veg Hakka Noodles",
        "description": "Classic Chinese noodles wok-tossed with shredded cabbage, carrots, bell peppers and spring onions",
        "price": 349,
        "isVeg": True
    },
    {
        "category": "cat-chinese",
        "name": "Veg Schezwan Noodles",
        "description": "Fiery noodles wok-tossed in spicy Schezwan sauce with crisp seasonal vegetables",
        "price": 359,
        "isVeg": True
    },
    {
        "category": "cat-chinese",
        "name": "Pad Thai Noodles",
        "description": "Traditional Thai flat rice noodles stir-fried with bean sprouts, crushed peanuts and sweet-sour tamarind sauce",
        "price": 489,
        "isVeg": True
    },
    {
        "category": "cat-chinese",
        "name": "American Chop Suey",
        "description": "Crispy fried noodles topped with sweet and tangy Cantonese vegetable sauce",
        "price": 489,
        "isVeg": True
    },
    {
        "category": "cat-chinese",
        "name": "Japanese Blue Fried Rice",
        "description": "Signature butterfly pea flower blue Japanese rice tossed with carrot, baby corn, shiitake mushroom & fried garlic",
        "price": 499,
        "isVeg": True
    },

    # --- DAAL (cat-dal-rice) ---
    {
        "category": "cat-dal-rice",
        "name": "Dal Fry",
        "description": "Yellow toor dal tempered with onions, juicy tomatoes, green chillies and fresh coriander",
        "price": 319,
        "isVeg": True
    },
    {
        "category": "cat-dal-rice",
        "name": "Dal Tadka",
        "description": "Yellow lentils tempered with aromatic desi ghee, whole cumin seeds, garlic, dried red chillies and hing",
        "price": 319,
        "isVeg": True
    },
    {
        "category": "cat-dal-rice",
        "name": "Lasooni Palak Dal",
        "description": "Nutritious fresh spinach puree and lentils generously tempered with browned golden garlic",
        "price": 349,
        "isVeg": True
    },
    {
        "category": "cat-dal-rice",
        "name": "Dal Makhani",
        "description": "Whole black urad lentils and kidney beans simmered overnight with cream, white butter and gentle spices",
        "price": 429,
        "isVeg": True
    },

    # --- SIDES & BREADS (cat-breads & cat-1791451005238) ---
    {
        "category": "cat-breads",
        "name": "Tandoori Roti (Plain / Butter)",
        "description": "Traditional crisp whole wheat flatbread baked in clay oven",
        "price": 65,
        "isVeg": True
    },
    {
        "category": "cat-breads",
        "name": "Tandoori Naan (Plain / Butter)",
        "description": "Soft leavened refined flour flatbread freshly roasted in tandoor",
        "price": 129,
        "isVeg": True
    },
    {
        "category": "cat-breads",
        "name": "Garlic Naan (Plain / Butter)",
        "description": "Clay-oven roasted naan generously topped with chopped garlic and coriander",
        "price": 159,
        "isVeg": True
    },
    {
        "category": "cat-breads",
        "name": "Cheese Garlic Naan",
        "description": "Leavened flatbread stuffed with melted mozzarella cheese and topped with minced garlic",
        "price": 110,
        "isVeg": True
    },
    {
        "category": "cat-breads",
        "name": "Lachha Paratha",
        "description": "Multi-layered crispy, flaky whole wheat paratha baked in clay oven",
        "price": 99,
        "isVeg": True
    },
    {
        "category": "cat-breads",
        "name": "Butter Kulcha",
        "description": "Soft, pillowy tandoori kulcha glazed generously with butter",
        "price": 129,
        "isVeg": True
    },
    {
        "category": "cat-breads",
        "name": "Chur Chur Naan",
        "description": "Crisp and crumbly multi-layered spiced Amritsari naan crushed with rich butter",
        "price": 159,
        "isVeg": True
    },
    {
        "category": "cat-breads",
        "name": "Roomali Roti",
        "description": "Handkerchief-thin delicate flatbread cooked on inverted tawa",
        "price": 59,
        "isVeg": True
    },
    {
        "category": "cat-1791451005238",
        "name": "Roasted Papad / Fried Papad",
        "description": "Crisp spiced urad dal wafer, choice of dry tandoor roasted or golden fried",
        "price": 99,
        "isVeg": True
    },
    {
        "category": "cat-1791451005238",
        "name": "Masala Papad",
        "description": "Crunchy roasted papad topped with tangy diced onions, tomatoes, coriander, green chillies and chaat masala",
        "price": 99,
        "isVeg": True
    },

    # --- RAITA (cat-1791451005238) ---
    {
        "category": "cat-1791451005238",
        "name": "Veg Raita",
        "description": "Chilled whipped yoghurt mixed with cucumber, tomato, onion and roasted cumin powder",
        "price": 99,
        "isVeg": True
    },
    {
        "category": "cat-1791451005238",
        "name": "Pineapple Raita",
        "description": "Creamy chilled yoghurt blended with sweet juicy pineapple titbits",
        "price": 199,
        "isVeg": True
    },
    {
        "category": "cat-1791451005238",
        "name": "Plain Curd",
        "description": "Fresh thick set homemade natural curd",
        "price": 99,
        "isVeg": True
    },
    {
        "category": "cat-1791451005238",
        "name": "Butter Milk (Plain / Masala)",
        "description": "Refreshing churned spiced buttermilk with mint, ginger and roasted cumin",
        "price": 99,
        "isVeg": True
    },

    # --- DESSERTS (cat-desserts) ---
    {
        "category": "cat-desserts",
        "name": "Shahi Tukda",
        "description": "Royal Hyderabadi dessert of crisp ghee-fried bread soaked in cardamom syrup topped with creamy rabdi and pistachios",
        "price": 369,
        "isVeg": True
    },
    {
        "category": "cat-desserts",
        "name": "Phirni",
        "description": "Traditional Kashmiri slow-cooked ground rice pudding infused with saffron, cardamom and silver vark",
        "price": 369,
        "isVeg": True
    },
    {
        "category": "cat-desserts",
        "name": "Triple Sundae",
        "description": "Decadent trio of gourmet ice cream scoops topped with hot chocolate fudge, roasted almonds and wafers",
        "price": 469,
        "isVeg": True
    },
    {
        "category": "cat-desserts",
        "name": "Sizzling Brownie with Ice-Cream",
        "description": "Warm walnut fudge brownie served on a smoking hot sizzler plate with vanilla ice cream and hot chocolate sauce",
        "price": 399,
        "isVeg": True
    },
    {
        "category": "cat-desserts",
        "name": "Honey Crispy Noodles with Ice-Cream",
        "description": "Golden fried crispy noodles tossed in sweet honey glaze and toasted sesame seeds, served with vanilla ice cream",
        "price": 349,
        "isVeg": True
    },
    {
        "category": "cat-desserts",
        "name": "Hot Brownie with Ice-Cream",
        "description": "Rich warm chocolate fudge brownie served with a scoop of creamy vanilla ice cream",
        "price": 349,
        "isVeg": True
    },

    # --- ARTISAN HOT COFFEE (cat-coffee) ---
    {
        "category": "cat-coffee",
        "name": "Espresso",
        "description": "Rich and intense single shot of freshly extracted premium Arabica beans",
        "price": 169,
        "isVeg": True
    },
    {
        "category": "cat-coffee",
        "name": "Caffe Americano",
        "description": "Classic espresso diluted with hot water for a rich, smooth and bold cup",
        "price": 169,
        "isVeg": True
    },
    {
        "category": "cat-coffee",
        "name": "Caffe Romano",
        "description": "Espresso served with a twist of fresh lemon peel accentuating the coffee's bright notes",
        "price": 179,
        "isVeg": True
    },
    {
        "category": "cat-coffee",
        "name": "Caffe Macchiato",
        "description": "Bold espresso marked with a delicate dollop of velvety steamed milk foam",
        "price": 169,
        "isVeg": True
    },
    {
        "category": "cat-coffee",
        "name": "Cappuccino",
        "description": "Equal parts espresso, steamed milk and a thick layer of dense velvety milk froth",
        "price": 199,
        "isVeg": True
    },
    {
        "category": "cat-coffee",
        "name": "Biscoff Cappuccino",
        "description": "Creamy cappuccino infused with caramelized Lotus Biscoff spread and biscuit crumb topping",
        "price": 209,
        "isVeg": True
    },
    {
        "category": "cat-coffee",
        "name": "Caffe Latte",
        "description": "Smooth espresso combined with generous steamed milk and a light coat of foam",
        "price": 189,
        "isVeg": True
    },
    {
        "category": "cat-coffee",
        "name": "Cinnamon Latte",
        "description": "Warm silky latte infused with aromatic Ceylon cinnamon spice and steamed milk",
        "price": 199,
        "isVeg": True
    },
    {
        "category": "cat-coffee",
        "name": "Caffe Mocha",
        "description": "Espresso combined with rich Dutch cocoa chocolate and velvety steamed milk",
        "price": 199,
        "isVeg": True
    },
    {
        "category": "cat-coffee",
        "name": "Cardamom Mocha",
        "description": "Aromatic blend of dark chocolate mocha infused with fragrant freshly ground green cardamom",
        "price": 210,
        "isVeg": True
    },
    {
        "category": "cat-coffee",
        "name": "Cortado",
        "description": "Equal parts rich espresso and silky warm milk cutting the acidity smoothly",
        "price": 199,
        "isVeg": True
    },
    {
        "category": "cat-coffee",
        "name": "Flat White",
        "description": "Double ristretto espresso topped with velvety steamed whole micro-foam milk",
        "price": 189,
        "isVeg": True
    },

    # --- ARTISAN ICED COFFEE (cat-1791455573207) ---
    {
        "category": "cat-1791455573207",
        "name": "Classic Cold Coffee",
        "description": "Refreshing chilled coffee blended with milk, ice cream and a hint of vanilla",
        "price": 209,
        "isVeg": True
    },
    {
        "category": "cat-1791455573207",
        "name": "Affogato",
        "description": "A scoop of premium vanilla bean gelato drowned in a hot shot of freshly pulled espresso",
        "price": 199,
        "isVeg": True
    },
    {
        "category": "cat-1791455573207",
        "name": "Brownie Affogato",
        "description": "Decadent walnut brownie and vanilla gelato drowned in a rich shot of hot espresso",
        "price": 299,
        "isVeg": True
    },
    {
        "category": "cat-1791455573207",
        "name": "Cold Brew",
        "description": "18-hour slow-steeped cold brew coffee: naturally sweet, low-acidity and ultra smooth",
        "price": 199,
        "isVeg": True
    },
    {
        "category": "cat-1791455573207",
        "name": "Cold Brew Tonic",
        "description": "Crisp botanical tonic water poured over our signature slow-steeped cold brew with citrus",
        "price": 299,
        "isVeg": True
    },
    {
        "category": "cat-1791455573207",
        "name": "Cold Brew Ginger Ale",
        "description": "Sparkling fiery ginger ale layered over rich cold brew on ice",
        "price": 299,
        "isVeg": True
    },
    {
        "category": "cat-1791455573207",
        "name": "Cold Brew Lemonade",
        "description": "Zesty fresh cloudy lemonade paired harmoniously with smooth cold brew coffee",
        "price": 209,
        "isVeg": True
    },
    {
        "category": "cat-1791455573207",
        "name": "Honey Blend Cold Brew Tonic",
        "description": "Natural wild honey infused cold brew poured over effervescent tonic water",
        "price": 269,
        "isVeg": True
    },
    {
        "category": "cat-1791455573207",
        "name": "Coffee Mojito",
        "description": "Muddled fresh garden mint and lime with sparkling soda and bold chilled espresso",
        "price": 299,
        "isVeg": True
    },
    {
        "category": "cat-1791455573207",
        "name": "Cranberry with Espresso",
        "description": "Tart premium cranberry nectar layered with a bold shot of dark roasted espresso",
        "price": 379,
        "isVeg": True
    },
    {
        "category": "cat-1791455573207",
        "name": "Espresso Tonic",
        "description": "A double shot of espresso poured over ice-cold premium Indian tonic water with lemon twist",
        "price": 299,
        "isVeg": True
    },
    {
        "category": "cat-1791455573207",
        "name": "Tropical Espresso Tonic",
        "description": "Exotic passion fruit and pineapple notes blended with sparkling tonic and chilled espresso",
        "price": 370,
        "isVeg": True
    },
    {
        "category": "cat-1791455573207",
        "name": "Orange Espresso",
        "description": "Freshly squeezed Valencia orange juice topped with a floating shot of rich espresso",
        "price": 340,
        "isVeg": True
    },
    {
        "category": "cat-1791455573207",
        "name": "Espresso with Coke",
        "description": "Fizzy chilled Coca-Cola infused with an aromatic shot of bold dark espresso",
        "price": 360,
        "isVeg": True
    },
    {
        "category": "cat-1791455573207",
        "name": "Espresso Martini (Mocktail)",
        "description": "Shaken mocktail of espresso, rich chocolate syrup, vanilla and creamy foam",
        "price": 310,
        "isVeg": True
    },
    {
        "category": "cat-1791455573207",
        "name": "Yuzu Rose Cold Brew Tonic",
        "description": "Japanese citrus yuzu and delicate rose water infused into tonic water and cold brew",
        "price": 199,
        "isVeg": True
    },
    {
        "category": "cat-1791455573207",
        "name": "Ice Cappuccino",
        "description": "Chilled espresso and milk topped with a luscious crown of thick cold foam and cocoa",
        "price": 199,
        "isVeg": True
    },
    {
        "category": "cat-1791455573207",
        "name": "Ice Mocha",
        "description": "Chilled espresso shaken with dark chocolate sauce, cold milk and ice",
        "price": 310,
        "isVeg": True
    },
    {
        "category": "cat-1791455573207",
        "name": "Ice Hazelnut Mocha",
        "description": "Iced chocolate mocha enriched with roasted hazelnut praline syrup and whipped cream",
        "price": 310,
        "isVeg": True
    },
    {
        "category": "cat-1791455573207",
        "name": "Ice Spanish Latte",
        "description": "Espresso poured over iced sweetened condensed milk and fresh chilled milk",
        "price": 310,
        "isVeg": True
    },
    {
        "category": "cat-1791455573207",
        "name": "Ice Nutella Latte",
        "description": "Real Italian Nutella hazelnut cocoa spread swirled with chilled espresso and milk",
        "price": 310,
        "isVeg": True
    },
    {
        "category": "cat-1791455573207",
        "name": "Ice Caramel Macchiato",
        "description": "Chilled vanilla milk marked with espresso and drizzled with buttery salted caramel",
        "price": 310,
        "isVeg": True
    },

    # --- MANUAL BREW (cat-1791456035693) ---
    {
        "category": "cat-1791456035693",
        "name": "Hot Pour Over",
        "description": "Hand-poured V60 drip coffee highlighting nuanced floral and fruity origin notes",
        "price": 210,
        "isVeg": True
    },
    {
        "category": "cat-1791456035693",
        "name": "Ice Pour Over",
        "description": "Japanese style flash-chilled V60 pour over brewed directly over clear ice cubes",
        "price": 260,
        "isVeg": True
    },
    {
        "category": "cat-1791456035693",
        "name": "Hot AeroPress",
        "description": "Air-pressure extracted manual brew delivering a clean, rich, smooth-bodied cup",
        "price": 260,
        "isVeg": True
    },
    {
        "category": "cat-1791456035693",
        "name": "Ice AeroPress",
        "description": "Concentrated AeroPress extraction plunged over ice for intense crisp coffee flavor",
        "price": 299,
        "isVeg": True
    },
    {
        "category": "cat-1791456035693",
        "name": "Syphon Coffee",
        "description": "Theatrical vacuum-brewed coffee delivering unmatched aromatic clarity and body",
        "price": 210,
        "isVeg": True
    },
    {
        "category": "cat-1791456035693",
        "name": "French Press Coffee",
        "description": "Full-immersion manual brew producing a full-bodied, robust and comforting cup",
        "price": 210,
        "isVeg": True
    },
    {
        "category": "cat-1791456035693",
        "name": "Red Eye Coffee",
        "description": "Freshly brewed drip coffee boosted with a single shot of bold espresso",
        "price": 250,
        "isVeg": True
    },
    {
        "category": "cat-1791456035693",
        "name": "Black Eye Coffee",
        "description": "Freshly brewed drip coffee energized with two powerful shots of espresso",
        "price": 280,
        "isVeg": True
    },
    {
        "category": "cat-1791456035693",
        "name": "Dead Eye Coffee",
        "description": "Ultimate caffeine blast: freshly brewed coffee packed with three shots of espresso",
        "price": 310,
        "isVeg": True
    },

    # --- FRAPPES (cat-1791456309169) ---
    {
        "category": "cat-1791456309169",
        "name": "Classic Frappe",
        "description": "Ice-blended coffee beverage with rich milk and smooth whipped topping",
        "price": 210,
        "isVeg": True
    },
    {
        "category": "cat-1791456309169",
        "name": "Vanilla Frappe",
        "description": "Creamy blended iced coffee infused with sweet French vanilla bean syrup",
        "price": 210,
        "isVeg": True
    },
    {
        "category": "cat-1791456309169",
        "name": "Caramel Frappe",
        "description": "Blended coffee frappe swirled with buttery golden caramel sauce and cream",
        "price": 210,
        "isVeg": True
    },
    {
        "category": "cat-1791456309169",
        "name": "Hazelnut Frappe",
        "description": "Rich blended coffee infused with aromatic roasted hazelnut syrup",
        "price": 210,
        "isVeg": True
    },
    {
        "category": "cat-1791456309169",
        "name": "Irish Frappe",
        "description": "Non-alcoholic Irish cream flavored smooth blended iced coffee",
        "price": 210,
        "isVeg": True
    },
    {
        "category": "cat-1791456309169",
        "name": "Hazelnut Irish Frappe",
        "description": "Harmonious blend of roasted hazelnut and Irish cream coffee frappe",
        "price": 210,
        "isVeg": True
    },
    {
        "category": "cat-1791456309169",
        "name": "Mocha Frappe",
        "description": "Decadent fusion of dark cocoa chocolate, bold espresso and blended milk",
        "price": 260,
        "isVeg": True
    },
    {
        "category": "cat-1791456309169",
        "name": "Signature Frappe",
        "description": "La Mensa's exclusive secret recipe blended coffee crowned with artisan toppings",
        "price": 280,
        "isVeg": True
    },

    # --- ICE-CREAM BLENDS (cat-1791456648428) ---
    {
        "category": "cat-1791456648428",
        "name": "Classic Ice-Cream Blend",
        "description": "Rich, creamy vanilla ice cream blended thick with whole milk",
        "price": 210,
        "isVeg": True
    },
    {
        "category": "cat-1791456648428",
        "name": "Chocolate Blend",
        "description": "Dark Belgian chocolate ice cream thick blend loaded with chocolate chips",
        "price": 490,
        "isVeg": True
    },
    {
        "category": "cat-1791456648428",
        "name": "Brownie Blend",
        "description": "Decadent fudge brownie chunks blended with vanilla and chocolate ice cream",
        "price": 490,
        "isVeg": True
    },
    {
        "category": "cat-1791456648428",
        "name": "Oreo Blend",
        "description": "Crunchy Oreo cookies blended with creamy vanilla ice cream and chocolate drizzle",
        "price": 510,
        "isVeg": True
    },
    {
        "category": "cat-1791456648428",
        "name": "Nutella Blend",
        "description": "Generous swirls of hazelnut Nutella blended with rich ice cream",
        "price": 299,
        "isVeg": True
    },
    {
        "category": "cat-1791456648428",
        "name": "Biscoff Blend",
        "description": "Caramelized Lotus Biscoff spread and biscuit crumbs blended with velvety ice cream",
        "price": 310,
        "isVeg": True
    },

    # --- SHAKES (cat-1791457069283) ---
    {
        "category": "cat-1791457069283",
        "name": "Vanilla Shake",
        "description": "Classic creamy milk shake flavored with pure Madagascar vanilla extract",
        "price": 210,
        "isVeg": True
    },
    {
        "category": "cat-1791457069283",
        "name": "Chocolate Shake",
        "description": "Rich and luscious Dutch chocolate shake topped with cocoa drizzle",
        "price": 210,
        "isVeg": True
    },
    {
        "category": "cat-1791457069283",
        "name": "Brownie Oreo Shake",
        "description": "Loaded milkshake with crushed Oreo cookies and warm walnut brownie chunks",
        "price": 260,
        "isVeg": True
    },
    {
        "category": "cat-1791457069283",
        "name": "Oreo Shake",
        "description": "All-time favorite cookies and cream thick shake with crunchy Oreo crumble",
        "price": 260,
        "isVeg": True
    },
    {
        "category": "cat-1791457069283",
        "name": "Peanut Butter & Kaju Shake",
        "description": "Protein-rich creamy peanut butter and whole roasted cashews blended with thick milk",
        "price": 249,
        "isVeg": True
    },

    # --- HOT CHOCOLATE (cat-1791457269174) ---
    {
        "category": "cat-1791457269174",
        "name": "Classic Hot Chocolate",
        "description": "Rich steamed whole milk infused with melted Belgian chocolate and cocoa",
        "price": 210,
        "isVeg": True
    },
    {
        "category": "cat-1791457269174",
        "name": "Hazelnut Caramel Hot Chocolate",
        "description": "Hot velvety chocolate infused with roasted hazelnut syrup and salted caramel drizzle",
        "price": 260,
        "isVeg": True
    },
    {
        "category": "cat-1791457269174",
        "name": "Nutella Hot Chocolate",
        "description": "Luscious hot chocolate melted with generous spoonfuls of authentic Nutella",
        "price": 210,
        "isVeg": True
    },
    {
        "category": "cat-1791457269174",
        "name": "Biscoff Hot Chocolate",
        "description": "Warm hot cocoa infused with caramelized Lotus Biscoff speculoos spread",
        "price": 260,
        "isVeg": True
    },
    {
        "category": "cat-1791457269174",
        "name": "Signature Hot Chocolate",
        "description": "Chef's gourmet dark chocolate blend with marshmallows and chocolate curls",
        "price": 310,
        "isVeg": True
    },

    # --- ICE TEAS (cat-1791457426923) ---
    {
        "category": "cat-1791457426923",
        "name": "Lemon Ice Tea",
        "description": "Freshly brewed black tea infused with tangy lemon juice and mint over ice",
        "price": 199,
        "isVeg": True
    },
    {
        "category": "cat-1791457426923",
        "name": "Peach Ice Tea",
        "description": "Crisp iced tea infused with sweet fragrant sun-ripened peach essence",
        "price": 199,
        "isVeg": True
    },
    {
        "category": "cat-1791457426923",
        "name": "Citrus Ice Tea",
        "description": "Zesty blend of orange, lemon and lime juices infused into chilled iced tea",
        "price": 210,
        "isVeg": True
    },
    {
        "category": "cat-1791457426923",
        "name": "Rose Ice Tea",
        "description": "Delicate fragrant Damask rose syrup blended with iced black tea and lemon",
        "price": 210,
        "isVeg": True
    },
    {
        "category": "cat-1791457426923",
        "name": "Cranberry Ice Tea",
        "description": "Tart and refreshing cranberry juice layered with chilled brewed tea on ice",
        "price": 360,
        "isVeg": True
    },
    {
        "category": "cat-1791457426923",
        "name": "Red Bull Ice Tea",
        "description": "Energizing iced tea charged with sparkling Red Bull energy and citrus",
        "price": 360,
        "isVeg": True
    },

    # --- SIGNATURE MOCKTAILS (cat-mocktails) ---
    {
        "category": "cat-mocktails",
        "name": "Love Potion",
        "description": "Romantic blend of strawberries, cranberry, passion fruit and sparkling soda",
        "price": 299,
        "isVeg": True
    },
    {
        "category": "cat-mocktails",
        "name": "Nostalgia",
        "description": "Retro citrus cooler with blue curacao, lime juice and fizzy sprite",
        "price": 290,
        "isVeg": True
    },
    {
        "category": "cat-mocktails",
        "name": "Strawberry Lime Cooler",
        "description": "Fresh muddled strawberries, mint sprigs and lime topped with chilled soda",
        "price": 260,
        "isVeg": True
    },
    {
        "category": "cat-mocktails",
        "name": "Yuzu Mocktail",
        "description": "Exotic Japanese yuzu citrus paired with botanicals and sparkling bubbles",
        "price": 360,
        "isVeg": True
    },
    {
        "category": "cat-mocktails",
        "name": "La-Pino Mocktail",
        "description": "House signature tropical pineapple and passion fruit cooler with basil seeds",
        "price": 360,
        "isVeg": True
    },
    {
        "category": "cat-mocktails",
        "name": "Pina Breeza",
        "description": "Cool ocean breeze blend of pineapple nectar, coconut cream and blue lagoon",
        "price": 360,
        "isVeg": True
    },
    {
        "category": "cat-mocktails",
        "name": "Blue Lagoon",
        "description": "Vibrant blue curacao citrus mocktail with fresh lemon juice and club soda",
        "price": 399,
        "isVeg": True
    },
    {
        "category": "cat-mocktails",
        "name": "Mango Mule",
        "description": "Luscious Alphonso mango pulp muddled with fresh mint, cucumber and spicy ginger ale",
        "price": 499,
        "isVeg": True
    },
    {
        "category": "cat-mocktails",
        "name": "Red Kiss",
        "description": "Sparkling pomegranate and cranberry nectar with a hint of cinnamon and citrus",
        "price": 310,
        "isVeg": True
    },
    {
        "category": "cat-mocktails",
        "name": "Pina Colada",
        "description": "Creamy classic Caribbean mocktail of pineapple juice and velvety coconut cream",
        "price": 380,
        "isVeg": True
    },
    {
        "category": "cat-mocktails",
        "name": "Rose Mary Mocktail",
        "description": "Fragrant infusion of wild rose syrup, fresh rosemary sprig and sparkling tonic",
        "price": 199,
        "isVeg": True
    },
    {
        "category": "cat-mocktails",
        "name": "Fresh Lime Soda (Salty / Sweet)",
        "description": "Traditional Indian summer thirst quencher with fresh lemon juice, choice of salty or sweet",
        "price": 160,
        "isVeg": True
    },
    {
        "category": "cat-mocktails",
        "name": "Golden River",
        "description": "Sparkling golden apple and passion fruit mocktail with fresh mint",
        "price": 160,
        "isVeg": True
    },
    {
        "category": "cat-mocktails",
        "name": "Strawberry Delight",
        "description": "Creamy blend of fresh strawberries, vanilla cream and sparkling cranberry",
        "price": 399,
        "isVeg": True
    },
    {
        "category": "cat-mocktails",
        "name": "Mint Mojito (Mint / Orange / Cranberry / Watermelon)",
        "description": "Classic Cuban refresher with muddled mint leaves, lime wedges, simple syrup and your choice of flavor topped with soda",
        "price": 210,
        "isVeg": True
    },
    {
        "category": "cat-mocktails",
        "name": "Mango Spicy",
        "description": "Alphonso mango puree with a tingling rim of chilli salt, jalapeño and lime",
        "price": 210,
        "isVeg": True
    },
    {
        "category": "cat-mocktails",
        "name": "Black Currant Mocktail",
        "description": "Deep purple wild blackcurrant crush with crushed ice and sparkling lemonade",
        "price": 210,
        "isVeg": True
    }
]

print(f"Total structured items to process: {len(NEW_MENU_ITEMS)}")
