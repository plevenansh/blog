import { BaseScraper } from './base';
import { Match, ScraperResult } from '../types/score';
import { Logger } from '../utils/logger';

/**
 * Cricbuzz Scraper - Fast cricket score updates
 * Note: This is a demonstration scraper. For production use, consider using official APIs.
 */
export class CricbuzzScraper extends BaseScraper {
  private readonly BASE_URL = 'https://www.cricbuzz.com';

  constructor() {
    super('Cricbuzz');
  }

  async scrape(): Promise<ScraperResult> {
    const matches: Match[] = [];
    const now = Date.now();

    try {
      const $ = await this.fetchPage(`${this.BASE_URL}/cricket-match/live-scores`);

      if (!$) {
        throw new Error('Failed to fetch Cricbuzz page');
      }

      // Parse live matches
      $('.cb-mtch-lst').each((_, element) => {
        try {
          const match = this.parseMatch($, element);
          if (match) matches.push(match);
        } catch (error) {
          Logger.debug('Failed to parse Cricbuzz match', error);
        }
      });

      Logger.success(`Cricbuzz: Scraped ${matches.length} matches`);

      return {
        matches,
        scrapedAt: now,
        source: this.source,
        success: true,
      };
    } catch (error) {
      Logger.error('Cricbuzz scraper failed', error);
      return {
        matches: [],
        scrapedAt: now,
        source: this.source,
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  private parseMatch($: any, element: any): Match | null {
    try {
      const teams = $(element).find('.cb-ovr-flo').text().trim();
      const score = $(element).find('.cb-scr-wll-chvrn').text().trim();
      const status = $(element).find('.cb-text-live, .cb-text-complete').text().trim();
      const league = $(element).find('.cb-lv-grn-strip').text().trim() || 'Cricket';

      // Simple parsing - this would need to be more robust in production
      const teamsArray = teams.split(' vs ');
      if (teamsArray.length !== 2) return null;

      const [homeTeam, awayTeam] = teamsArray;
      const scoreMatch = score.match(/(\d+)\/(\d+)|(\d+)/g) || [];

      return {
        id: this.generateMatchId(homeTeam, awayTeam, league),
        sport: 'cricket',
        league,
        homeTeam,
        awayTeam,
        homeScore: scoreMatch[0] || '0',
        awayScore: scoreMatch[1] || '0',
        status: status.toLowerCase().includes('live') ? 'live' :
                status.toLowerCase().includes('complete') ? 'completed' : 'upcoming',
        startTime: new Date().toISOString(),
        currentTime: status,
        lastUpdated: Date.now(),
        source: this.source,
      };
    } catch (error) {
      return null;
    }
  }
}
