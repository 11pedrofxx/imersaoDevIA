const express = require('express');
const cors = require('cors');
const helmet = require('helmet');

const app = express();

// Atrás de proxy reverso (Caddy) o IP real do cliente vem em X-Forwarded-For;
// o limitador de tentativas depende disso
if (process.env.NODE_ENV === 'production') {
  app.set('trust proxy', Number(process.env.TRUST_PROXY_HOPS) || 1);
}

// Middleware de segurança
app.use(helmet());

// CORS
app.use(cors({
  origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
  credentials: true
}));

// Body parser
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health check route
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Routes
const authRoutes = require('./routes/auth');
app.use('/api/auth', authRoutes);

const workoutRoutes = require('./routes/workouts');
app.use('/api/workouts', workoutRoutes);

const exerciseRoutes = require('./routes/exercises');
app.use('/api/exercises', exerciseRoutes);

const personalRoutes = require('./routes/personals');
app.use('/api/personals', personalRoutes);

const studentRoutes = require('./routes/students');
app.use('/api/students', studentRoutes);

const executionRoutes = require('./routes/executions');
app.use('/api/executions', executionRoutes);

const recordRoutes = require('./routes/records');
app.use('/api/records', recordRoutes);

const userRoutes = require('./routes/users');
app.use('/api/users', userRoutes);

const reportRoutes = require('./routes/reports');
const studentManagementRoutes = require('./routes/studentManagement');
app.use('/api/reports', reportRoutes);

// Gestão de alunos do personal: importação CSV, anotações e histórico
app.use('/api/personal/students', studentManagementRoutes);

const notificationRoutes = require('./routes/notifications');
app.use('/api/notifications', notificationRoutes);

const exerciseCatalogRoutes = require('./routes/exerciseCatalog');
app.use('/api/exercise-catalog', exerciseCatalogRoutes);


// 404 handler para API
app.use('/api', (req, res) => {
  res.status(404).json({ error: 'API endpoint não encontrado' });
});

// 404 handler geral
app.use((req, res) => {
  res.status(404).json({ error: 'Rota não encontrada' });
});

// Error handler global (deve ser o último)
const errorHandler = require('./middleware/errorHandler');
app.use(errorHandler);

module.exports = app;
