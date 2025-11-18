import { ESPNScraper } from './espn';
import { CricbuzzScraper } from './cricbuzz';
import { TheSportsDBScraper } from './thesportsdb';
import { FlashScoreScraper } from './flashscore';
import { Match, ScraperResult } from '../types/score';
import { Logger } from '../utils/logger';
import { redis, CACHE_KEYS, CACHE_TTL } from '../config/redis';

export class ScraperOrchestrator {
  private scrapers = [
    new ESPNScraper(),
    new CricbuzzScraper(),
    new TheSportsDBScraper(),
    new FlashScoreScraper(),
  ];

  private allMatches: Match[] = [];
  private lastScrapeTime: number = 0;
  private isScrapingInProgress: boolean = false;

  /**
   * Run all scrapers and aggregate results
   */
  async scrapeAll(): Promise<void> {
    if (this.isScrapingInProgress) {
      Logger.warn('Scraping already in progress, skipping...');
      return;
    }

    this.isScrapingInProgress = true;
    Logger.info('Starting scrape cycle...');

    try {
      const results = await Promise.allSettled(
        this.scrapers.map(scraper => scraper.scrape())
      );

      const matches: Match[] = [];
      let successCount = 0;
      let failureCount = 0;

      results.forEach((result, index) => {
        if (result.status === 'fulfilled') {
          const scraperResult = result.value;
          if (scraperResult.success) {
            matches.push(...scraperResult.matches);
            successCount++;
          } else {
            failureCount++;
            Logger.error(`Scraper ${scraperResult.source} failed: ${scraperResult.error}`);
          }
        } else {
          failureCount++;
          Logger.error(`Scraper ${this.scrapers[index]?.source || index} rejected:`, result.reason);
        }
      });

      // Remove duplicates based on match ID
      this.allMatches = this.deduplicateMatches(matches);
      this.lastScrapeTime = Date.now();

      Logger.success(
        `Scrape complete: ${this.allMatches.length} matches (${successCount} scrapers succeeded, ${failureCount} failed)`
      );

      // Cache the results
      await this.cacheResults();

    } catch (error) {
      Logger.error('Scraping orchestration failed', error);
    } finally {
      this.isScrapingInProgress = false;
    }
  }

  /**
   * Remove duplicate matches, preferring the most recently updated ones
   */
  private deduplicateMatches(matches: Match[]): Match[] {
    const matchMap = new Map<string, Match>();

    matches.forEach(match => {
      const existing = matchMap.get(match.id);
      if (!existing || match.lastUpdated > existing.lastUpdated) {
        matchMap.set(match.id, match);
      }
    });

    return Array.from(matchMap.values());
  }

  /**
   * Cache results in Redis
   */
  private async cacheResults(): Promise<void> {
    if (!redis) {
      Logger.warn('Redis not configured, skipping cache');
      return;
    }

    try {
      // Cache all scores
      await redis.setex(
        CACHE_KEYS.ALL_SCORES,
        CACHE_TTL,
        JSON.stringify({
          matches: this.allMatches,
          lastUpdated: this.lastScrapeTime,
        })
      );

      // Cache by sport
      const sportGroups = this.groupBySport(this.allMatches);
      await Promise.all(
        Object.entries(sportGroups).map(([sport, matches]) =>
          redis!.setex(
            CACHE_KEYS.SPORT_SCORES(sport),
            CACHE_TTL,
            JSON.stringify({
              matches,
              lastUpdated: this.lastScrapeTime,
            })
          )
        )
      );

      // Update last scrape timestamp
      await redis.set(CACHE_KEYS.LAST_SCRAPE, this.lastScrapeTime.toString());

      Logger.info('Results cached successfully');
    } catch (error) {
      Logger.error('Failed to cache results', error);
    }
  }

  /**
   * Group matches by sport
   */
  private groupBySport(matches: Match[]): Record<string, Match[]> {
    return matches.reduce((acc, match) => {
      if (!acc[match.sport]) {
        acc[match.sport] = [];
      }
      acc[match.sport].push(match);
      return acc;
    }, {} as Record<string, Match[]>);
  }

  /**
   * Get all cached matches
   */
  getAllMatches(): Match[] {
    return this.allMatches;
  }

  /**
   * Get matches by sport
   */
  getMatchesBySport(sport: string): Match[] {
    return this.allMatches.filter(m => m.sport === sport);
  }

  /**
   * Get live matches only
   */
  getLiveMatches(): Match[] {
    return this.allMatches.filter(m => m.status === 'live');
  }

  /**
   * Get last scrape time
   */
  getLastScrapeTime(): number {
    return this.lastScrapeTime;
  }

  /**
   * Get scraper status
   */
  getStatus() {
    return {
      isScrapingInProgress: this.isScrapingInProgress,
      lastScrapeTime: this.lastScrapeTime,
      totalMatches: this.allMatches.length,
      liveMatches: this.getLiveMatches().length,
      scrapers: this.scrapers.map(s => s['source']),
    };
  }
}
