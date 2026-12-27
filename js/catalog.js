// Sample categories, products, suppliers and creators. Suppliers are types of maker, not real companies. Creators are invented.
// Product: name, type, selling price, buying cost. The order matters: number 5 runs low and number 6 is out of stock in the dashboard.
const cat = (id, name, demand, rivals, start, drop, licence, why, risk, products, suppliers, competitors) => ({ id, name, demand, rivals, start, drop, licence, why, risk, products, suppliers: suppliers.map(([n, city, min, days, rate, note]) => ({ name: n, city, min, days, rate, note })), competitors });

export const categories = [
  cat('home', 'Home and kitchen', 78, 'Medium', 100000, true, '', 'Steady demand all year, and gifts lift sales at festivals.', 'Breakage in delivery',
    [['Stoneware mug set', 'Kitchen', 999, 340], ['Block print table runner', 'Linen', 649, 180], ['Brass table lamp', 'Lighting', 2199, 780], ['Bamboo drawer organiser', 'Kitchen', 699, 210], ['Hand-tufted cushion cover', 'Linen', 549, 165], ['Terracotta planter', 'Garden', 449, 130], ['Cotton throw blanket', 'Linen', 1499, 520], ['Marble cheese board', 'Kitchen', 1299, 460], ['Scented soy candle', 'Decor', 399, 110], ['Cane wall mirror', 'Decor', 1899, 690]],
    [['Pottery workshop', 'Khurja', 100, 21, 1, 'Lowest price, slower'], ['Handicraft exporter', 'Jaipur', 50, 14, 1.12, 'Mixed designs in one order'], ['Homeware wholesaler', 'Mumbai', 20, 5, 1.3, 'Ready stock, small orders']],
    ['Instagram pottery and decor studios', 'Large homeware chains', 'Low-price marketplace sellers']),
  cat('wellness', 'Wellness', 84, 'High', 200000, true, 'Supplements need an FSSAI licence', 'Buyers come back every month when a product suits them.', 'Health claims are restricted',
    [['Ashwagandha gummies', 'Supplements', 699, 210], ['Copper water bottle', 'Daily care', 899, 330], ['Cork yoga mat', 'Fitness', 1799, 640], ['Herbal sleep tea', 'Tea', 449, 120], ['Acupressure mat', 'Relaxation', 1299, 430], ['Essential oil roll-on', 'Relaxation', 349, 90], ['Weighted eye pillow', 'Relaxation', 599, 170], ['Resistance band set', 'Fitness', 749, 220], ['Neem comb', 'Daily care', 299, 70], ['Aroma diffuser', 'Relaxation', 1499, 540]],
    [['Licensed supplement maker', 'Haridwar', 500, 30, 1, 'Handles licences and testing'], ['Fitness goods factory', 'Meerut', 100, 18, 1.08, 'Custom printing'], ['Wellness wholesaler', 'Delhi', 25, 6, 1.28, 'Ready stock, small orders']],
    ['Large online wellness brands', 'Ayurveda companies', 'Marketplace-only supplement sellers']),
  cat('pets', 'Pet care', 81, 'Medium', 150000, true, 'Pet food has its own label rules', 'Owners buy again often, and there are fewer strong brands.', 'Bulky items cost more to ship',
    [['Cooling pet mat', 'Beds', 1299, 450], ['Rope chew toy set', 'Toys', 499, 140], ['Orthopaedic dog bed', 'Beds', 2499, 900], ['Slow feeder bowl', 'Feeding', 549, 160], ['Reflective dog harness', 'Walking', 899, 280], ['Cat scratching post', 'Toys', 1199, 420], ['Pet hair remover', 'Grooming', 399, 110], ['Travel water bottle', 'Walking', 449, 130], ['Grooming glove', 'Grooming', 349, 90], ['Washable pee pads', 'Hygiene', 799, 260]],
    [['Pet goods factory', 'Kanpur', 150, 24, 1, 'Harnesses and beds'], ['Soft toy maker', 'Delhi', 80, 15, 1.1, 'Custom shapes and labels'], ['Pet wholesaler', 'Bengaluru', 20, 5, 1.32, 'Ready stock, small orders']],
    ['Online pet stores with own labels', 'Local pet shops', 'Imported goods on marketplaces']),
  cat('fashion', 'Fashion accessories', 74, 'High', 75000, true, '', 'Low starting cost and light parcels.', 'Trends change quickly',
    [['Canvas tote bag', 'Bags', 799, 240], ['Oxidised earring set', 'Jewellery', 399, 90], ['Leather sling bag', 'Bags', 2199, 820], ['Silk scrunchie pack', 'Hair', 349, 80], ['Beaded bracelet set', 'Jewellery', 449, 110], ['Woven belt', 'Belts', 599, 180], ['Printed scarf', 'Scarves', 699, 200], ['Card holder', 'Wallets', 549, 160], ['Sunglasses case', 'Bags', 449, 120], ['Statement necklace', 'Jewellery', 999, 310]],
    [['Leather goods unit', 'Kolkata', 100, 22, 1, 'Bags and wallets'], ['Jewellery workshop', 'Jaipur', 60, 12, 1.1, 'Small batches per design'], ['Accessories wholesaler', 'Delhi', 24, 4, 1.26, 'Ready stock, small orders']],
    ['Instagram jewellery studios', 'Fast fashion chains', 'Low-price marketplace sellers']),
  cat('beauty', 'Beauty and skincare', 88, 'High', 300000, false, 'Cosmetics need a licensed maker', 'High demand and good margins once people trust you.', 'Trust takes time to build',
    [['Vitamin C serum', 'Skincare', 599, 150], ['Rosemary hair oil', 'Haircare', 499, 130], ['Vegan leather makeup pouch', 'Tools', 899, 290], ['Tinted lip balm', 'Makeup', 299, 70], ['Clay face mask', 'Skincare', 449, 110], ['Jade roller', 'Tools', 699, 190], ['Gentle face wash', 'Skincare', 399, 95], ['Body butter', 'Body', 549, 150], ['Under-eye gel', 'Skincare', 449, 115], ['Makeup brush set', 'Tools', 1199, 390]],
    [['Licensed cosmetics maker', 'Baddi', 500, 35, 1, 'Handles licences and testing'], ['Small-batch skincare lab', 'Bengaluru', 200, 25, 1.18, 'Custom formulas'], ['Private-label supplier', 'Mumbai', 50, 10, 1.35, 'Ready formulas, your label']],
    ['Online beauty brands', 'Salon and pharmacy brands', 'Influencer-led labels']),
  cat('food', 'Food and snacks', 72, 'Medium', 150000, false, 'Food needs an FSSAI licence', 'Repeat orders and gifting are both strong.', 'Short shelf life',
    [['Roasted makhana box', 'Snacks', 449, 170], ['Millet cookies', 'Snacks', 349, 130], ['Dry fruit gift box', 'Gifting', 1499, 680], ['Peanut butter jar', 'Spreads', 399, 160], ['Filter coffee blend', 'Drinks', 499, 190], ['Masala chai mix', 'Drinks', 349, 120], ['Trail mix pack', 'Snacks', 599, 240], ['Cold-pressed honey', 'Spreads', 549, 230], ['Spice sampler', 'Spices', 699, 260], ['Dark chocolate bar', 'Snacks', 299, 110]],
    [['Licensed snack maker', 'Indore', 300, 20, 1, 'Packs under your label'], ['Farm producer group', 'Coimbatore', 150, 14, 1.12, 'Fresh small batches'], ['Food wholesaler', 'Delhi', 50, 5, 1.24, 'Ready stock, small orders']],
    ['Healthy snack brands', 'Large packaged food companies', 'Local sweet and snack shops']),
];
export const category = (id) => categories.find((c) => c.id === id) || categories[0];

