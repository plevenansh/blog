import dotenv from 'dotenv';
import { ScoreServer } from './server';
import { Logger } from './utils/logger';

// Load environment variables
dotenv.config();

const PORT = parseInt(process.env.PORT || '3000', 10);
const SCRAPE_INTERVAL = parseInt(process.env.SCRAPE_INTERVAL_MINUTES || '1', 10);
const AUTO_SCRAPE = process.env.AUTO_SCRAPE !== 'false'; // Enable by default

let scrapeTimer: NodeJS.Timeout | null = null;

async function runScrapeLoop(server: ScoreServer) {
  Logger.info('Starting scheduled scrape...');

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
}

async function main() {
  try {
    Logger.info('Starting Live Score Scraper Server...');

    // Create and start server
    const server = new ScoreServer(PORT);
    await server.start();

    if (AUTO_SCRAPE) {
      // Use setInterval for continuous scraping (better for live servers)
      const intervalMs = SCRAPE_INTERVAL * 60 * 1000;
      Logger.info(`Auto-scrape enabled: Every ${SCRAPE_INTERVAL} minute(s)`);

      // Run immediately on start
      await runScrapeLoop(server);

      // Then run at intervals
      scrapeTimer = setInterval(async () => {
        await runScrapeLoop(server);
      }, intervalMs);

      Logger.success(`Auto-scrape running: Every ${SCRAPE_INTERVAL} minute(s)`);
    } else {
      Logger.info('Auto-scrape disabled. Use the UI or POST /api/scrape to fetch scores manually.');
    }

    // Graceful shutdown
    const shutdown = () => {
      Logger.info('Shutting down gracefully...');
      if (scrapeTimer) {
        clearInterval(scrapeTimer);
      }
      process.exit(0);
    };

    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);

  } catch (error) {
    Logger.error('Failed to start server', error);
    process.exit(1);
  }
}

// Start the application
main();
