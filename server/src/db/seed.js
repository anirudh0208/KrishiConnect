const path = require('path');
const crypto = require('crypto');
if (require.main === module) {
  require('dotenv').config({ path: path.join(__dirname, '..', '..', '.env') });
}
const bcrypt = require('bcryptjs');
const { db, normaliseCropKey } = require('./database');
const { buildCatalogAliasLookup } = require('./referenceData');
const { todayIST, addDaysIST } = require('../utils/dates');

function formatDateOffset(daysOffset) {
  return addDaysIST(todayIST(), daysOffset);
}

function generatePriceSeries({ basePrice, dailySlope, volatility, days = 30 }) {
  const points = [];
  for (let i = days - 1; i >= 0; i -= 1) {
    const step = days - 1 - i;
    const wave = Math.sin(step * 0.65) * volatility + Math.cos(step * 0.3) * (volatility * 0.4);
    const value = Math.max(1, Number((basePrice + dailySlope * step + wave).toFixed(2)));
    points.push({
      recorded_date: formatDateOffset(-i),
      price: value,
    });
  }
  return points;
}

function seedDatabase({ allowGeneratedPassword = false, forceOnEmptyCrops = false } = {}) {
  const demoPassword =
    process.env.DEMO_PASSWORD ||
    (process.env.NODE_ENV !== 'production'
      ? 'farmer123'
      : allowGeneratedPassword
        ? crypto.randomBytes(24).toString('hex')
        : '');

  if (forceOnEmptyCrops) {
    const existingCrops = db.prepare('SELECT COUNT(*) AS count FROM crops').get();
    if (existingCrops.count > 0) {
      return { seeded: false, reason: 'Database already populated' };
    }
  } else {
    const existingFarmers = db.prepare('SELECT COUNT(*) AS count FROM farmers').get();
    if (existingFarmers.count > 0) {
      return { seeded: false, reason: 'Database already populated' };
    }
  }

  if (!demoPassword) {
    throw new Error('DEMO_PASSWORD environment variable is required when seeding in production.');
  }

  const demoPasswordHash = bcrypt.hashSync(demoPassword, 10);

  const farmersData = [
    {
      full_name: 'Ramesh Gowda',
      phone: '9845012345',
      market_location: 'Chikmagalur Main Market',
      stall_timings: '6:00 AM - 1:30 PM',
    },
    {
      full_name: 'Lakshmi Devi',
      phone: '9845067890',
      market_location: 'Hassan Farmers Mandi',
      stall_timings: '6:30 AM - 2:00 PM',
    },
    {
      full_name: 'Suresh Naik',
      phone: '9740023456',
      market_location: 'Mysuru Devaraja Market',
      stall_timings: '5:30 AM - 12:30 PM',
    },
    {
      full_name: 'Kavitha Hegde',
      phone: '9900134567',
      market_location: 'Kodagu Madikeri Market',
      stall_timings: '7:00 AM - 2:30 PM',
    },
    {
      full_name: 'Manjunath Reddy',
      phone: '9880145678',
      market_location: 'Mandya Rythu Bazaar',
      stall_timings: '6:00 AM - 1:00 PM',
    },
  ];

  const insertFarmer = db.prepare(`
    INSERT INTO farmers (full_name, phone, password_hash, market_location, stall_timings)
    VALUES (@full_name, @phone, @password_hash, @market_location, @stall_timings)
    ON CONFLICT(phone) DO NOTHING
  `);
  const selectFarmerByPhone = db.prepare('SELECT id FROM farmers WHERE phone = ?');

  const farmerIds = {};
  const insertFarmersTx = db.transaction(() => {
    for (const f of farmersData) {
      const result = insertFarmer.run({
        ...f,
        password_hash: demoPasswordHash,
      });
      farmerIds[f.full_name] =
        result.changes > 0 ? result.lastInsertRowid : selectFarmerByPhone.get(f.phone).id;
    }
  });
  insertFarmersTx();

  const cropsData = [
    {
      farmer_id: farmerIds['Ramesh Gowda'],
      crop_name: 'Coffee Beans',
      category: 'Coffee & Plantation',
      price: 420,
      unit: 'kg',
      quantity: 85,
      status: 'Available',
      harvest_date: formatDateOffset(-3),
      market_location: 'Chikmagalur Main Market',
      description: 'Shade-grown Arabica parchment coffee beans, sun-dried and ready for roasting.',
    },
    {
      farmer_id: farmerIds['Kavitha Hegde'],
      crop_name: 'Coffee Beans',
      category: 'Coffee & Plantation',
      price: 435,
      unit: 'kg',
      quantity: 40,
      status: 'Limited Stock',
      harvest_date: formatDateOffset(-4),
      market_location: 'Kodagu Madikeri Market',
      description: 'Single-estate Coorg Arabica beans with rich cocoa notes.',
    },
    {
      farmer_id: farmerIds['Lakshmi Devi'],
      crop_name: 'Tomatoes',
      category: 'Vegetables',
      price: 38,
      unit: 'kg',
      quantity: 140,
      status: 'Available',
      harvest_date: formatDateOffset(-1),
      market_location: 'Hassan Farmers Mandi',
      description: 'Firm, vine-ripened Nati tomatoes harvested early morning.',
    },
    {
      farmer_id: farmerIds['Manjunath Reddy'],
      crop_name: 'Tomatoes',
      category: 'Vegetables',
      price: 34,
      unit: 'kg',
      quantity: 95,
      status: 'Available',
      harvest_date: formatDateOffset(0),
      market_location: 'Mandya Rythu Bazaar',
      description: 'Fresh hybrid red tomatoes ideal for retail and bulk buyers.',
    },
    {
      farmer_id: farmerIds['Suresh Naik'],
      crop_name: 'Onions',
      category: 'Vegetables',
      price: 44,
      unit: 'kg',
      quantity: 200,
      status: 'Available',
      harvest_date: formatDateOffset(-5),
      market_location: 'Mysuru Devaraja Market',
      description: 'Cured red onions with long shelf life and uniform bulb size.',
    },
    {
      farmer_id: farmerIds['Lakshmi Devi'],
      crop_name: 'Potatoes',
      category: 'Vegetables',
      price: 32,
      unit: 'kg',
      quantity: 160,
      status: 'Available',
      harvest_date: formatDateOffset(-6),
      market_location: 'Hassan Farmers Mandi',
      description: 'Clean highland table potatoes, medium to large grade.',
    },
    {
      farmer_id: farmerIds['Manjunath Reddy'],
      crop_name: 'Rice',
      category: 'Grains & Pulses',
      price: 62,
      unit: 'kg',
      quantity: 350,
      status: 'Available',
      harvest_date: formatDateOffset(-10),
      market_location: 'Mandya Rythu Bazaar',
      description: 'Aged Sona Masoori raw rice, milled locally without polishing.',
    },
    {
      farmer_id: farmerIds['Suresh Naik'],
      crop_name: 'Toor Dal',
      category: 'Grains & Pulses',
      price: 148,
      unit: 'kg',
      quantity: 30,
      status: 'Limited Stock',
      harvest_date: formatDateOffset(-12),
      market_location: 'Mysuru Devaraja Market',
      description: 'Unpolished farm-grown pigeon pea split dal.',
    },
    {
      farmer_id: farmerIds['Kavitha Hegde'],
      crop_name: 'Black Pepper',
      category: 'Spices & Herbs',
      price: 680,
      unit: 'kg',
      quantity: 25,
      status: 'Limited Stock',
      harvest_date: formatDateOffset(-7),
      market_location: 'Kodagu Madikeri Market',
      description: 'Bold-grade Malabar black pepper, sun-dried on bamboo mats.',
    },
    {
      farmer_id: farmerIds['Ramesh Gowda'],
      crop_name: 'Green Cardamom',
      category: 'Spices & Herbs',
      price: 1850,
      unit: 'kg',
      quantity: 0,
      status: 'Sold Out',
      harvest_date: formatDateOffset(-9),
      market_location: 'Chikmagalur Main Market',
      description: '8mm bold aromatic green cardamom pods from Malnad.',
    },
    {
      farmer_id: farmerIds['Suresh Naik'],
      crop_name: 'Bananas',
      category: 'Fruits',
      price: 55,
      unit: 'dozen',
      quantity: 70,
      status: 'Available',
      harvest_date: formatDateOffset(-1),
      market_location: 'Mysuru Devaraja Market',
      description: 'Sweet Yelakki bananas, naturally ripened.',
    },
    {
      farmer_id: farmerIds['Manjunath Reddy'],
      crop_name: 'Mangoes',
      category: 'Fruits',
      price: 120,
      unit: 'kg',
      quantity: 22,
      status: 'Limited Stock',
      harvest_date: formatDateOffset(-2),
      market_location: 'Mandya Rythu Bazaar',
      description: 'Carbide-free Badami mangoes, hand-picked at maturity.',
    },
    {
      farmer_id: farmerIds['Lakshmi Devi'],
      crop_name: 'Fresh Spinach',
      category: 'Leafy Greens',
      price: 25,
      unit: 'bunch',
      quantity: 60,
      status: 'Available',
      harvest_date: formatDateOffset(0),
      market_location: 'Hassan Farmers Mandi',
      description: 'Crisp organic palak bunches cut at dawn.',
    },
    {
      farmer_id: farmerIds['Ramesh Gowda'],
      crop_name: 'Coriander Leaves',
      category: 'Leafy Greens',
      price: 20,
      unit: 'bunch',
      quantity: 45,
      status: 'Available',
      harvest_date: formatDateOffset(0),
      market_location: 'Chikmagalur Main Market',
      description: 'Fragrant native coriander bunches with roots intact.',
    },
  ];

  const aliasLookup = buildCatalogAliasLookup(db);

  const insertCrop = db.prepare(`
    INSERT INTO crops (
      farmer_id, catalog_key, crop_name, category, price, unit, quantity,
      status, harvest_date, market_location, description
    ) VALUES (
      @farmer_id, @catalog_key, @crop_name, @category, @price, @unit, @quantity,
      @status, @harvest_date, @market_location, @description
    )
  `);

  const insertCropsTx = db.transaction(() => {
    for (const crop of cropsData) {
      const catalogMatch = aliasLookup.get(normaliseCropKey(crop.crop_name));
      insertCrop.run({
        ...crop,
        catalog_key: catalogMatch ? catalogMatch.key : null,
      });
    }
  });
  insertCropsTx();

  const trackedHistoryConfigs = [
    {
      crop_name: 'Coffee Beans',
      category: 'Coffee & Plantation',
      market_location: 'Chikmagalur Main Market',
      unit: 'kg',
      basePrice: 382,
      dailySlope: 1.35,
      volatility: 4.5,
    },
    {
      crop_name: 'Coffee Beans',
      category: 'Coffee & Plantation',
      market_location: 'Kodagu Madikeri Market',
      unit: 'kg',
      basePrice: 398,
      dailySlope: 1.25,
      volatility: 4.0,
    },
    {
      crop_name: 'Tomatoes',
      category: 'Vegetables',
      market_location: 'Hassan Farmers Mandi',
      unit: 'kg',
      basePrice: 48,
      dailySlope: -0.36,
      volatility: 2.2,
    },
    {
      crop_name: 'Tomatoes',
      category: 'Vegetables',
      market_location: 'Mandya Rythu Bazaar',
      unit: 'kg',
      basePrice: 44,
      dailySlope: -0.34,
      volatility: 1.9,
    },
    {
      crop_name: 'Onions',
      category: 'Vegetables',
      market_location: 'Mysuru Devaraja Market',
      unit: 'kg',
      basePrice: 36,
      dailySlope: 0.28,
      volatility: 1.4,
    },
    {
      crop_name: 'Potatoes',
      category: 'Vegetables',
      market_location: 'Hassan Farmers Mandi',
      unit: 'kg',
      basePrice: 31.5,
      dailySlope: 0.02,
      volatility: 0.8,
    },
    {
      crop_name: 'Rice',
      category: 'Grains & Pulses',
      market_location: 'Mandya Rythu Bazaar',
      unit: 'kg',
      basePrice: 61,
      dailySlope: 0.04,
      volatility: 0.9,
    },
    {
      crop_name: 'Black Pepper',
      category: 'Spices & Herbs',
      market_location: 'Kodagu Madikeri Market',
      unit: 'kg',
      basePrice: 635,
      dailySlope: 1.55,
      volatility: 7.5,
    },
    {
      crop_name: 'Bananas',
      category: 'Fruits',
      market_location: 'Mysuru Devaraja Market',
      unit: 'dozen',
      basePrice: 54,
      dailySlope: 0.03,
      volatility: 1.3,
    },
  ];

  const insertReport = db.prepare(`
    INSERT INTO price_reports (
      farmer_id, crop_key, crop_name, market_location, unit, price, reported_date, source
    ) VALUES (
      @farmer_id, @crop_key, @crop_name, @market_location, @unit, @price, @reported_date, @source
    )
  `);

  const existingDemoReports = db
    .prepare("SELECT COUNT(*) AS count FROM price_reports WHERE source = 'demo'")
    .get();

  if (existingDemoReports.count === 0) {
    const insertReportsTx = db.transaction(() => {
      for (const cfg of trackedHistoryConfigs) {
        const series = generatePriceSeries(cfg);
        const catalogMatch = aliasLookup.get(normaliseCropKey(cfg.crop_name));
        const crop_key = catalogMatch ? catalogMatch.key : normaliseCropKey(cfg.crop_name);
        for (const point of series) {
          insertReport.run({
            farmer_id: null,
            crop_key,
            crop_name: cfg.crop_name,
            market_location: cfg.market_location,
            unit: cfg.unit,
            price: point.price,
            reported_date: point.recorded_date,
            source: 'demo',
          });
        }
      }
    });
    insertReportsTx();
  }

  return { seeded: true };
}

if (require.main === module) {
  const result = seedDatabase();
  console.log('Seed result:', result);
}

module.exports = {
  seedDatabase,
};
