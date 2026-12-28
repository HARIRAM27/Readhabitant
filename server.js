
require('dotenv').config();

const app = require('./app');
const connectDB = require('./config/db');
const overdueJob = require('./jobs/overdueJob');

const PORT = process.env.port || 2703;

// Creating server
const startServer = async () => {
    try {
        await connectDB();

        // Start overdue job after database connection
        overdueJob();

        app.listen(PORT, '0.0.0.0', () => {
            console.log(`Server is running at port ${PORT}`);
        });
    }
    catch (err) {
        console.log("SERVER STARTUP FAILED", err);
        process.exit(1); 
    }
};  
 
startServer();