export type Market = {
  name: string;
  district: string;
  state: string;
  lat: number;
  lng: number;
};

export const MARKETS: Market[] = [
  { name: "Yeshwanthpur APMC", district: "Bengaluru Urban", state: "Karnataka", lat: 13.0284, lng: 77.5541 },
  { name: "Binny Mill Market", district: "Bengaluru Urban", state: "Karnataka", lat: 12.9719, lng: 77.5713 },
  { name: "Mysuru APMC", district: "Mysuru", state: "Karnataka", lat: 12.2958, lng: 76.6394 },
  { name: "Hubballi APMC", district: "Dharwad", state: "Karnataka", lat: 15.3647, lng: 75.124 },
  { name: "Belagavi APMC", district: "Belagavi", state: "Karnataka", lat: 15.8497, lng: 74.4977 },
  { name: "Davanagere APMC", district: "Davanagere", state: "Karnataka", lat: 14.4644, lng: 75.9218 },
  { name: "Shivamogga APMC", district: "Shivamogga", state: "Karnataka", lat: 13.9299, lng: 75.5681 },
  { name: "Mangaluru APMC", district: "Dakshina Kannada", state: "Karnataka", lat: 12.9141, lng: 74.856 },
  { name: "Kalaburagi APMC", district: "Kalaburagi", state: "Karnataka", lat: 17.3297, lng: 76.8343 },
  { name: "Pune Market Yard", district: "Pune", state: "Maharashtra", lat: 18.5204, lng: 73.8567 },
  { name: "Vashi APMC", district: "Thane", state: "Maharashtra", lat: 19.0771, lng: 72.9985 },
  { name: "Azadpur Mandi", district: "North Delhi", state: "Delhi", lat: 28.7041, lng: 77.1025 },
  { name: "Koyambedu Market", district: "Chennai", state: "Tamil Nadu", lat: 13.0694, lng: 80.1948 },
  { name: "Madurai Central Market", district: "Madurai", state: "Tamil Nadu", lat: 9.9252, lng: 78.1198 },
  { name: "Gudimalkapur Market", district: "Hyderabad", state: "Telangana", lat: 17.385, lng: 78.4867 },
  { name: "Warangal APMC", district: "Warangal", state: "Telangana", lat: 17.9689, lng: 79.5941 },
  { name: "Indore Mandi", district: "Indore", state: "Madhya Pradesh", lat: 22.7196, lng: 75.8577 },
  { name: "Jaipur Muhana Mandi", district: "Jaipur", state: "Rajasthan", lat: 26.9124, lng: 75.7873 },
  { name: "Ahmedabad APMC", district: "Ahmedabad", state: "Gujarat", lat: 23.0225, lng: 72.5714 },
  { name: "Ludhiana APMC", district: "Ludhiana", state: "Punjab", lat: 30.901, lng: 75.8573 },
  { name: "Sealdah Market", district: "Kolkata", state: "West Bengal", lat: 22.5726, lng: 88.3639 },
  { name: "Patna Market", district: "Patna", state: "Bihar", lat: 25.5941, lng: 85.1376 },
  { name: "Lucknow Mandi", district: "Lucknow", state: "Uttar Pradesh", lat: 26.8467, lng: 80.9462 },
  { name: "Vijayawada Market", district: "Krishna", state: "Andhra Pradesh", lat: 16.5062, lng: 80.648 },
  { name: "Raichur APMC", district: "Raichur", state: "Karnataka", lat: 16.2076, lng: 77.3463 },
  { name: "Ballari APMC", district: "Ballari", state: "Karnataka", lat: 15.1394, lng: 76.9214 }
];

