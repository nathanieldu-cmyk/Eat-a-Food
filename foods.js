// Edit the numbers in this list, then refresh the game.
// points: points multiplier
// growth: growth multiplier
// speed: speed stat, shown as-is in the inventory.
// odds: pull rate, shown in the game as "1 in {odds}"
// Golden, Rainbow, and Shadow are not listed. Each craft step adds +2 points, 1.5× growth, and 1.5× speed.
// model: 3D file in the models folder. Crafted variants use the same model as the normal food.
// name, emoji, rarity, color, and rim can stay as they are.
window.FOOD_LIST = [
    // Common — avg speed ~0.85
    { name: "Apple", emoji: "🍎", rarity: "common", points: 1.45, growth: 1.4, speed: 1.00, odds: 25, model: "apple-cartoon3.glb", color: "#e23b3b", rim: "#8e1c1c" },
    { name: "Grapes", emoji: "🍇", rarity: "common", points: 1.42, growth: 1.48, speed: 0.79, odds: 22, model: "grapes-cartoon3.glb", color: "#7b3fa0", rim: "#4a2068" },
    { name: "Cookie", emoji: "🍪", rarity: "common", points: 1.38, growth: 1.32, speed: 1.05, odds: 18, model: "cookie-cartoon3.glb", color: "#c48a4a", rim: "#8a5a28" },
    { name: "Candy", emoji: "🍬", rarity: "common", points: 1.3, growth: 1.36, speed: 0.69, odds: 15, model: "candy-cartoon3.glb", color: "#ff5fa2", rim: "#d43a78" },
    { name: "Toast", emoji: "🍞", rarity: "common", points: 1.18, growth: 1.15, speed: 0.90, odds: 14, model: "toast-cartoon3.glb", color: "#e6c07a", rim: "#c49848" },
    { name: "Kiwi", emoji: "🥝", rarity: "common", points: 1.15, growth: 1.22, speed: 0.77, odds: 11, model: "kiwi-cartoon3.glb", color: "#7cae3a", rim: "#8a5a28" },
    { name: "Watermelon", emoji: "🍉", rarity: "common", points: 1.12, growth: 1.08, speed: 0.61, odds: 9, model: "watermelon-cartoon3.glb", color: "#e23b4a", rim: "#2f8a3a" },
    { name: "Popcorn", emoji: "🍿", rarity: "common", points: 1.03, growth: 0.98, speed: 0.97, odds: 7, model: "popcorn-cartoon3.glb", color: "#f4e27a", rim: "#d23b3b" },
    { name: "Peanut", emoji: "🥜", rarity: "common", points: 1.0, growth: 1.05, speed: 0.86, odds: 5, model: "peanut-cartoon3.glb", color: "#ff6b9a", rim: "#f2f2f2" },

    // Uncommon — avg speed ~1.24
    { name: "Lemon", emoji: "🍋", rarity: "uncommon", points: 2.0, growth: 2.08, speed: 1.51, odds: 250, model: "lemon-cartoon3.glb", color: "#f2e14a", rim: "#c9b420" },
    { name: "Cupcake", emoji: "🧁", rarity: "uncommon", points: 1.95, growth: 1.98, speed: 0.92, odds: 200, model: "cupcake-cartoon3.glb", color: "#f4a7c3", rim: "#e8d8c4" },
    { name: "Orange", emoji: "🍊", rarity: "uncommon", points: 1.93, growth: 2.05, speed: 1.18, odds: 150, model: "orange-cartoon3.glb", color: "#f28c28", rim: "#d06a10" },
    { name: "Croissant", emoji: "🥐", rarity: "uncommon", points: 1.9, growth: 1.88, speed: 0.78, odds: 125, model: "croissant-cartoon3.glb", color: "#e0b06a", rim: "#b07830" },
    { name: "Strawberry", emoji: "🍓", rarity: "uncommon", points: 1.85, growth: 1.95, speed: 1.59, odds: 115, model: "strawberry-cartoon3.glb", color: "#ef4b6c", rim: "#3a9a32" },
    { name: "Onion", emoji: "🧅", rarity: "uncommon", points: 1.8, growth: 1.78, speed: 1.37, odds: 100, model: "onion-cartoon3.glb", color: "#e8c98a", rim: "#c4a050" },
    { name: "Cherry", emoji: "🍒", rarity: "uncommon", points: 1.75, growth: 1.85, speed: 0.94, odds: 85, model: "cherry-cartoon3.glb", color: "#d42848", rim: "#2f8a32" },
    { name: "Carrot", emoji: "🥕", rarity: "uncommon", points: 1.72, growth: 1.68, speed: 1.74, odds: 75, model: "carrot-cartoon3.glb", color: "#f08a28", rim: "#3a9a32" },
    { name: "Peach", emoji: "🍑", rarity: "uncommon", points: 1.68, growth: 1.74, speed: 1.32, odds: 65, model: "peach-cartoon3.glb", color: "#f7b48a", rim: "#e07a58" },
    { name: "Corn", emoji: "🌽", rarity: "uncommon", points: 1.65, growth: 1.62, speed: 1.03, odds: 50, model: "corn-cartoon3.glb", color: "#f2d04a", rim: "#6aaa32" },

    // Rare — avg speed ~1.74
    { name: "Cheese", emoji: "🧀", rarity: "rare", points: 3.0, growth: 3.35, speed: 1.94, odds: 5000, model: "cheese-cartoon3.glb", color: "#ffe08a", rim: "#e0b040" },
    { name: "Potato", emoji: "🥔", rarity: "rare", points: 2.95, growth: 3.1, speed: 1.35, odds: 4000, model: "potato-cartoon3.glb", color: "#d4a05a", rim: "#a87838" },
    { name: "Coffee", emoji: "☕️", rarity: "rare", points: 2.9, growth: 3.2, speed: 1.20, odds: 3500, model: "coffee-cartoon3.glb", color: "#6b3e2e", rim: "#f4efe6" },
    { name: "Pancakes", emoji: "🥞", rarity: "rare", points: 2.85, growth: 2.95, speed: 2.14, odds:3000, model: "pancakes-cartoon3.glb", color: "#f0c87a", rim: "#e8a04a" },
    { name: "Blueberry", emoji: "🫐", rarity: "rare", points: 2.8, growth: 3.05, speed: 1.96, odds: 2500, model: "blueberry-v2.glb", color: "#5a4ad4", rim: "#3a2e98" },
    { name: "Baugette", emoji: "🥖", rarity: "rare", points: 2.75, growth: 2.75, speed: 1.46, odds: 2000, model: "baguette-cartoon3.glb", color: "#e0b06a", rim: "#c49040" },
    { name: "Tomato", emoji: "🍅", rarity: "rare", points: 2.7, growth: 2.85, speed: 1.54, odds: 1750, model: "tomato-cartoon3.glb", color: "#e23b32", rim: "#3a9a32" },
    { name: "Pepper", emoji: "🌶️", rarity: "rare", points: 2.6, growth: 2.6, speed: 2.26, odds: 1400, model: "pepper-cartoon3.glb", color: "#d42828", rim: "#2f8a32" },
    { name: "Salad", emoji: "🥗", rarity: "rare", points: 2.5, growth: 2.7, speed: 1.85, odds: 1200, model: "salad-cartoon3.glb", color: "#7ec86a", rim: "#e8f0d8" },
    { name: "Snow Cone", emoji: "🍧", rarity: "rare", points: 2.45, growth: 2.42, speed: 1.60, odds: 1000, model: "snow-cone-cartoon3.glb", color: "#7ec8ff", rim: "#f4f8ff" },
    { name: "Egg", emoji: "🥚", rarity: "rare", points: 2.4, growth: 2.55, speed: 1.89, odds: 700, model: "egg-cartoon3.glb", color: "#f7f0e4", rim: "#e6d8c4" },
    { name: "Soda", emoji: "🥤", rarity: "rare", points: 2.25, growth: 2.35, speed: 1.65, odds: 500, model: "soda-cartoon3.glb", color: "#e23b3b", rim: "#f4f4f4" },

    // Epic — avg speed ~2.18
    { name: "Lava Cake", emoji: "🌋", rarity: "epic", points: 5.0, growth: 5.05, speed: 1.80, odds: 250000, model: "lava-cake-cartoon3.glb", color: "#6e6a64", rim: "#e25822" },
    { name: "Pudding", emoji: "🍮", rarity: "epic", points: 4.8, growth: 4.65, speed: 1.95, odds: 210000, model: "pudding-cartoon3.glb", color: "#f0d2a0", rim: "#c4a070" },
    { name: "Chocolate", emoji: "🍫", rarity: "epic", points: 4.65, growth: 4.8, speed: 2.61, odds: 170000, model: "chocolate-cartoon3.glb", color: "#5a2e1e", rim: "#3a1c12" },
    { name: "Cake Slice", emoji: "🍰", rarity: "epic", points: 4.5, growth: 4.4, speed: 2.09, odds: 140000, model: "cake-slice-cartoon3.glb", color: "#ffc9de", rim: "#f4f0ea" },
    { name: "Milk", emoji: "🥛", rarity: "epic", points: 4.3, growth: 4.55, speed: 2.53, odds: 100000, model: "milk-cartoon3.glb", color: "#f7f4ee", rim: "#e8e4dc" },
    { name: "Taco", emoji: "🌮", rarity: "epic", points: 4.2, growth: 4.2, speed: 2.38, odds: 75000, model: "taco-cartoon3.glb", color: "#e8c07a", rim: "#c44828" },
    { name: "Pie", emoji: "🥧", rarity: "epic", points: 4.0, growth: 4.35, speed: 1.97, odds: 50000, model: "pie-cartoon3.glb", color: "#e8b06a", rim: "#c4783a" },
    { name: "Burger", emoji: "🍔", rarity: "epic", points: 3.9, growth: 3.75, speed: 1.57, odds: 25000, model: "burger-cartoon3.glb", color: "#c48a4a", rim: "#6aaa32" },
    { name: "Banana", emoji: "🍌", rarity: "epic", points: 3.75, growth: 3.9, speed: 2.69, odds: 12000, model: "banana-cartoon3.glb", color: "#f2d04a", rim: "#e0b020" },
    { name: "Sundae", emoji: "🍨", rarity: "epic", points: 3.5, growth: 3.65, speed: 2.26, odds: 8000, model: "sundae-cartoon3.glb", color: "#f4e4d4", rim: "#f2c0d0" },

    // Legendary — avg speed ~2.55
    { name: "Mooncake", emoji: "🥮️", rarity: "legendary", points: 8.0, growth: 7.4, speed: 3.07, odds: 25000000, model: "mooncake-cartoon3.glb", color: "#e0b060", rim: "#c49030" },
    { name: "Bacon", emoji: "🥓", rarity: "legendary", points: 7.7, growth: 6.7, speed: 2.03, odds: 22000000, model: "bacon-cartoon3.glb", color: "#e07070", rim: "#f4d0c0" },
    { name: "Pizza", emoji: "🍕", rarity: "legendary", points: 7.3, growth: 6.3, speed: 2.62, odds: 18000000, model: "pizza-cartoon3.glb", color: "#e8a04a", rim: "#d44838" },
    { name: "Cake", emoji: "🎂", rarity: "legendary", points: 7.0, growth: 6.55, speed: 3.36, odds: 1500000, model: "cake-cartoon3.glb", color: "#ffd6a8", rim: "#f48ab0" },
    { name: "Coconut", emoji: "🥥", rarity: "legendary", points: 6.75, growth: 6.0, speed: 2.24, odds: 1250000, model: "coconut-cartoon3.glb", color: "#f4efe4", rim: "#6a4a30" },
    { name: "Waffle", emoji: "🧇", rarity: "legendary", points: 6.5, growth: 6.2, speed: 2.93, odds: 1000000, model: "waffle-cartoon3.glb", color: "#e0a04a", rim: "#c47828" },
    { name: "Dumpling", emoji: "🥟", rarity: "legendary", points: 6.3, growth: 5.85, speed: 2.22, odds: 750000, model: "dumpling-cartoon3.glb", color: "#f0e0c8", rim: "#e8c8a0" },
    { name: "Mango", emoji: "🥭", rarity: "legendary", points: 6.2, growth: 4.0, speed: 1.91, odds: 600000, model: "mango-cartoon3.glb", color: "#f0b030", rim: "#e07020" },
    { name: "Ricecake", emoji: "🍙", rarity: "legendary", points: 6.0, growth: 5.5, speed: 2.54, odds: 400000, model: "ricecake-cartoon3.glb", color: "#f4f0e4", rim: "#2a2a2a" },

    // Mythic — avg speed ~3.38
    { name: "Rice", emoji: "🍚", rarity: "mythic", points: 13.0, growth: 11.2, speed: 3.36, odds: 100000000, model: "rice-cartoon3.glb", color: "#f7f4ee", rim: "#e8d8c0" },
    { name: "Ramen", emoji: "🍜", rarity: "mythic", points: 12.3, growth: 10.6, speed: 3.26, odds: 90000000, model: "ramen-cartoon3.glb", color: "#e8a15a", rim: "#f4e4c8" },
    { name: "Steak", emoji: "🥩", rarity: "mythic", points: 11.5, growth: 9.4, speed: 4.00, odds: 80000000, model: "steak-ribeye.glb", color: "#a84838", rim: "#6a2820" },
    { name: "Boba", emoji: "🧋", rarity: "mythic", points: 11.0, growth: 9.8, speed: 3.84, odds: 75000000, model: "boba-cartoon3.glb", color: "#c4a07a", rim: "#2a241c" },
    { name: "Hotdog", emoji: "🌭", rarity: "mythic", points: 10.7, growth: 8.9, speed: 2.58, odds: 70000000, model: "hotdog-cartoon3.glb", color: "#e05838", rim: "#f0d2a0" },
    { name: "Sushi", emoji: "🍣", rarity: "mythic", points: 10.3, growth: 9.2, speed: 2.82, odds: 60000000, model: "sushi-cartoon3.glb", color: "#f4a0a0", rim: "#f7f4ee" },
    { name: "Avocado", emoji: "🥑", rarity: "mythic", points: 9.7, growth: 8.3, speed: 3.48, odds: 50000000, model: "avocado-cartoon3.glb", color: "#6aaa32", rim: "#c4a05a" },
    { name: "Donut", emoji: "🍩", rarity: "mythic", points: 9.0, growth: 8.1, speed: 3.72, odds: 40000000, model: "donut.glb", color: "#e8a0c0", rim: "#f2d06a" },
];

