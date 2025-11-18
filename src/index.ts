import dotenv from 'dotenv';
import cron from 'node-cron';
import { ScoreServer } from './server';
import { Logger } from './utils/logger';

// Load environment variables
dotenv.config();

const PORT = parseInt(process.env.PORT || '3000', 10);
const SCRAPE_INTERVAL = parseInt(process.env.SCRAPE_INTERVAL_MINUTES || '1', 10);

async function main() {
  try {
    Logger.info('Starting Live Score Scraper Server...');

    // Create and start server
    const server = new ScoreServer(PORT);
    await server.start();

    // Setup cron job for periodic scraping
    const cronExpression = `*/${SCRAPE_INTERVAL} * * * *`; // Every N minutes
    Logger.info(`Setting up cron job: ${cronExpression}`);

    cron.schedule(cronExpression, async () => {
      Logger.info('Cron triggered: Starting scheduled scrape...');

      try {
        const orchestrator = server.getOrchestrator();
        await orchestrator.scrapeAll();

        // Broadcast updates to WebSocket clients
        server.broadcast({
          type: 'update',
          matches: orchestrator.getAllMatches(),
          timestamp: Date.now(),
        });

        Logger.success('Scheduled scrape completed');
      } catch (error) {
        Logger.error('Scheduled scrape failed', error);
      }
    });

    Logger.success(`Cron job scheduled: Every ${SCRAPE_INTERVAL} minute(s)`);

    // Graceful shutdown
    process.on('SIGINT', () => {
      Logger.info('Shutting down gracefully...');
      process.exit(0);
    });

    process.on('SIGTERM', () => {
      Logger.info('Shutting down gracefully...');
      process.exit(0);
    });

  } catch (error) {
    Logger.error('Failed to start server', error);
    process.exit(1);
  }
}

// Start the application
main();
