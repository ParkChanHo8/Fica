// Model registry and table associations.
const sequelize = require('../config/db');
const User = require('./User');
const Job = require('./Job');
const Application = require('./Application');
const ChatMessage = require('./ChatMessage');
const Notification = require('./Notification');
const EscrowTransaction = require('./EscrowTransaction');
const Rating = require('./Rating');

User.hasMany(Job, { foreignKey: 'company_id', as: 'companyJobs' });
Job.belongsTo(User, { foreignKey: 'company_id', as: 'company' });

Job.hasMany(Application, { foreignKey: 'job_id', as: 'applications' });
Application.belongsTo(Job, { foreignKey: 'job_id', as: 'job' });

User.hasMany(Application, { foreignKey: 'worker_id', as: 'workerApplications' });
Application.belongsTo(User, { foreignKey: 'worker_id', as: 'worker' });

Job.hasMany(ChatMessage, { foreignKey: 'job_id', as: 'messages' });
ChatMessage.belongsTo(Job, { foreignKey: 'job_id', as: 'job' });

User.hasMany(ChatMessage, { foreignKey: 'sender_id', as: 'sentMessages' });
User.hasMany(ChatMessage, { foreignKey: 'receiver_id', as: 'receivedMessages' });
ChatMessage.belongsTo(User, { foreignKey: 'sender_id', as: 'sender' });
ChatMessage.belongsTo(User, { foreignKey: 'receiver_id', as: 'receiver' });

User.hasMany(Notification, { foreignKey: 'user_id', as: 'notifications' });
Notification.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

Job.hasMany(EscrowTransaction, { foreignKey: 'job_id', as: 'escrows' });
EscrowTransaction.belongsTo(Job, { foreignKey: 'job_id', as: 'job' });

User.hasMany(EscrowTransaction, { foreignKey: 'company_id', as: 'companyEscrows' });
User.hasMany(EscrowTransaction, { foreignKey: 'worker_id', as: 'workerEscrows' });
EscrowTransaction.belongsTo(User, { foreignKey: 'company_id', as: 'company' });
EscrowTransaction.belongsTo(User, { foreignKey: 'worker_id', as: 'worker' });

User.hasMany(Rating, { foreignKey: 'rater_id', as: 'givenRatings' });
User.hasMany(Rating, { foreignKey: 'target_user_id', as: 'receivedRatings' });
Rating.belongsTo(User, { foreignKey: 'rater_id', as: 'rater' });
Rating.belongsTo(User, { foreignKey: 'target_user_id', as: 'target' });
Rating.belongsTo(Job, { foreignKey: 'job_id', as: 'job' });
Job.hasMany(Rating, { foreignKey: 'job_id', as: 'ratings' });

module.exports = {
  sequelize,
  User,
  Job,
  Application,
  ChatMessage,
  Notification,
  EscrowTransaction,
  Rating,
};
