import { BaseScraper } from './base';
import { Match, ScraperResult } from '../types/score';
import { Logger } from '../utils/logger';

/**
 * ESPN Scraper - Uses ESPN's public API endpoints
 * Supports multiple sports: cricket, football, basketball
 */
export class ESPNScraper extends BaseScraper {
  private readonly API_BASE = 'https://site.api.espn.com/apis/site/v2/sports';

  constructor() {
    super('ESPN');
  }

  async scrape(): Promise<ScraperResult> {
    const matches: Match[] = [];
    const now = Date.now();

    try {
      // Scrape multiple sports in parallel
      const [cricketMatches, footballMatches, basketballMatches] = await Promise.all([
        this.scrapeCricket(),
        this.scrapeFootball(),
        this.scrapeBasketball(),
      ]);

      matches.push(...cricketMatches, ...footballMatches, ...basketballMatches);

      Logger.success(`ESPN: Scraped ${matches.length} matches`);

      return {
        matches,
        scrapedAt: now,
        source: this.source,
        success: true,
      };
    } catch (error) {
      Logger.error('ESPN scraper failed', error);
      return {
        matches: [],
        scrapedAt: now,
        source: this.source,
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  private async scrapeCricket(): Promise<Match[]> {
    const url = `${this.API_BASE}/cricket/scoreboard`;
    const data = await this.fetchJSON<any>(url);

    if (!data?.events) return [];

    return data.events.map((event: any) => this.parseESPNEvent(event, 'cricket')).filter(Boolean);
  }

  private async scrapeFootball(): Promise<Match[]> {
    // Using soccer (football) endpoint
    const url = `${this.API_BASE}/soccer/scoreboard`;
    const data = await this.fetchJSON<any>(url);

    if (!data?.events) return [];

    return data.events.map((event: any) => this.parseESPNEvent(event, 'football')).filter(Boolean);
  }

  private async scrapeBasketball(): Promise<Match[]> {
    const url = `${this.API_BASE}/basketball/nba/scoreboard`;
    const data = await this.fetchJSON<any>(url);

    if (!data?.events) return [];

    return data.events.map((event: any) => this.parseESPNEvent(event, 'basketball')).filter(Boolean);
  }

  private parseESPNEvent(event: any, sport: 'cricket' | 'football' | 'basketball'): Match | null {
    try {
      const competitors = event.competitions?.[0]?.competitors || [];
      if (competitors.length < 2) return null;

      const homeTeam = competitors.find((c: any) => c.homeAway === 'home');
      const awayTeam = competitors.find((c: any) => c.homeAway === 'away');

      if (!homeTeam || !awayTeam) return null;

      const status = this.parseStatus(event.status?.type?.state);
      const league = event.league?.name || event.season?.type || 'Unknown';

      return {
        id: this.generateMatchId(
          homeTeam.team?.displayName || 'Unknown',
          awayTeam.team?.displayName || 'Unknown',
          league
        ),
        sport,
        league,
        homeTeam: homeTeam.team?.displayName || 'Unknown',
        awayTeam: awayTeam.team?.displayName || 'Unknown',
        homeScore: homeTeam.score || '0',
        awayScore: awayTeam.score || '0',
        status,
        startTime: event.date || new Date().toISOString(),
        currentTime: event.status?.displayClock || event.status?.period?.toString(),
        lastUpdated: Date.now(),
        source: this.source,
      };
    } catch (error) {
      Logger.error('Failed to parse ESPN event', error);
      return null;
    }
  }

  private parseStatus(state: string): Match['status'] {
    const normalizedState = state?.toLowerCase() || '';

    if (normalizedState.includes('in') || normalizedState.includes('live')) return 'live';
    if (normalizedState.includes('final') || normalizedState.includes('complete')) return 'completed';
    if (normalizedState.includes('pre') || normalizedState.includes('scheduled')) return 'upcoming';
    if (normalizedState.includes('delay') || normalizedState.includes('postponed')) return 'delayed';

    return 'upcoming';
  }
}
