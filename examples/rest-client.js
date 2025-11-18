#!/usr/bin/env node

/**
 * Example REST API client for Live Score Scraper
 * Usage: node examples/rest-client.js
 */

const BASE_URL = 'http://localhost:3000';

async function fetchJSON(url) {
  const response = await fetch(url);
  return response.json();
}

async function main() {
  console.log('🏆 Live Score Scraper - REST API Client\n');

  try {
    // 1. Check server health
    console.log('1. Checking server health...');
    const health = await fetchJSON(`${BASE_URL}/health`);
    console.log(`   Status: ${health.status}`);
    console.log(`   Uptime: ${Math.floor(health.uptime)} seconds\n`);

    // 2. Get server status
    console.log('2. Getting server status...');
    const status = await fetchJSON(`${BASE_URL}/api/status`);
    console.log(`   Total Matches: ${status.totalMatches}`);
    console.log(`   Live Matches: ${status.liveMatches}`);
    console.log(`   Active Scrapers: ${status.scrapers.join(', ')}`);
    console.log(`   WebSocket Connections: ${status.wsConnections}\n`);

    // 3. Get all scores
    console.log('3. Fetching all scores...');
    const allScores = await fetchJSON(`${BASE_URL}/api/scores`);
    console.log(`   Found ${allScores.count} matches\n`);

    // 4. Get cricket scores
    console.log('4. Fetching cricket scores...');
    const cricketScores = await fetchJSON(`${BASE_URL}/api/scores/cricket`);
    console.log(`   Found ${cricketScores.count} cricket matches`);

    if (cricketScores.matches.length > 0) {
      console.log('\n   Sample Cricket Match:');
      const match = cricketScores.matches[0];
      console.log(`   ${match.homeTeam} (${match.homeScore}) vs ${match.awayTeam} (${match.awayScore})`);
      console.log(`   Status: ${match.status} | League: ${match.league} | Source: ${match.source}\n`);
    }

    // 5. Get live matches
    console.log('5. Fetching live matches...');
    const liveScores = await fetchJSON(`${BASE_URL}/api/scores/live/all`);
    console.log(`   Found ${liveScores.count} live matches\n`);

    if (liveScores.matches.length > 0) {
      console.log('   Live Matches:');
      liveScores.matches.forEach(match => {
        console.log(`   • ${match.sport.toUpperCase()}: ${match.homeTeam} vs ${match.awayTeam}`);
        console.log(`     Score: ${match.homeScore} - ${match.awayScore} | ${match.currentTime || match.status}`);
      });
    }

    console.log('\n✅ All API calls completed successfully!');

  } catch (error) {
    console.error('❌ Error:', error.message);
    console.log('\nMake sure the server is running: npm run dev');
  }
}

main();
