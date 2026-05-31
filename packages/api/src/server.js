import 'dotenv/config';
import Fastify from 'fastify';
import cors from '@fastify/cors';
import reportsRoute from './routes/reports.js';
import supportsRoute from './routes/supports.js';
import moderationRoute from './routes/moderation.js';
import leaderboardRoute from './routes/leaderboard.js';
import profileRoute from './routes/profile.js';
import scorecardsRoute from './routes/scorecards.js';
import shareRoute from './routes/share.js';
import adminModerationRoute from './routes/admin/moderation.js';
import adminStatsRoute from './routes/admin/stats.js';
import adminUsersRoute from './routes/admin/users.js';
import adminFilterLogsRoute from './routes/admin/filterLogs.js';
import adminCitiesRoute from './routes/admin/cities.js';
import authRoute from './routes/auth.js';
import citiesRoute from './routes/cities.js';
import statsRoute from './routes/stats.js';

const server = Fastify({ logger: true });

server.register(cors, {
  origin: process.env.CORS_ORIGIN ?? '*',
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS']
});

server.get('/health', async () => ({ status: 'ok' }));

server.register(reportsRoute, { prefix: '/reports' });
server.register(supportsRoute, { prefix: '/reports' });
server.register(moderationRoute, { prefix: '/moderation' });
server.register(leaderboardRoute, { prefix: '/leaderboard' });
server.register(profileRoute, { prefix: '/profile' });
server.register(scorecardsRoute, { prefix: '/scorecards' });
server.register(shareRoute);
server.register(adminModerationRoute, { prefix: '/admin/moderation' });
server.register(adminStatsRoute, { prefix: '/admin/stats' });
server.register(adminUsersRoute, { prefix: '/admin/users' });
server.register(adminFilterLogsRoute, { prefix: '/admin/filter-logs' });
server.register(adminCitiesRoute, { prefix: '/admin/cities' });
server.register(authRoute);
server.register(citiesRoute, { prefix: '/cities' });
server.register(statsRoute, { prefix: '/stats' });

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
