const mongoose = require('mongoose')

const connectDB = async() => {
    try{
        const data = await mongoose.connect(process.env.mongo_url)
        console.log("DATA BASEEE CONNECTED")
        return data;
    }
    catch(err)
    {
        console.log("DATABASE CONNECTION FAILED" ,  err)
        throw err;
    }
}

module.exports = connectDB; 