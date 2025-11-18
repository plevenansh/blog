import { BaseScraper } from './base';
import { Match, ScraperResult } from '../types/score';
import { Logger } from '../utils/logger';

/**
 * TheSportsDB Scraper - Free sports data API
 * API: https://www.thesportsdb.com/api.php
 * Note: Free tier has limitations
 */
export class TheSportsDBScraper extends BaseScraper {
  private readonly API_BASE = 'https://www.thesportsdb.com/api/v1/json';
  private readonly API_KEY = process.env.SPORTSDB_API_KEY || '3'; // Free test key

  constructor() {
    super('TheSportsDB');
  }

  async scrape(): Promise<ScraperResult> {
    const matches: Match[] = [];
    const now = Date.now();

    try {
      // Get events for today across multiple leagues
      const today = new Date().toISOString().split('T')[0];

      // Try to fetch from multiple popular leagues
      const leagueIds = [
        '4328', // English Premier League
        '4424', // Indian Premier League (Cricket)
        '4387', // NBA
        '4334', // UEFA Champions League
      ];

      const results = await Promise.allSettled(
        leagueIds.map(id => this.fetchLeagueEvents(id, today))
      );

      results.forEach((result) => {
        if (result.status === 'fulfilled' && result.value) {
          matches.push(...result.value);
        }
      });

      Logger.success(`TheSportsDB: Scraped ${matches.length} matches`);

      return {
        matches,
        scrapedAt: now,
        source: this.source,
        success: true,
      };
    } catch (error) {
      Logger.error('TheSportsDB scraper failed', error);
      return {
        matches: [],
        scrapedAt: now,
        source: this.source,
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  private async fetchLeagueEvents(leagueId: string, date: string): Promise<Match[]> {
    const url = `${this.API_BASE}/${this.API_KEY}/eventsday.php?d=${date}&l=${leagueId}`;
    const data = await this.fetchJSON<any>(url);

    if (!data?.events) return [];

    return data.events.map((event: any) => this.parseEvent(event)).filter(Boolean);
  }

  private parseEvent(event: any): Match | null {
    try {
      const sport = this.mapSportType(event.strSport);
      if (!sport) return null;

      const homeTeam = event.strHomeTeam || 'Unknown';
      const awayTeam = event.strAwayTeam || 'Unknown';
      const league = event.strLeague || 'Unknown';

      // Parse status
      let status: Match['status'] = 'upcoming';
      if (event.strStatus?.includes('Match Finished')) {
        status = 'completed';
      } else if (event.strStatus?.includes('In Progress') || event.strStatus?.includes('Live')) {
        status = 'live';
      } else if (event.strStatus?.includes('Postponed')) {
        status = 'delayed';
      }

      return {
        id: this.generateMatchId(homeTeam, awayTeam, league),
        sport,
        league,
        homeTeam,
        awayTeam,
        homeScore: event.intHomeScore?.toString() || '0',
        awayScore: event.intAwayScore?.toString() || '0',
        status,
        startTime: event.dateEvent || new Date().toISOString(),
        currentTime: event.strProgress || event.strStatus,
        lastUpdated: Date.now(),
        source: this.source,
      };
    } catch (error) {
      Logger.debug('Failed to parse TheSportsDB event', error);
      return null;
    }
  }

  private mapSportType(sportName: string): Match['sport'] | null {
    const normalized = sportName?.toLowerCase() || '';

    if (normalized.includes('cricket')) return 'cricket';
    if (normalized.includes('soccer') || normalized.includes('football')) return 'football';
    if (normalized.includes('basketball')) return 'basketball';
    if (normalized.includes('tennis')) return 'tennis';

    return null;
  }
}
