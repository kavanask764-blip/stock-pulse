export type CropCatalogItem = {
  name: string;
  category: "Vegetables" | "Fruits" | "Grains" | "Pulses";
  slug: string;
  image: string;
  unit: "kg" | "quintal" | "tonne";
  pricePerKg: number;
  description: string;
};

export const CROP_CATALOG: CropCatalogItem[] = [
  { name: "Tomato", category: "Vegetables", slug: "tomato", image: "/assets/crops/tomato.jpg", unit: "quintal", pricePerKg: 18, description: "Farm-fresh hybrid tomatoes, hand-picked and graded for firmness." },
  { name: "Onion", category: "Vegetables", slug: "onion", image: "/assets/crops/onion.jpg", unit: "quintal", pricePerKg: 24, description: "Well-cured red onions with good shelf life, stored in ventilated sheds." },
  { name: "Potato", category: "Vegetables", slug: "potato", image: "/assets/crops/potato.jpg", unit: "quintal", pricePerKg: 20, description: "Grade-A potatoes, uniform size, ideal for retail and processing." },
  { name: "Carrot", category: "Vegetables", slug: "carrot", image: "/assets/crops/carrot.jpg", unit: "quintal", pricePerKg: 30, description: "Sweet, crisp carrots harvested this week from red-soil farms." },
  { name: "Cabbage", category: "Vegetables", slug: "cabbage", image: "/assets/crops/cabbage.jpg", unit: "quintal", pricePerKg: 14, description: "Tight, heavy heads of cabbage with fresh outer leaves." },
  { name: "Cauliflower", category: "Vegetables", slug: "cauliflower", image: "/assets/crops/cauliflower.jpg", unit: "quintal", pricePerKg: 22, description: "Snow-white curds, carefully packed to avoid bruising." },
  { name: "Spinach", category: "Vegetables", slug: "spinach", image: "/assets/crops/spinach.jpg", unit: "kg", pricePerKg: 28, description: "Tender green spinach bunches, cut fresh on the morning of dispatch." },
  { name: "Green Chilli", category: "Vegetables", slug: "green-chilli", image: "/assets/crops/green-chilli.jpg", unit: "kg", pricePerKg: 45, description: "Pungent, bright green chillies with excellent colour retention." },
  { name: "Brinjal", category: "Vegetables", slug: "brinjal", image: "/assets/crops/brinjal.jpg", unit: "quintal", pricePerKg: 24, description: "Glossy purple brinjals, medium size, low seed content." },
  { name: "Cucumber", category: "Vegetables", slug: "cucumber", image: "/assets/crops/cucumber.jpg", unit: "quintal", pricePerKg: 20, description: "Hydroponic and field-grown cucumbers with a crisp bite." },
  { name: "Capsicum", category: "Vegetables", slug: "capsicum", image: "/assets/crops/capsicum.jpg", unit: "kg", pricePerKg: 40, description: "Thick-walled green capsicum, sorted by size for hotel supply." },
  { name: "Beans", category: "Vegetables", slug: "beans", image: "/assets/crops/beans.jpg", unit: "kg", pricePerKg: 50, description: "Tender country beans picked at the right maturity." },
  { name: "Lady's Finger", category: "Vegetables", slug: "ladys-finger", image: "/assets/crops/ladys-finger.jpg", unit: "kg", pricePerKg: 38, description: "Young, snap-fresh okra with minimal fibre." },
  { name: "Pumpkin", category: "Vegetables", slug: "pumpkin", image: "/assets/crops/pumpkin.jpg", unit: "quintal", pricePerKg: 14, description: "Sweet orange-flesh pumpkins, good for wholesale and catering." },
  { name: "Mango", category: "Fruits", slug: "mango", image: "/assets/crops/mango.jpg", unit: "quintal", pricePerKg: 90, description: "Naturally ripened Alphonso-style mangoes from managed orchards." },
  { name: "Banana", category: "Fruits", slug: "banana", image: "/assets/crops/banana.jpg", unit: "quintal", pricePerKg: 35, description: "Export-grade G9 banana bunches, uniform fingers." },
  { name: "Apple", category: "Fruits", slug: "apple", image: "/assets/crops/apple.jpg", unit: "kg", pricePerKg: 110, description: "Crisp apples from high-altitude orchards, hand-graded." },
  { name: "Orange", category: "Fruits", slug: "orange", image: "/assets/crops/orange.jpg", unit: "quintal", pricePerKg: 60, description: "Juicy oranges with a bright, sweet-tart balance." },
  { name: "Grapes", category: "Fruits", slug: "grapes", image: "/assets/crops/grapes.jpg", unit: "kg", pricePerKg: 85, description: "Seedless table grapes, packed in ventilated crates." },
  { name: "Papaya", category: "Fruits", slug: "papaya", image: "/assets/crops/papaya.jpg", unit: "quintal", pricePerKg: 30, description: "Red-flesh papaya at the right stage for market ripening." },
  { name: "Watermelon", category: "Fruits", slug: "watermelon", image: "/assets/crops/watermelon.jpg", unit: "quintal", pricePerKg: 15, description: "Field-ripened watermelons, sweet and heavy for their size." },
  { name: "Pomegranate", category: "Fruits", slug: "pomegranate", image: "/assets/crops/pomegranate.jpg", unit: "kg", pricePerKg: 120, description: "Deep-red Bhagwa pomegranates with firm arils." },
  { name: "Rice", category: "Grains", slug: "rice", image: "/assets/crops/rice.jpg", unit: "quintal", pricePerKg: 45, description: "Clean, double-polished sona masuri rice from the current harvest." },
  { name: "Wheat", category: "Grains", slug: "wheat", image: "/assets/crops/wheat.jpg", unit: "quintal", pricePerKg: 32, description: "Dry, high-test-weight wheat suitable for flour mills." },
  { name: "Maize", category: "Grains", slug: "maize", image: "/assets/crops/maize.jpg", unit: "quintal", pricePerKg: 24, description: "Yellow maize with low moisture, cleaned and bagged." },
  { name: "Ragi", category: "Grains", slug: "ragi", image: "/assets/crops/ragi.jpg", unit: "quintal", pricePerKg: 38, description: "Finger millet from rain-fed farms, stone-free and sun-dried." },
  { name: "Jowar", category: "Grains", slug: "jowar", image: "/assets/crops/jowar.jpg", unit: "quintal", pricePerKg: 36, description: "White jowar with bold grain, ideal for roti flour." },
  { name: "Toor Dal", category: "Pulses", slug: "toor-dal", image: "/assets/crops/toor-dal.jpg", unit: "quintal", pricePerKg: 105, description: "Hand-sorted pigeon peas, uniform colour and low broken percentage." },
  { name: "Green Gram", category: "Pulses", slug: "green-gram", image: "/assets/crops/green-gram.jpg", unit: "quintal", pricePerKg: 95, description: "Shiny green gram with high germination, cleaned twice." },
  { name: "Chickpeas", category: "Pulses", slug: "chickpeas", image: "/assets/crops/chickpeas.jpg", unit: "quintal", pricePerKg: 85, description: "Bold desi chickpeas, sorted and packed in new jute bags." },
  { name: "Black Gram", category: "Pulses", slug: "black-gram", image: "/assets/crops/black-gram.jpg", unit: "quintal", pricePerKg: 110, description: "Premium urad dal with consistent size and clean appearance." }
];

export const CATEGORY_INFO = [
  {
    name: "Vegetables",
    slug: "vegetables",
    image: "/assets/crops/tomato.jpg",
    description: "Leafy greens, roots, gourds and everyday kitchen staples."
  },
  {
    name: "Fruits",
    slug: "fruits",
    image: "/assets/crops/mango.jpg",
    description: "Seasonal and year-round fruit, graded for retail and export."
  },
  {
    name: "Grains",
    slug: "grains",
    image: "/assets/crops/wheat.jpg",
    description: "Cereals and millets from current-harvest, dry storage."
  },
  {
    name: "Pulses",
    slug: "pulses",
    image: "/assets/crops/chickpeas.jpg",
    description: "Dal and whole pulses, cleaned and sorted at the farm."
  }
] as const;

export function cropImage(name: string) {
  const key = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
  const found = CROP_CATALOG.find(
    (crop) => crop.slug === key || crop.name.toLowerCase() === name.toLowerCase()
  );
  return found?.image ?? "/assets/fallback-crop.svg";
}
