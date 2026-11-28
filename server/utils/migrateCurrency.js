/**
 * One-time migration: update all existing records from GBP → INR
 * Run: node server/utils/migrateCurrency.js
 */
require('dotenv').config();
const mongoose = require('mongoose');

const MONGO_URI =
  process.env.MONGODB_URI || 'mongodb://localhost:27017/expense-tracker';

async function migrate() {
  await mongoose.connect(MONGO_URI);
  console.log('Connected to MongoDB:', MONGO_URI);

  const db = mongoose.connection.db;

  const collections = [
    'users',
    'expenses',
    'groups',
    'settlements',
    'sharedexpenses',
  ];

  for (const col of collections) {
    const result = await db
      .collection(col)
      .updateMany({ currency: 'GBP' }, { $set: { currency: 'INR' } });
    console.log(
      `  ${col}: ${result.matchedCount} matched, ${result.modifiedCount} updated`
    );
  }

  // Also reset exchangeRate to 1 for expenses that were originally in INR
  // (optional — only needed if you want historical data cleaned up)
  const expResult = await db
    .collection('expenses')
    .updateMany(
      { originalCurrency: 'INR', exchangeRate: { $ne: 1 } },
      { $set: { exchangeRate: 1 } }
    );
  console.log(
    `  expenses (reset INR exchange rate): ${expResult.modifiedCount} updated`
  );

  console.log('\nMigration complete.');
  await mongoose.disconnect();
}

migrate().catch((err) => {
  console.error('Migration failed:', err);
  process.exit(1);
});
