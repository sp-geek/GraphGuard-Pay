const app = require('./app');
const connectDb = require('./config/db');
const { port } = require('./config/env');

connectDb()
  .then(() => app.listen(port, () => console.log(`API running on port ${port}`)))
  .catch((err) => {
    console.error('Could not start:', err.message);
    process.exit(1);
  });
