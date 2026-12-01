require("dotenv").config();
const { Pool } = require("pg");

// pg reads PGHOST, PGPORT, PGUSER, PGPASSWORD and PGDATABASE from the environment.
module.exports = new Pool();
