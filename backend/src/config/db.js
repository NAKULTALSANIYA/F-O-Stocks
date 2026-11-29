const mongoose = require('mongoose');

let isConnected = false;
let dbMode = 'DISCONNECTED'; // 'MONGODB' or 'IN_MEMORY_FALLBACK'

const connectDB = async () => {
  const uri = process.env.MONGODB_URI || 'mongodb+srv://nakultalsaniya6992_db_user:l5iOCBUe1xbSx7DE@fo.mwlffri.mongodb.net/nse_fno_intelligence?retryWrites=true&w=majority';
  try {
    const conn = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 8000,
    });
    isConnected = true;
    dbMode = 'MONGODB';
    console.log(`[Database] MongoDB Connected: ${conn.connection.host}`);
    return { isConnected: true, mode: dbMode, host: conn.connection.host };
  } catch (err) {
    isConnected = false;
    dbMode = 'IN_MEMORY_FALLBACK';
    console.warn(`[Database] MongoDB connection unavailable (${err.message}). Activating High-Fidelity In-Memory Data Store fallback.`);
    return { isConnected: false, mode: dbMode, error: err.message };
  }
};

const getDbStatus = () => ({
  isConnected,
  dbMode,
  databaseName: isConnected ? mongoose.connection.name : 'in_memory_nse_fno',
  status: dbMode === 'MONGODB' ? 'CONNECTED' : 'STANDALONE_FALLBACK',
});

module.exports = { connectDB, getDbStatus };
