import express, { Request, Response } from 'express';
import cors from 'cors';
import { WebSocketServer, WebSocket } from 'ws';
import { createServer } from 'http';
import { ScraperOrchestrator } from './scrapers';
import { Logger } from './utils/logger';
import { Match } from './types/score';

export class ScoreServer {
  private app = express();
  private server = createServer(this.app);
  private wss = new WebSocketServer({ server: this.server });
  private orchestrator = new ScraperOrchestrator();
  private wsClients = new Set<WebSocket>();
  private port: number;

  constructor(port: number = 3000) {
    this.port = port;
    this.setupMiddleware();
    this.setupRoutes();
    this.setupWebSocket();
  }

  private setupMiddleware(): void {
    this.app.use(cors());
    this.app.use(express.json());

    // Serve static files from public directory
    this.app.use(express.static('public'));

    // Request logging
    this.app.use((req, res, next) => {
      Logger.info(`${req.method} ${req.path}`);
      next();
    });
  }

  private setupRoutes(): void {
    // Health check
    this.app.get('/health', (req: Request, res: Response) => {
      res.json({
        status: 'ok',
        uptime: process.uptime(),
        timestamp: Date.now(),
      });
    });

    // Get all scores
    this.app.get('/api/scores', (req: Request, res: Response) => {
      const matches = this.orchestrator.getAllMatches();
      res.json({
        success: true,
        count: matches.length,
        lastUpdated: this.orchestrator.getLastScrapeTime(),
        matches,
      });
    });

    // Get scores by sport
    this.app.get('/api/scores/:sport', (req: Request, res: Response) => {
      const { sport } = req.params;
      const matches = this.orchestrator.getMatchesBySport(sport);

      res.json({
        success: true,
        sport,
        count: matches.length,
        lastUpdated: this.orchestrator.getLastScrapeTime(),
        matches,
      });
    });

    // Get live matches only
    this.app.get('/api/scores/live/all', (req: Request, res: Response) => {
      const matches = this.orchestrator.getLiveMatches();

      res.json({
        success: true,
        count: matches.length,
        lastUpdated: this.orchestrator.getLastScrapeTime(),
        matches,
      });
    });

    // Get scraper status
    this.app.get('/api/status', (req: Request, res: Response) => {
      const status = this.orchestrator.getStatus();

      res.json({
        success: true,
        ...status,
        wsConnections: this.wsClients.size,
      });
    });

    // Trigger manual scrape (useful for testing)
    this.app.post('/api/scrape', async (req: Request, res: Response) => {
      try {
        // Run scrape in background
        this.orchestrator.scrapeAll().then(() => {
          this.broadcastToClients({
            type: 'update',
            matches: this.orchestrator.getAllMatches(),
            timestamp: Date.now(),
          });
        });

        res.json({
          success: true,
          message: 'Scrape initiated',
        });
      } catch (error) {
        res.status(500).json({
          success: false,
          error: error instanceof Error ? error.message : 'Unknown error',
        });
      }
    });

    // 404 handler
    this.app.use((req: Request, res: Response) => {
      res.status(404).json({
        success: false,
        error: 'Route not found',
      });
    });
  }

  private setupWebSocket(): void {
    this.wss.on('connection', (ws: WebSocket) => {
      Logger.info('WebSocket client connected');
      this.wsClients.add(ws);

      // Send current data immediately
      ws.send(JSON.stringify({
        type: 'initial',
        matches: this.orchestrator.getAllMatches(),
        timestamp: Date.now(),
      }));

      // Handle client messages
      ws.on('message', (message: string) => {
        try {
          const data = JSON.parse(message.toString());
          this.handleWSMessage(ws, data);
        } catch (error) {
          Logger.error('Failed to parse WS message', error);
        }
      });

      // Handle disconnect
      ws.on('close', () => {
        Logger.info('WebSocket client disconnected');
        this.wsClients.delete(ws);
      });

      ws.on('error', (error) => {
        Logger.error('WebSocket error', error);
        this.wsClients.delete(ws);
      });
    });
  }

  private handleWSMessage(ws: WebSocket, data: any): void {
    switch (data.type) {
      case 'subscribe':
        // Future: implement sport-specific subscriptions
        ws.send(JSON.stringify({
          type: 'subscribed',
          sport: data.sport,
        }));
        break;

      case 'ping':
        ws.send(JSON.stringify({ type: 'pong' }));
        break;

      default:
        Logger.warn('Unknown WS message type', data);
    }
  }

  /**
   * Broadcast updates to all connected WebSocket clients
   */
  private broadcastToClients(data: any): void {
    const message = JSON.stringify(data);
    let sent = 0;
    let failed = 0;

    this.wsClients.forEach(client => {
      if (client.readyState === WebSocket.OPEN) {
        try {
          client.send(message);
          sent++;
        } catch (error) {
          failed++;
          Logger.error('Failed to send to WS client', error);
        }
      }
    });

    if (sent > 0) {
      Logger.info(`Broadcasted to ${sent} clients (${failed} failed)`);
    }
  }

  /**
   * Start the server and initial scrape
   */
  async start(): Promise<void> {
    // Run initial scrape
    Logger.info('Running initial scrape...');
    await this.orchestrator.scrapeAll();

    // Start server
    this.server.listen(this.port, () => {
      Logger.success(`
╔═══════════════════════════════════════════════════════╗
║   Live Score Scraper Server                          ║
╠═══════════════════════════════════════════════════════╣
║   REST API:    http://localhost:${this.port}                ║
║   WebSocket:   ws://localhost:${this.port}                  ║
║                                                       ║
║   Endpoints:                                          ║
║   GET  /api/scores              - All scores         ║
║   GET  /api/scores/:sport       - Sport-specific     ║
║   GET  /api/scores/live/all     - Live matches       ║
║   GET  /api/status              - Scraper status     ║
║   POST /api/scrape              - Manual trigger     ║
╚═══════════════════════════════════════════════════════╝
      `);
    });
  }

  /**
   * Get orchestrator instance for cron job
   */
  getOrchestrator(): ScraperOrchestrator {
    return this.orchestrator;
  }

  /**
   * Broadcast method for external use (cron)
   */
  broadcast(data: any): void {
    this.broadcastToClients(data);
  }
}