export const DISTRICTS: Record<string, { lat: number; lng: number; state: string }> = {
  "Bengaluru Urban": { lat: 12.9716, lng: 77.5946, state: "Karnataka" },
  Bengaluru: { lat: 12.9716, lng: 77.5946, state: "Karnataka" },
  Mysuru: { lat: 12.2958, lng: 76.6394, state: "Karnataka" },
  Dharwad: { lat: 15.4589, lng: 75.0078, state: "Karnataka" },
  Belagavi: { lat: 15.8497, lng: 74.4977, state: "Karnataka" },
  Davanagere: { lat: 14.4644, lng: 75.9218, state: "Karnataka" },
  Shivamogga: { lat: 13.9299, lng: 75.5681, state: "Karnataka" },
  "Dakshina Kannada": { lat: 12.9141, lng: 74.856, state: "Karnataka" },
  Kalaburagi: { lat: 17.3297, lng: 76.8343, state: "Karnataka" },
  Raichur: { lat: 16.2076, lng: 77.3463, state: "Karnataka" },
  Ballari: { lat: 15.1394, lng: 76.9214, state: "Karnataka" },
  Tumakuru: { lat: 13.3379, lng: 77.1173, state: "Karnataka" },
  Hassan: { lat: 13.0068, lng: 76.0996, state: "Karnataka" },
  Mandya: { lat: 12.5218, lng: 76.8951, state: "Karnataka" },
  Pune: { lat: 18.5204, lng: 73.8567, state: "Maharashtra" },
  Thane: { lat: 19.2183, lng: 72.9781, state: "Maharashtra" },
  Nashik: { lat: 19.9975, lng: 73.7898, state: "Maharashtra" },
  "North Delhi": { lat: 28.7041, lng: 77.1025, state: "Delhi" },
  Chennai: { lat: 13.0827, lng: 80.2707, state: "Tamil Nadu" },
  Madurai: { lat: 9.9252, lng: 78.1198, state: "Tamil Nadu" },
  Hyderabad: { lat: 17.385, lng: 78.4867, state: "Telangana" },
  Warangal: { lat: 17.9689, lng: 79.5941, state: "Telangana" },
  Indore: { lat: 22.7196, lng: 75.8577, state: "Madhya Pradesh" },
  Jaipur: { lat: 26.9124, lng: 75.7873, state: "Rajasthan" },
  Ahmedabad: { lat: 23.0225, lng: 72.5714, state: "Gujarat" },
  Ludhiana: { lat: 30.901, lng: 75.8573, state: "Punjab" },
  Kolkata: { lat: 22.5726, lng: 88.3639, state: "West Bengal" },
  Patna: { lat: 25.5941, lng: 85.1376, state: "Bihar" },
  Lucknow: { lat: 26.8467, lng: 80.9462, state: "Uttar Pradesh" },
  Krishna: { lat: 16.5062, lng: 80.648, state: "Andhra Pradesh" },
  Nagpur: { lat: 21.1458, lng: 79.0882, state: "Maharashtra" },
  Surat: { lat: 21.1702, lng: 72.8311, state: "Gujarat" },
  Coimbatore: { lat: 11.0168, lng: 76.9558, state: "Tamil Nadu" }
};

export const CROP_BASE_PRICES: Record<string, { category: string; min: number; max: number; modal: number }> = {
  Tomato: { category: "Vegetables", min: 1200, max: 2200, modal: 1700 },
  Onion: { category: "Vegetables", min: 1800, max: 2800, modal: 2300 },
  Potato: { category: "Vegetables", min: 1500, max: 2400, modal: 1900 },
  Carrot: { category: "Vegetables", min: 2000, max: 3200, modal: 2600 },
  Cabbage: { category: "Vegetables", min: 900, max: 1600, modal: 1200 },
  Cauliflower: { category: "Vegetables", min: 1200, max: 2200, modal: 1700 },
  Spinach: { category: "Vegetables", min: 1500, max: 2500, modal: 2000 },
  "Green Chilli": { category: "Vegetables", min: 3000, max: 5500, modal: 4200 },
  Brinjal: { category: "Vegetables", min: 1500, max: 2800, modal: 2100 },
  Cucumber: { category: "Vegetables", min: 1000, max: 2000, modal: 1500 },
  Capsicum: { category: "Vegetables", min: 2500, max: 4200, modal: 3300 },
  Beans: { category: "Vegetables", min: 3000, max: 5000, modal: 4000 },
  "Lady's Finger": { category: "Vegetables", min: 2000, max: 3500, modal: 2800 },
  Pumpkin: { category: "Vegetables", min: 800, max: 1500, modal: 1100 },
  Mango: { category: "Fruits", min: 4000, max: 9000, modal: 6500 },
  Banana: { category: "Fruits", min: 1500, max: 3000, modal: 2200 },
  Apple: { category: "Fruits", min: 6000, max: 11000, modal: 8500 },
  Orange: { category: "Fruits", min: 3500, max: 6500, modal: 5000 },
  Grapes: { category: "Fruits", min: 5000, max: 9000, modal: 7000 },
  Papaya: { category: "Fruits", min: 2000, max: 3500, modal: 2700 },
  Watermelon: { category: "Fruits", min: 700, max: 1500, modal: 1100 },
  Pomegranate: { category: "Fruits", min: 6000, max: 12000, modal: 9000 },
  Rice: { category: "Grains", min: 2200, max: 3800, modal: 3000 },
  Wheat: { category: "Grains", min: 2100, max: 3200, modal: 2700 },
  Maize: { category: "Grains", min: 1800, max: 2600, modal: 2200 },
  Ragi: { category: "Grains", min: 2800, max: 4200, modal: 3500 },
  Jowar: { category: "Grains", min: 2500, max: 4000, modal: 3200 },
  "Toor Dal": { category: "Pulses", min: 7000, max: 11000, modal: 9000 },
  "Green Gram": { category: "Pulses", min: 6500, max: 9500, modal: 8000 },
  Chickpeas: { category: "Pulses", min: 5500, max: 8500, modal: 7000 },
  "Black Gram": { category: "Pulses", min: 7000, max: 10500, modal: 8800 }
};

export const MARKET_SOURCE_SAMPLE =
  "SAMPLE DATA — illustrative Agmarknet-style dataset bundled with CropConnect. Not live.";
