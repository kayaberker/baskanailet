import 'dotenv/config';
import Fastify from 'fastify';
import reportsRoute from './routes/reports.js';
import supportsRoute from './routes/supports.js';
import moderationRoute from './routes/moderation.js';
import leaderboardRoute from './routes/leaderboard.js';
import profileRoute from './routes/profile.js';
import scorecardsRoute from './routes/scorecards.js';

const server = Fastify({ logger: true });

server.get('/health', async () => ({ status: 'ok' }));

server.register(reportsRoute, { prefix: '/reports' });
server.register(supportsRoute, { prefix: '/reports' });
server.register(moderationRoute, { prefix: '/moderation' });
server.register(leaderboardRoute, { prefix: '/leaderboard' });
server.register(profileRoute, { prefix: '/profile' });
server.register(scorecardsRoute, { prefix: '/scorecards' });

const start = async () => {
  try {
    await server.listen({ port: process.env.PORT || 3000, host: '0.0.0.0' });
  } catch (err) {
    server.log.error(err);
    process.exit(1);
  }
};

start();

export default server;
