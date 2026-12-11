import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import path from 'path';
import { fileURLToPath } from 'url';
import { env, validateRequiredEnv } from '../config/env.js';
import { connectDB } from '../config/db.js';
import { getPackagingOption } from '../config/pricingConfig.js';
import { User } from '../models/User.js';
import { Supplier } from '../models/Supplier.js';
import { Product } from '../models/Product.js';
import { Hamper } from '../models/Hamper.js';
import { calculateProductEcoScore } from '../services/ecoScoreService.js';
import { SUPPLIERS_SEED, PRODUCTS_SEED, TEMPLATES_SEED } from './seedData.js';
import { writeProductSvgFile } from './svgGenerator.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SVG_OUTPUT_DIR = path.resolve(__dirname, '../../../client/public/images/products');

async function seed() {
  validateRequiredEnv({ requireSeedAdmin: true });
  await connectDB(env.mongodbUri);
  console.log('Connected to MongoDB for seeding...');

  // 1. Admin user (idempotent upsert by email)
  const adminEmail = env.adminEmail.toLowerCase().trim();
  const passwordHash = await bcrypt.hash(env.adminPassword, 10);
  await User.findOneAndUpdate(
    { email: adminEmail },
    {
      $set: {
        name: 'Platform Administrator',
        email: adminEmail,
        passwordHash,
        role: 'admin',
        companyName: 'GreenCraft Corporate Gifting',
      },
    },
    { upsert: true, new: true }
  );
  console.log(`Admin ready: ${adminEmail}`);

  // 2. Suppliers (idempotent upsert by name)
  const supplierByName = new Map();
  for (const sup of SUPPLIERS_SEED) {
    const doc = await Supplier.findOneAndUpdate(
      { name: sup.name },
      { $set: { ...sup, isActive: true } },
      { upsert: true, new: true }
    );
    supplierByName.set(sup.name, doc._id);
  }
  console.log(`Seeded ${supplierByName.size} suppliers.`);

  // 3. Products + local SVG illustrations (idempotent upsert by slug)
  const productBySlug = new Map();
  for (const item of PRODUCTS_SEED) {
    const supplierId = supplierByName.get(item.supplierName);
    if (!supplierId) {
      throw new Error(`Missing supplier for product ${item.slug}: ${item.supplierName}`);
    }

    const { score: ecoScore } = calculateProductEcoScore(item.sustainability);
    const imagePath = writeProductSvgFile(SVG_OUTPUT_DIR, {
      slug: item.slug,
      name: item.name,
      category: item.category,
      ecoScore,
    });

    const { supplierName: _ignored, ...rest } = item;
    const productDoc = await Product.findOneAndUpdate(
      { slug: item.slug },
      {
        $set: {
          ...rest,
          supplier: supplierId,
          image: imagePath,
          ecoScore,
          isActive: true,
        },
      },
      { upsert: true, new: true }
    );
    productBySlug.set(item.slug, productDoc._id);
  }
  console.log(`Seeded ${productBySlug.size} products with local SVGs.`);

  // 4. 5 System Templates (idempotent upsert by templateKey)
  for (const tpl of TEMPLATES_SEED) {
    const pkg = getPackagingOption(tpl.packagingId);
    const items = tpl.itemSlugs
      .map((entry) => {
        const prodId = productBySlug.get(entry.slug);
        return prodId ? { product: prodId, quantity: entry.quantity } : null;
      })
      .filter(Boolean);

    await Hamper.findOneAndUpdate(
      { templateKey: tpl.templateKey },
      {
        $set: {
          user: null,
          isTemplate: true,
          templateKey: tpl.templateKey,
          name: tpl.name,
          description: tpl.description,
          occasion: tpl.occasion,
          items,
          packaging: {
            optionId: pkg.id,
            name: pkg.name,
            pricePerHamper: pkg.pricePerHamper,
          },
          greetingCardMessage: tpl.greetingCardMessage,
          source: 'template',
        },
      },
      { upsert: true, new: true }
    );
  }
  console.log(`Seeded ${TEMPLATES_SEED.length} hamper templates.`);
}

seed()
  .then(async () => {
    await mongoose.disconnect();
    console.log('Seed completed cleanly.');
    process.exit(0);
  })
  .catch(async (err) => {
    console.error('Seed failed:', err);
    await mongoose.disconnect().catch(() => {});
    process.exit(1);
  });
