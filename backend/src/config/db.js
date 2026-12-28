const dns = require("dns");

dns.setServers(["8.8.8.8", "8.8.4.4"]);

const mongoose = require('mongoose');
const { mongoUri } = require('./env');

module.exports = () => mongoose.connect(mongoUri);