export const PACKS = [['mailer', 'Kraft mailer', 14, 'Light and cheap'], ['pouch', 'Compostable pouch', 22, 'For soft products'], ['box', 'Printed box', 38, 'Better first impression'], ['gift', 'Gift box', 75, 'For gifting and higher prices']].map(([id, name, cost, text]) => ({ id, name, cost, text }));

// name, category, city, followers, share of followers who react, fee for one post, format
export const creators = [
  ['Ananya Vora', 'home', 'Jaipur', 48000, 5.1, 9000, 'Reels'], ['Rohit Lamba', 'home', 'Delhi', 212000, 2.8, 32000, 'YouTube'], ['Meher Contractor', 'home', 'Mumbai', 16500, 7.4, 4000, 'Reels'],
  ['Kavya Subbu', 'wellness', 'Bengaluru', 95000, 4.2, 16000, 'Reels'], ['Dhruv Saini', 'wellness', 'Delhi', 310000, 2.1, 45000, 'YouTube'], ['Leela Thomas', 'wellness', 'Kochi', 22000, 6.6, 5000, 'Stories'],
  ['Simba and Sana', 'pets', 'Pune', 67000, 8.2, 12000, 'Reels'], ['Aarav Dogra', 'pets', 'Mumbai', 128000, 4.9, 21000, 'YouTube'], ['Zara Irani', 'fashion', 'Mumbai', 405000, 1.9, 60000, 'Reels'], ['Pooja Rawat', 'fashion', 'Jaipur', 31000, 6.1, 6500, 'Reels'],
  ['Nisha Rao', 'beauty', 'Bengaluru', 154000, 3.7, 26000, 'Reels'], ['Tara Bisht', 'beauty', 'Delhi', 19000, 7.9, 4500, 'Stories'], ['Gaurav Mistry', 'food', 'Mumbai', 88000, 5.3, 15000, 'Reels'], ['Ila Banerjee', 'food', 'Kolkata', 43000, 6.4, 8000, 'YouTube'],
].map(([name, cat, city, followers, react, fee, format], i) => ({ id: `c${i}`, name, category: category(cat).name, city, followers, react, fee, format }));
