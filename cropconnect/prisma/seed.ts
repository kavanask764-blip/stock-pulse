import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { CROP_CATALOG, CATEGORY_INFO } from "../src/lib/crop-catalog";
import { CROP_BASE_PRICES, MARKETS, MARKET_SOURCE_SAMPLE } from "../src/lib/indian-markets";

const prisma = new PrismaClient();

const DEMO_PHONE = "0000000000"; // deliberately non-dialable placeholder for demo accounts

function mulberry32(seed: number) {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function round10(value: number) {
  return Math.max(10, Math.round(value / 10) * 10);
}

async function clean() {
  await prisma.review.deleteMany();
  await prisma.message.deleteMany();
  await prisma.farmerLocation.deleteMany();
  await prisma.storageBooking.deleteMany();
  await prisma.transportBooking.deleteMany();
  await prisma.order.deleteMany();
  await prisma.counterOffer.deleteMany();
  await prisma.purchaseOffer.deleteMany();
  await prisma.cropListing.deleteMany();
  await prisma.marketPrice.deleteMany();
  await prisma.cropCategory.deleteMany();
  await prisma.transportProvider.deleteMany();
  await prisma.storageProvider.deleteMany();
  await prisma.buyerProfile.deleteMany();
  await prisma.farmerProfile.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.user.deleteMany();
}

async function main() {
  console.log("Cleaning existing demo data…");
  await clean();

  const farmerHash = await bcrypt.hash("Farmer@123", 12);
  const buyerHash = await bcrypt.hash("Buyer@123", 12);
  const transportHash = await bcrypt.hash("Transport@123", 12);
  const storageHash = await bcrypt.hash("Storage@123", 12);
  const adminHash = await bcrypt.hash("Admin@123", 12);

  console.log("Creating categories…");
  const categories = new Map<string, string>();
  for (const cat of CATEGORY_INFO) {
    const row = await prisma.cropCategory.create({
      data: { name: cat.name, slug: cat.slug, imageUrl: cat.image, description: cat.description }
    });
    categories.set(cat.name, row.id);
  }

  console.log("Creating users…");
  const admin = await prisma.user.create({
    data: {
      name: "Platform Admin",
      email: "admin@cropconnect.in",
      phone: DEMO_PHONE,
      passwordHash: adminHash,
      role: "ADMIN"
    }
  });

  const ravi = await prisma.user.create({
    data: {
      name: "Ravi Kumar",
      email: "farmer@cropconnect.in",
      phone: DEMO_PHONE,
      passwordHash: farmerHash,
      role: "FARMER",
      farmerProfile: {
        create: {
          village: "Hosakote",
          district: "Mysuru",
          state: "Karnataka",
          farmLocation: "Hosakote village, Mysuru taluk",
          farmLat: 12.3245,
          farmLng: 76.7211,
          bio: "Second-generation farmer growing vegetables on 6 acres. Direct-to-buyer only."
        }
      }
    }
  });

  const lakshmi = await prisma.user.create({
    data: {
      name: "Lakshmi Devi",
      email: "lakshmi.farmer@cropconnect.in",
      phone: DEMO_PHONE,
      passwordHash: farmerHash,
      role: "FARMER",
      farmerProfile: {
        create: {
          village: "Machanahalli",
          district: "Mandya",
          state: "Karnataka",
          farmLocation: "Machanahalli, Mandya",
          farmLat: 12.5218,
          farmLng: 76.8951,
          bio: "Women-led farm collective producing fruit and vegetables."
        }
      }
    }
  });

  const manjunath = await prisma.user.create({
    data: {
      name: "Manjunath Gowda",
      email: "manjunath.farmer@cropconnect.in",
      phone: DEMO_PHONE,
      passwordHash: farmerHash,
      role: "FARMER",
      farmerProfile: {
        create: {
          village: "Anagodu",
          district: "Davanagere",
          state: "Karnataka",
          farmLocation: "Anagodu, Davanagere",
          farmLat: 14.4644,
          farmLng: 75.9218,
          bio: "Grain and pulse grower working with local FPOs."
        }
      }
    }
  });

  const savitha = await prisma.user.create({
    data: {
      name: "Savitha Hegde",
      email: "savitha.farmer@cropconnect.in",
      phone: DEMO_PHONE,
      passwordHash: farmerHash,
      role: "FARMER",
      farmerProfile: {
        create: {
          village: "Sakleshpur",
          district: "Hassan",
          state: "Karnataka",
          farmLocation: "Sakleshpur, Hassan",
          farmLat: 13.0068,
          farmLng: 76.0996,
          bio: "Grows fruit and spices in the Western Ghats foothills."
        }
      }
    }
  });

  const basavaraj = await prisma.user.create({
    data: {
      name: "Basavaraj Patil",
      email: "basavaraj.farmer@cropconnect.in",
      phone: DEMO_PHONE,
      passwordHash: farmerHash,
      role: "FARMER",
      farmerProfile: {
        create: {
          village: "Afzalpur",
          district: "Kalaburagi",
          state: "Karnataka",
          farmLocation: "Afzalpur, Kalaburagi",
          farmLat: 17.3297,
          farmLng: 76.8343,
          bio: "Pulse farmer using soil-health cards and drip irrigation."
        }
      }
    }
  });

  const buyer = await prisma.user.create({
    data: {
      name: "Priya Menon",
      email: "buyer@cropconnect.in",
      phone: DEMO_PHONE,
      passwordHash: buyerHash,
      role: "BUYER",
      buyerProfile: {
        create: {
          businessName: "FreshBasket Retail",
          businessType: "Retailer",
          deliveryLocation: "Indiranagar, Bengaluru 560038",
          gstNumber: "29DEMO1234F1Z5"
        }
      }
    }
  });

  const buyer2 = await prisma.user.create({
    data: {
      name: "Arjun Shetty",
      email: "buyer2@cropconnect.in",
      phone: DEMO_PHONE,
      passwordHash: buyerHash,
      role: "BUYER",
      buyerProfile: {
        create: {
          businessName: "SpiceRoute Foods",
          businessType: "Food Processor",
          deliveryLocation: "Peenya Industrial Area, Bengaluru"
        }
      }
    }
  });

  const transportProviders = [];
  const transportSeed = [
    { name: "Karnataka Farm Logistics", email: "transport@cropconnect.in", vehicleType: "Medium Truck (14 ft)", capacity: "7 tonnes", serviceArea: "Karnataka, Goa", charges: 32, photo: "/assets/transport/truck-1.jpg", description: "Crop-friendly trucks with tarpaulin cover and loading help." },
    { name: "GreenRoad Carriers", email: "greenroad@cropconnect.in", vehicleType: "Mini Truck (Tata Ace)", capacity: "1.5 tonnes", serviceArea: "Bengaluru, Mysuru, Mandya", charges: 24, photo: "/assets/transport/truck-2.jpg", description: "Same-day collection for perishable vegetables." },
    { name: "Cauvery Cold Chain", email: "coldchain@cropconnect.in", vehicleType: "Refrigerated Truck", capacity: "5 tonnes", serviceArea: "South India", charges: 48, photo: "/assets/transport/truck-3.jpg", description: "Temperature-controlled transport for fruit and dairy." },
    { name: "Shivamogga Goods", email: "shivamogga.transport@cropconnect.in", vehicleType: "Large Truck (22 ft)", capacity: "15 tonnes", serviceArea: "Karnataka, Maharashtra", charges: 38, photo: "/assets/transport/truck-1.jpg", description: "Bulk grain movement with GPS tracking." }
  ];

  for (const item of transportSeed) {
    const user = await prisma.user.create({
      data: {
        name: item.name,
        email: item.email,
        phone: DEMO_PHONE,
        passwordHash: transportHash,
        role: "TRANSPORT",
        transportProfile: {
          create: {
            vehicleType: item.vehicleType,
            capacity: item.capacity,
            serviceArea: item.serviceArea,
            charges: item.charges,
            vehiclePhoto: item.photo,
            description: item.description
          }
        }
      },
      include: { transportProfile: true }
    });
    transportProviders.push(user.transportProfile!);
  }

  const storageProviders = [];
  const storageSeed = [
    { name: "Mysuru Cold Storage", email: "storage@cropconnect.in", facility: "Mysuru Fresh Cold Storage", owner: "Nandini Rao", location: "Hebbal Industrial Area, Mysuru", district: "Mysuru", capacity: 1200, available: 640, crops: "Vegetables, Fruits", temp: "2°C to 8°C", charges: 1800, photo: "/assets/storage/storage-1.jpg" },
    { name: "Hubballi Grain Vault", email: "grainvault@cropconnect.in", facility: "Hubballi Grain Vault", owner: "Suresh Kulkarni", location: "Gokul Road, Hubballi", district: "Dharwad", capacity: 3500, available: 2100, crops: "Grains, Pulses", temp: "18°C to 24°C", charges: 950, photo: "/assets/storage/storage-2.jpg" },
    { name: "Mandya CoolFarm", email: "coolfarm@cropconnect.in", facility: "Mandya CoolFarm", owner: "Kavya N", location: "Bannur Road, Mandya", district: "Mandya", capacity: 800, available: 300, crops: "Fruits, Vegetables", temp: "0°C to 4°C", charges: 2100, photo: "/assets/storage/storage-3.jpg" },
    { name: "Kalaburagi Pulse Hub", email: "pulsehub@cropconnect.in", facility: "Kalaburagi Pulse Hub", owner: "Imran Shaikh", location: "APMC Road, Kalaburagi", district: "Kalaburagi", capacity: 5000, available: 4200, crops: "Pulses, Grains", temp: "20°C to 26°C", charges: 800, photo: "/assets/storage/storage-2.jpg" }
  ];

  for (const item of storageSeed) {
    const user = await prisma.user.create({
      data: {
        name: item.name,
        email: item.email,
        phone: DEMO_PHONE,
        passwordHash: storageHash,
        role: "STORAGE",
        storageProfile: {
          create: {
            facilityName: item.facility,
            ownerName: item.owner,
            contactNumber: DEMO_PHONE,
            location: item.location,
            district: item.district,
            state: "Karnataka",
            capacityTonnes: item.capacity,
            availableTonnes: item.available,
            cropTypes: item.crops,
            temperatureRange: item.temp,
            charges: item.charges,
            facilityPhoto: item.photo
          }
        }
      },
      include: { storageProfile: true }
    });
    storageProviders.push(user.storageProfile!);
  }

  console.log("Creating crop listings…");
  const farmers = [
    { user: ravi, village: "Hosakote", district: "Mysuru", pickup: "Hosakote village, Mysuru taluk", lat: 12.3245, lng: 76.7211 },
    { user: lakshmi, village: "Machanahalli", district: "Mandya", pickup: "Machanahalli farm gate, Mandya", lat: 12.5218, lng: 76.8951 },
    { user: manjunath, village: "Anagodu", district: "Davanagere", pickup: "Anagodu APMC road, Davanagere", lat: 14.4644, lng: 75.9218 },
    { user: savitha, village: "Sakleshpur", district: "Hassan", pickup: "Sakleshpur estate gate, Hassan", lat: 13.0068, lng: 76.0996 },
    { user: basavaraj, village: "Afzalpur", district: "Kalaburagi", pickup: "Afzalpur village, Kalaburagi", lat: 17.3297, lng: 76.8343 }
  ];

  const listings = [];
  const selected = CROP_CATALOG.filter((_, index) => index % 4 !== 3).slice(0, 26);
  for (let i = 0; i < selected.length; i++) {
    const crop = selected[i];
    const farmer = farmers[i % farmers.length];
    const qtyMultiplier = crop.unit === "kg" ? 400 : crop.unit === "quintal" ? 35 : 2;
    const listing = await prisma.cropListing.create({
      data: {
        farmerId: farmer.user.id,
        categoryId: categories.get(crop.category)!,
        cropName: crop.name,
        imageUrl: crop.image,
        description: `${crop.description} Grown with guided fertiliser use and harvested to order. Payment on delivery or UPI after quality check.`,
        quantity: Math.round(qtyMultiplier * (1 + (i % 3) * 0.35)),
        unit: crop.unit,
        expectedPrice: Math.round(crop.pricePerKg * (0.92 + (i % 4) * 0.04) * 100) / 100,
        quality: i % 5 === 0 ? "A" : i % 3 === 0 ? "B" : "A",
        harvestDate: new Date(Date.now() - (i % 8) * 86400000),
        village: farmer.village,
        district: farmer.district,
        state: "Karnataka",
        pickupLocation: farmer.pickup,
        lat: farmer.lat,
        lng: farmer.lng,
        status: "ACTIVE",
        createdAt: new Date(Date.now() - i * 3600 * 1000)
      }
    });
    listings.push(listing);
  }

  console.log("Creating sample negotiations…");
  const tomato = listings.find((l) => l.cropName === "Tomato")!;
  const onion = listings.find((l) => l.cropName === "Onion")!;
  const potato = listings.find((l) => l.cropName === "Potato")!;

  const offerTomato = await prisma.purchaseOffer.create({
    data: {
      listingId: tomato.id,
      buyerId: buyer.id,
      farmerId: tomato.farmerId,
      quantity: 15,
      offeredPrice: 16,
      deliveryLocation: "FreshBasket store, Indiranagar, Bengaluru",
      preferredDate: new Date(Date.now() + 3 * 86400000),
      message: "We can collect with our own vehicle. Looking for firm, uniform fruit.",
      contactPreference: "CHAT",
      status: "PENDING",
      latestActor: "BUYER"
    }
  });

  const offerOnion = await prisma.purchaseOffer.create({
    data: {
      listingId: onion.id,
      buyerId: buyer2.id,
      farmerId: onion.farmerId,
      quantity: 20,
      offeredPrice: 22,
      deliveryLocation: "SpiceRoute processing unit, Peenya, Bengaluru",
      message: "Please confirm moisture level and bag weight.",
      contactPreference: "PHONE",
      status: "COUNTERED",
      latestActor: "FARMER"
    }
  });
  await prisma.counterOffer.create({
    data: {
      offerId: offerOnion.id,
      actorId: onion.farmerId,
      actorRole: "FARMER",
      price: 24,
      quantity: 20,
      message: "I can do ₹24/kg for 20 quintals, bags included. Dispatch within two days."
    }
  });

  const potatoOffer = await prisma.purchaseOffer.create({
    data: {
      listingId: potato.id,
      buyerId: buyer.id,
      farmerId: potato.farmerId,
      quantity: 10,
      offeredPrice: 18,
      deliveryLocation: "FreshBasket warehouse, Whitefield, Bengaluru",
      message: "Trial order for our weekend retail pack.",
      contactPreference: "CHAT",
      status: "COUNTERED",
      latestActor: "FARMER"
    }
  });
  await prisma.counterOffer.create({
    data: {
      offerId: potatoOffer.id,
      actorId: potato.farmerId,
      actorRole: "FARMER",
      price: 19.5,
      quantity: 10,
      message: "₹19.5/kg works. I can pack in 25 kg mesh bags."
    }
  });

  console.log("Creating transport and storage requests…");
  await prisma.transportBooking.create({
    data: {
      farmerId: ravi.id,
      providerId: transportProviders[0].id,
      pickup: "Hosakote village, Mysuru",
      dropoff: "Yeshwanthpur APMC, Bengaluru",
      scheduledAt: new Date(Date.now() + 2 * 86400000),
      quantity: "20 quintal tomato",
      notes: "Please bring tarpaulin sheets. Loading help available at farm.",
      status: "PENDING"
    }
  });
  await prisma.storageBooking.create({
    data: {
      farmerId: ravi.id,
      storageId: storageProviders[0].id,
      cropName: "Tomato",
      quantityTonnes: 3,
      fromDate: new Date(Date.now() + 4 * 86400000),
      toDate: new Date(Date.now() + 14 * 86400000),
      notes: "Short-term holding until the weekend price improves.",
      status: "PENDING"
    }
  });

  console.log("Creating notifications…");
  await prisma.notification.createMany({
    data: [
      {
        userId: tomato.farmerId,
        type: "OFFER",
        title: "New buyer offer",
        body: "Priya Menon offered ₹16/kg for 15 quintal of Tomato.",
        link: "/dashboard/farmer?tab=offers"
      },
      {
        userId: tomato.farmerId,
        type: "TRANSPORT",
        title: "Transport request sent",
        body: "Your request to Karnataka Farm Logistics is awaiting confirmation.",
        link: "/dashboard/farmer?tab=transport"
      },
      {
        userId: buyer.id,
        type: "OFFER",
        title: "Counter offer received",
        body: "Ravi Kumar countered your Potato offer at ₹19.5/kg.",
        link: "/dashboard/buyer?tab=offers"
      },
      {
        userId: buyer.id,
        type: "SYSTEM",
        title: "Welcome to CropConnect",
        body: "Browse fresh listings directly from verified farmer profiles.",
        link: "/marketplace"
      }
    ]
  });

  console.log("Creating sample market price history…");
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const priceRows: Array<{
    cropName: string; category: string; marketName: string; district: string; state: string;
    minPrice: number; maxPrice: number; modalPrice: number; date: Date; source: string;
    isSample: boolean; lat: number; lng: number;
  }> = [];

  const cropNames = Object.keys(CROP_BASE_PRICES);
  for (let c = 0; c < cropNames.length; c++) {
    const cropName = cropNames[c];
    const base = CROP_BASE_PRICES[cropName];
    const rand = mulberry32(1000 + c * 97);
    const marketCount = 12;
    for (let m = 0; m < marketCount; m++) {
      const market = MARKETS[(c * 3 + m) % MARKETS.length];
      const marketFactor = 0.92 + ((m * 7 + c) % 13) / 100;
      for (let day = 29; day >= 0; day--) {
        const date = new Date(today);
        date.setDate(today.getDate() - day);
        const wave = Math.sin((day + c) / 4.2) * 0.045;
        const noise = (rand() - 0.5) * 0.1;
        const modal = round10(base.modal * marketFactor * (1 + wave + noise));
        const min = round10(modal * (0.88 + rand() * 0.03));
        const max = round10(modal * (1.08 + rand() * 0.04));
        priceRows.push({
          cropName,
          category: base.category,
          marketName: market.name,
          district: market.district,
          state: market.state,
          minPrice: min,
          maxPrice: max,
          modalPrice: modal,
          date,
          source: MARKET_SOURCE_SAMPLE,
          isSample: true,
          lat: market.lat,
          lng: market.lng
        });
      }
    }
  }

  for (let i = 0; i < priceRows.length; i += 800) {
    await prisma.marketPrice.createMany({ data: priceRows.slice(i, i + 800) });
  }

  console.log(`Seed complete. ${listings.length} listings, ${priceRows.length} sample price rows.`);
  console.log("\nDemo logins:");
  console.log("  Farmer    farmer@cropconnect.in / Farmer@123");
  console.log("  Buyer     buyer@cropconnect.in / Buyer@123");
  console.log("  Transport transport@cropconnect.in / Transport@123");
  console.log("  Storage   storage@cropconnect.in / Storage@123");
  console.log("  Admin     admin@cropconnect.in / Admin@123");
  console.log("\nDemo accounts use non-dialable placeholder phone numbers. Register real accounts to test calling.");
  console.log("Two open negotiations are seeded: buyer@ (Tomato/Potato) and buyer2@ (Onion, counter received).");
  void admin;
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
