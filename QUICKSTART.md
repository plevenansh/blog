# 🚀 Quick Start Guide

## Get Started in 3 Steps

### Step 1: Install & Configure
```bash
# Install dependencies
npm install

# Copy environment file
cp .env.example .env

# Edit .env (optional - works without Redis)
# Set AUTO_SCRAPE=true for live server
# Set AUTO_SCRAPE=false for serverless/manual mode
```

### Step 2: Run the Server
```bash
# Development mode (recommended for testing)
npm run dev

# Production mode
npm run build
npm start
```

### Step 3: Open the Dashboard
Open your browser to: **http://localhost:3000**

That's it! 🎉

---

## 🎮 Using the Dashboard

### Main Controls

1. **Fetch Live Scores Button** (🔄)
   - Click to manually fetch scores on-demand
   - Perfect for testing or serverless mode
   - Takes 2-5 seconds to complete

2. **Pause/Resume Auto-Refresh** (⏸️/▶️)
   - Pause: Stops WebSocket updates
   - Resume: Re-enables real-time updates

3. **Sport Filters**
   - All Sports - Show everything
   - Cricket - Cricket matches only
   - Football - Football matches only
   - Basketball - Basketball only
   - Tennis - Tennis only
   - Live Only - Show only live matches

### Dashboard Sections

**Statistics Cards:**
- Total Matches - All matches found
- Live Matches - Currently playing
- Last Updated - When data was last fetched
- Data Sources - Active scrapers

**Match Cards:**
- Sport badge (color-coded)
- Status (Live/Completed/Upcoming)
- League name
- Teams and scores
- Current time/status
- Data source

---

## 📋 Configuration

### Auto-Scrape Mode (Live Server)
```env
AUTO_SCRAPE=true
SCRAPE_INTERVAL_MINUTES=1
```

**Use when:**
- Running on VPS (DigitalOcean, AWS, etc.)
- Docker container
- Dedicated server
- Always-on hosting

**Behavior:**
- Scrapes automatically every minute
- Broadcasts updates via WebSocket
- Runs continuously

---

### Manual Mode (Serverless/Testing)
```env
AUTO_SCRAPE=false
```

**Use when:**
- Testing/development
- Serverless (Vercel, Netlify)
- Cost optimization
- On-demand only

**Behavior:**
- No automatic scraping
- Use "Fetch Live Scores" button
- Or call POST /api/scrape

---

## 🧪 Testing

### Test the Scraper
```bash
npm run scrape
```
This runs a standalone test showing all found matches.

### Test the API
```bash
# Get all scores
curl http://localhost:3000/api/scores

# Get cricket scores
curl http://localhost:3000/api/scores/cricket

# Get live matches
curl http://localhost:3000/api/scores/live/all

# Trigger manual scrape
curl -X POST http://localhost:3000/api/scrape
```

---

## 🌐 Deployment

### Option 1: Docker
```bash
docker-compose up -d
```

### Option 2: VPS (PM2)
```bash
npm install -g pm2
npm run build
pm2 start dist/index.js --name score-scraper
pm2 save
pm2 startup
```

### Option 3: Vercel/Netlify
Set `AUTO_SCRAPE=false` and deploy normally.
Use the manual fetch button in the UI.

---

## ❓ FAQ

**Q: Why Cheerio instead of BeautifulSoup?**
A: BeautifulSoup is Python-only. Cheerio is the Node.js/TypeScript equivalent with jQuery-like syntax.

**Q: How do I add more scrapers?**
A: Create a new file in `src/scrapers/`, extend `BaseScraper`, and add to orchestrator.

**Q: Can I use my own sports API?**
A: Yes! Add your API key to `.env` and create a custom scraper.

**Q: Why am I seeing 403 errors?**
A: Some APIs block requests in certain environments. This is normal - other scrapers will still work.

**Q: How do I get more matches?**
A: Add more scrapers, use official APIs with keys, or deploy to a VPS with better network access.

**Q: Does it work without Redis?**
A: Yes! Redis is optional. System works fine without it.

**Q: What's the difference between cron and setInterval?**
A: setInterval is more reliable for Node.js apps and works on all platforms. Cron depends on system configuration.

---

## 🎯 Next Steps

1. **Add your own scrapers** - See `src/scrapers/` for examples
2. **Get API keys** - TheSportsDB, SportsRadar, etc.
3. **Customize the UI** - Edit `public/index.html`
4. **Deploy to production** - Follow deployment guide
5. **Add authentication** - Protect your API
6. **Set up monitoring** - Track uptime and errors

---

## 📚 More Documentation

- **README.md** - Complete feature list and API docs
- **CHANGES.md** - Detailed v2.0 changes
- **DEPLOYMENT.md** - Production deployment guide

---

## 🆘 Getting Help

**Check logs:**
```bash
# Development
# Logs appear in console

# Production with PM2
pm2 logs score-scraper
```

**Common Issues:**
- No matches: Click "Fetch Live Scores"
- WebSocket error: Check if server is running
- 404 on UI: Make sure /public directory exists
- Scraper fails: Check network/API access

---

**Happy scraping! 🏆⚽🏀🎾**
