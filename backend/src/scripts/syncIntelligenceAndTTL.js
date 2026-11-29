const mongoose = require('mongoose');
require('dotenv').config({ path: require('path').resolve(__dirname, '../../.env') });

const Stock = require('../models/Stock');
const CorporateEvent = require('../models/CorporateEvent');
const Announcement = require('../models/Announcement');
const News = require('../models/News');
const FOContract = require('../models/FOContract');
const expiryService = require('../services/expiryService');
const {
  CORPORATE_EVENTS_DATA,
  ANNOUNCEMENTS_DATA,
  NEWS_DATA,
} = require('../utils/verifiedCorporateData');
const { generateOptionContractsForStock } = require('../utils/authenticSeedData');

async function syncAll() {
  console.log('--- Connecting to MongoDB Atlas ---');
  await mongoose.connect(process.env.MONGODB_URI);
  console.log('✓ Connected to Atlas');

  // 1. Sync Corporate Events
  console.log('\n--- Syncing Verified Corporate Events (56+ Items) ---');
  await CorporateEvent.deleteMany({});
  const insertedEvents = await CorporateEvent.insertMany(CORPORATE_EVENTS_DATA);
  console.log(`✓ Inserted ${insertedEvents.length} verified Corporate Events`);

  // 2. Sync Official Corporate Announcements
  console.log('\n--- Syncing Official Announcements (Regulation 30) ---');
  await Announcement.deleteMany({});
  const insertedAnn = await Announcement.insertMany(ANNOUNCEMENTS_DATA);
  console.log(`✓ Inserted ${insertedAnn.length} official Announcements`);

  // 3. Sync Financial News
  console.log('\n--- Syncing Financial News ---');
  await News.deleteMany({});
  const insertedNews = await News.insertMany(NEWS_DATA);
  console.log(`✓ Inserted ${insertedNews.length} verified News items`);

  // 4. Expiry Rotation & MongoDB TTL Index Setup
  console.log('\n--- Running Expiry Auto-Rotation & MongoDB TTL Setup ---');
  const expiryResult = await expiryService.checkAndRotateExpiries(true);
  console.log('Expiry Rotation Result:', expiryResult);

  // 5. Verify TTL Index on focontracts
  const contractCollection = mongoose.connection.collection('focontracts');
  const indexes = await contractCollection.indexes();
  console.log('\n--- focontracts Indexes ---');
  indexes.forEach(idx => console.log(`Index: ${idx.name}`, idx.key, idx.expireAfterSeconds !== undefined ? `(TTL: ${idx.expireAfterSeconds}s)` : ''));

  // 6. Fast batch seed Near-Month Contracts with expiresAt into FOContract
  console.log('\n--- Seeding Near-Month Contracts with expiresAt into FOContract ---');
  await FOContract.deleteMany({});
  const allStocks = await Stock.find({});
  console.log(`Total F&O Stocks in DB: ${allStocks.length}`);

  const nearExpiry = expiryResult.activeExpiries[0]; // '2026-12-31'
  const sampleStocks = allStocks.slice(0, 40); // Top 40 high liquidity stocks
  const allContracts = [];

  for (const stock of sampleStocks) {
    const contracts = generateOptionContractsForStock(stock, nearExpiry);
    allContracts.push(...contracts);
  }

  if (allContracts.length > 0) {
    await FOContract.insertMany(allContracts, { ordered: false });
  }
  console.log(`✓ Batch-inserted ${allContracts.length} option contracts with expiresAt: ${nearExpiry} into MongoDB`);

  // 7. Synchronize Stock Catalyst Flags in Fast Bulk Operation
  console.log('\n--- Synchronizing Stock Catalyst Flags (Results / Dividend / Board Meeting) ---');
  const now = new Date();
  const futureEvents = await CorporateEvent.find({ eventDate: { $gte: now } });
  console.log(`Found ${futureEvents.length} future corporate events from ${now.toISOString()}`);

  const resultsSymbols = new Set(futureEvents.filter(e => e.eventCategory.includes('Results')).map(e => e.symbol));
  const dividendSymbols = new Set(futureEvents.filter(e => e.eventCategory.includes('Dividend')).map(e => e.symbol));
  const boardMeetingSymbols = new Set(futureEvents.filter(e => e.eventCategory.includes('Board Meeting') || e.eventCategory.includes('Bonus') || e.eventCategory.includes('Split') || e.eventCategory.includes('Material Action')).map(e => e.symbol));

  console.log(`Stocks with upcoming results (${resultsSymbols.size}):`, Array.from(resultsSymbols).join(', '));
  console.log(`Stocks with upcoming dividends (${dividendSymbols.size}):`, Array.from(dividendSymbols).join(', '));
  console.log(`Stocks with upcoming board meetings (${boardMeetingSymbols.size}):`, Array.from(boardMeetingSymbols).join(', '));

  const bulkOps = allStocks.map(stock => ({
    updateOne: {
      filter: { _id: stock._id },
      update: {
        $set: {
          hasUpcomingResults: resultsSymbols.has(stock.symbol),
          hasUpcomingDividend: dividendSymbols.has(stock.symbol),
          hasUpcomingBoardMeeting: boardMeetingSymbols.has(stock.symbol),
          availableExpiries: expiryResult.activeExpiries,
          lastUpdated: new Date(),
        },
      },
    },
  }));

  const bulkRes = await Stock.bulkWrite(bulkOps);
  console.log(`✓ Bulk updated ${bulkRes.modifiedCount || allStocks.length} stocks in Atlas`);

  // 8. Final Status Snapshot
  const finalStatus = await expiryService.getExpiryStatus();
  console.log('\n=========================================');
  console.log('FINAL EXPIRY & CORPORATE INTELLIGENCE STATUS:');
  console.log(JSON.stringify(finalStatus, null, 2));
  console.log('=========================================');

  await mongoose.disconnect();
  console.log('✓ Disconnected cleanly from MongoDB Atlas');
}

syncAll().catch(err => {
  console.error('Sync failed:', err);
  process.exit(1);
});
