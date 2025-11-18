#!/usr/bin/env node
/**
 * Standalone scraper script for testing
 * Usage: npm run scrape
 */
import dotenv from 'dotenv';
import { ScraperOrchestrator } from './scrapers';
import { Logger } from './utils/logger';

dotenv.config();

async function main() {
  Logger.info('Running standalone scraper...');

  const orchestrator = new ScraperOrchestrator();

  try {
    await orchestrator.scrapeAll();

    const matches = orchestrator.getAllMatches();
    const liveMatches = orchestrator.getLiveMatches();

    Logger.success(`
╔═══════════════════════════════════════╗
║   Scraping Complete                   ║
╠═══════════════════════════════════════╣
║   Total Matches: ${String(matches.length).padEnd(17)} ║
║   Live Matches:  ${String(liveMatches.length).padEnd(17)} ║
╚═══════════════════════════════════════╝
    `);

    console.log('\nLive Matches:');
    liveMatches.forEach(match => {
      console.log(`  ${match.sport.toUpperCase()}: ${match.homeTeam} vs ${match.awayTeam}`);
      console.log(`    Score: ${match.homeScore} - ${match.awayScore}`);
      console.log(`    Status: ${match.currentTime || match.status}`);
      console.log(`    Source: ${match.source}\n`);
    });

  } catch (error) {
    Logger.error('Scraper failed', error);
    process.exit(1);
  }
}

main();
