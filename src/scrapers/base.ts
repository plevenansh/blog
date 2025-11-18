import axios, { AxiosInstance } from 'axios';
import * as cheerio from 'cheerio';
import { Match, ScraperResult } from '../types/score';
import { Logger } from '../utils/logger';

export abstract class BaseScraper {
  protected client: AxiosInstance;
  public source: string;

  constructor(source: string) {
    this.source = source;
    this.client = axios.create({
      timeout: 10000,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.5',
      },
    });
  }

  protected async fetchPage(url: string): Promise<cheerio.CheerioAPI | null> {
    try {
      const response = await this.client.get(url);
      return cheerio.load(response.data);
    } catch (error) {
      Logger.error(`Failed to fetch ${url}`, error);
      return null;
    }
  }

  protected async fetchJSON<T = any>(url: string): Promise<T | null> {
    try {
      const response = await this.client.get(url);
      return response.data;
    } catch (error) {
      Logger.error(`Failed to fetch JSON from ${url}`, error);
      return null;
    }
  }

  protected generateMatchId(homeTeam: string, awayTeam: string, league: string): string {
    const normalized = `${league}-${homeTeam}-${awayTeam}`.toLowerCase().replace(/\s+/g, '-');
    return normalized;
  }

  abstract scrape(): Promise<ScraperResult>;
}
