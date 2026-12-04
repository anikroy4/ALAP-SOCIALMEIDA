import 'dotenv/config';
import { connectDB, disconnectDB } from '../config/db.js';
import { seedDatabaseIfEmpty } from '../utils/seedData.js';

async function run() {
  await connectDB();
  const seeded = await seedDatabaseIfEmpty();
  if (!seeded) {
    console.log('[Seed] Database already contains users; skipping.');
  }
  await disconnectDB();
}

run().catch((err) => {
  console.error('[Seed] Failed:', err);
  process.exit(1);
});
