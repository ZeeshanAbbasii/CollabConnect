const mongoose = require('mongoose');

// Connect to your database
mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/collabconnect')
  .then(() => {
    console.log('Connected to MongoDB');
    
    // Clear all users from the database
    return mongoose.connection.db.collection('users').deleteMany({});
  })
  .then((result) => {
    console.log(`✅ Successfully deleted ${result.deletedCount} users`);
    console.log('Database has been cleared for debugging');
  })
  .catch((error) => {
    console.error('❌ Error clearing users:', error);
  })
  .finally(() => {
    // Close the connection
    mongoose.connection.close();
    console.log('Database connection closed');
  });
