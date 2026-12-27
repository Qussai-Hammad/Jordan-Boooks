const mongoose = require('mongoose');
const config = require('./config');
const createApp = require('./app');

async function main() {
  await mongoose.connect(config.dbUrl, { serverSelectionTimeoutMS: 10_000 });
  console.log('Database connected');

  const server = createApp().listen(config.port, (error) => {
    if (error) {
      console.error(`Could not listen on port ${config.port}: ${error.message}`);
      process.exit(1);
    }
    console.log(`Serving on http://localhost:${config.port}`);
  });

  const shutDown = () => {
    server.close(async () => {
      await mongoose.disconnect();
      process.exit(0);
    });
    server.closeIdleConnections();
  };
  process.once('SIGINT', shutDown);
  process.once('SIGTERM', shutDown);
}

main().catch((error) => {
  console.error(`Could not start: ${error.message}`);
  process.exit(1);
});
