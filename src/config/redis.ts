import { Redis } from '@upstash/redis';
import dotenv from 'dotenv';

dotenv.config();

if (!process.env.UPSTASH_REDIS_REST_URL || !process.env.UPSTASH_REDIS_REST_TOKEN) {
  console.warn('Redis credentials not found. Running without cache.');
}

export const redis = process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN
  ? new Redis({
      url: process.env.UPSTASH_REDIS_REST_URL,
      token: process.env.UPSTASH_REDIS_REST_TOKEN,
    })
  : null;

export const CACHE_KEYS = {
  ALL_SCORES: 'scores:all',
  SPORT_SCORES: (sport: string) => `scores:${sport}`,
  SCRAPER_STATUS: 'scraper:status',
  LAST_SCRAPE: 'scraper:last',
};

export const CACHE_TTL = 120; // 2 minutes TTL for scores
