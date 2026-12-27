const cron = require('node-cron');
const { runSynchronization } = require('../services/book-sync.service');

let scheduledTask = null;

/**
 * Starts the automatic 24-hour (configurable) background synchronization job.
 */
const startSyncScheduler = () => {
  if (process.env.BOOK_IMPORT_ENABLED === 'false') {
    console.log('[BookSyncScheduler] Automatic sync disabled via BOOK_IMPORT_ENABLED=false');
    return null;
  }

  const hours = Math.max(parseInt(process.env.BOOK_SYNC_INTERVAL_HOURS || '24', 10) || 24, 1);
  const cronExpr = hours >= 24 ? '0 2 * * *' : `0 */${hours} * * *`;

  if (scheduledTask) {
    scheduledTask.stop();
  }

  scheduledTask = cron.schedule(cronExpr, async () => {
    console.log('[BookSyncScheduler] Starting scheduled digital library sync...');
    try {
      const res = await runSynchronization({ initiatedByName: 'Auto Scheduler' });
      console.log('[BookSyncScheduler] Result:', JSON.stringify(res));
    } catch (err) {
      console.error('[BookSyncScheduler] Scheduled sync failed:', err.message);
    }
  });

  console.log(`[BookSyncScheduler] Scheduled synchronization active (${cronExpr}, every ~${hours}h).`);
  return scheduledTask;
};

const stopSyncScheduler = () => {
  if (scheduledTask) {
    scheduledTask.stop();
    scheduledTask = null;
  }
};

module.exports = {
  startSyncScheduler,
  stopSyncScheduler
};
