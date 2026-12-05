const mongoose = require('mongoose');
const dns = require('node:dns');

dns.setServers(['1.1.1.1', '8.8.8.8']);

async function mongodbConnect(){
    await mongoose.connect(process.env.MONGODB_URI);
    console.log("Database connected");
}

module.exports = mongodbConnect;