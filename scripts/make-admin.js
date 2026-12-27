const mongoose = require('mongoose');
const config = require('../src/config');
const User = require('../src/models/user');

async function main() {
  const [username] = process.argv.slice(2);
  if (!username) throw new Error('Usage: npm run make-admin -- <username>');

  await mongoose.connect(config.dbUrl, { serverSelectionTimeoutMS: 10_000 });
  const user = await User.findOneAndUpdate({ username }, { isAdmin: true });
  if (!user) throw new Error(`There is no user called "${username}"`);
  console.log(`"${username}" is now an administrator`);
}

main()
  .catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
