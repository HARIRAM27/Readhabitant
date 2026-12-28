const app = require('./app')
const connectDB = require('./config/db')
require('dotenv').config()
const overdueJob = require('./jobs/overdueJob')

overdueJob() // Start the overdue job

// creating server
const startServer = async () => {
        await connectDB()
        app.listen(process.env.port , () => {
            console.log(`Server is running at port ${process.env.port}`);
        })
}

startServer()