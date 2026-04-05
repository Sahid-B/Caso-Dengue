const express = require('express');
const cors = require('cors');
const mysql = require('mysql2/promise');
const pacientesRoutes = require('./routes/pacientes');

const app = express();
const port = process.env.PORT || 3001;

// Middlewares
app.use(cors());
app.use(express.json());

// Configuración de la base de datos
const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 3306,
  user: process.env.MYSQL_USER || 'root',
  password: process.env.MYSQL_PASSWORD || '',
  database: process.env.MYSQL_DATABASE || 'dengue_db',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
};

// Crear pool de conexiones
const pool = mysql.createPool(dbConfig);

// Inyectar el pool a las rutas
app.use((req, res, next) => {
  req.db = pool;
  next();
});

// Rutas
app.use('/api', pacientesRoutes);

// Manejador de errores global
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Algo salió mal en el servidor.' });
});

// Iniciar servidor
app.listen(port, () => {
  console.log(`Backend de vigilancia de Dengue corriendo en el puerto ${port}`);
});
