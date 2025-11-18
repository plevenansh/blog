# Deployment Guide

## Quick Start

```bash
# Install dependencies
npm install

# Create .env file
cp .env.example .env

# Edit .env with your configuration
# (Redis is optional but recommended)

# Run in development
npm run dev

# Build for production
npm run build
npm start
```

## Environment Variables

Required:
```env
PORT=3000
NODE_ENV=production
SCRAPE_INTERVAL_MINUTES=1
```

Optional (for caching):
```env
UPSTASH_REDIS_REST_URL=your_redis_url
UPSTASH_REDIS_REST_TOKEN=your_redis_token
```

## Important Notes

### API Access

Some sports data APIs (like ESPN) may have:
- Rate limiting
- Geographic restrictions
- IP-based blocking
- User-agent requirements

**Solutions:**
1. **Use a proxy service** (Bright Data, Oxylabs, ScraperAPI)
2. **Deploy to a VPS** with proper IP reputation
3. **Add rotating user agents** in the BaseScraper
4. **Implement API keys** where available
5. **Consider using official APIs** (paid but reliable)

### Adding Scrapers with Better Access

Create scrapers for APIs with better access:

```typescript
// src/scrapers/newsource.ts
export class YourAPISource extends BaseScraper {
  private apiKey = process.env.YOUR_API_KEY;

  async scrape(): Promise<ScraperResult> {
    const matches: Match[] = [];

    // Use official API with authentication
    const data = await this.fetchJSON(
      `https://api.example.com/scores?key=${this.apiKey}`
    );

    // Parse and return
    return {
      matches: data.map(this.parseMatch),
      scrapedAt: Date.now(),
      source: this.source,
      success: true,
    };
  }
}
```

### Recommended Free/Paid APIs

1. **TheSportsDB** - Free for testing
2. **API-Football** - Comprehensive coverage
3. **SportRadar** - Professional grade
4. **RapidAPI Sports** - Multiple sports
5. **Cricbuzz API** (unofficial) - Cricket scores

## Deployment Platforms

### Vercel
```bash
vercel deploy
```

### Railway
```bash
railway up
```

### Docker
```bash
docker build -t score-scraper .
docker run -p 3000:3000 --env-file .env score-scraper
```

### VPS (DigitalOcean, AWS, etc.)
```bash
# SSH into your server
git clone your-repo
cd your-repo
npm install
npm run build

# Use PM2 for process management
npm install -g pm2
pm2 start dist/index.js --name score-scraper
pm2 save
pm2 startup
```

## Monitoring

Monitor your server:
```bash
# Check status
curl http://localhost:3000/api/status

# View logs (if using PM2)
pm2 logs score-scraper

# Monitor resources
pm2 monit
```

## Scaling

### Horizontal Scaling
- Deploy multiple instances
- Use Redis for shared cache
- Load balancer for distribution

### Vertical Scaling
- Increase scrape interval
- Add more scrapers
- Optimize selectors

## Troubleshooting

### 403 Forbidden Errors
- Add delay between requests
- Use proxy services
- Rotate user agents
- Check IP reputation

### Memory Leaks
- Monitor with `pm2 monit`
- Restart periodically: `pm2 restart score-scraper --cron "0 3 * * *"`

### Slow Scraping
- Reduce timeout values
- Implement concurrent scraping
- Use faster APIs

## Security

- Never commit `.env` file
- Use environment variables
- Implement rate limiting
- Add authentication for sensitive endpoints
- Use HTTPS in production

## Support

For issues, check:
1. Logs: `pm2 logs` or console output
2. Status endpoint: `/api/status`
3. Health check: `/health`
