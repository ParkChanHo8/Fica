// Centralized Sequelize connection for SQLite database.
const { Sequelize } = require('sequelize');

const dbPath = process.env.DB_PATH || './fica.sqlite';

const sequelize = new Sequelize({
  dialect: 'sqlite',
  storage: dbPath,
  logging: false,
});

module.exports = sequelize;
