export interface Match {
  id: string;
  sport: 'cricket' | 'football' | 'basketball' | 'tennis';
  league: string;
  homeTeam: string;
  awayTeam: string;
  homeScore: string;
  awayScore: string;
  status: 'live' | 'completed' | 'upcoming' | 'delayed';
  startTime: string;
  currentTime?: string; // e.g., "45:00", "2nd Quarter", "3rd Set"
  lastUpdated: number; // timestamp
  source: string;
}

export interface ScraperResult {
  matches: Match[];
  scrapedAt: number;
  source: string;
  success: boolean;
  error?: string;
}

export interface CachedScores {
  matches: Match[];
  lastUpdated: number;
}
