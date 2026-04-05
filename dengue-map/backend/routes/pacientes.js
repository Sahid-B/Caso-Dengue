const express = require('express');
const router = express.Router();

// Validar que la cédula sea de exactamente 10 dígitos numéricos
const validarCedula = (cedula) => {
    return /^\d{10}$/.test(cedula);
};

// Determinar el nivel de gravedad basado en el CIE-10
const calcularGravedad = (cie10) => {
    if (cie10 && cie10.startsWith('A970')) {
        return 'normal';
    }
    return 'grave'; // Para A971, A972 u otros
};

// GET /api/pacientes - Obtener todos los pacientes
router.get('/pacientes', async (req, res) => {
    try {
        const [rows] = await req.db.query(
            'SELECT id, nombre_completo, edad, sexo, cie_10, nivel_gravedad, latitud, longitud, direccion_barrio AS barrio, fecha_reporte FROM pacientes_dengue ORDER BY fecha_reporte DESC'
        );
        res.json(rows);
    } catch (error) {
        console.error('Error al obtener pacientes:', error);
        res.status(500).json({ error: 'Error al obtener los pacientes' });
    }
});

// GET /api/pacientes/:id - Obtener un paciente por ID
router.get('/pacientes/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const [rows] = await req.db.query(
            'SELECT * FROM pacientes_dengue WHERE id = ?',
            [id]
        );
        if (rows.length === 0) {
            return res.status(404).json({ error: 'Paciente no encontrado' });
        }
        res.json(rows[0]);
    } catch (error) {
        console.error('Error al obtener el paciente:', error);
        res.status(500).json({ error: 'Error al obtener el paciente' });
    }
});

// POST /api/pacientes - Registrar un nuevo paciente
router.post('/pacientes', async (req, res) => {
    try {
        const {
            nombre_completo,
            cedula,
            telefono,
            direccion_barrio,
            edad,
            sexo,
            cie_10,
            latitud,
            longitud
        } = req.body;

        // Validaciones requeridas
        if (!nombre_completo || !direccion_barrio || edad === undefined || !cie_10 || latitud === undefined || longitud === undefined) {
            return res.status(400).json({ error: 'Faltan campos obligatorios' });
        }

        // Validación de cédula (si existe, debe ser de 10 dígitos)
        if (cedula && !validarCedula(cedula)) {
             return res.status(400).json({ error: 'La cédula debe tener exactamente 10 dígitos numéricos' });
        }

        // Calcular la gravedad en el backend, no confiamos en el cliente
        const nivel_gravedad = calcularGravedad(cie_10);

        const [result] = await req.db.query(
            `INSERT INTO pacientes_dengue (
                nombre_completo, cedula, telefono, direccion_barrio,
                edad, sexo, cie_10, nivel_gravedad, latitud, longitud
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                nombre_completo,
                cedula || null,
                telefono || null,
                direccion_barrio,
                edad,
                sexo || null,
                cie_10,
                nivel_gravedad,
                latitud,
                longitud
            ]
        );

        res.status(201).json({
            mensaje: 'Paciente registrado exitosamente',
            id: result.insertId,
            nivel_gravedad
        });
    } catch (error) {
        console.error('Error al registrar paciente:', error);
        res.status(500).json({ error: 'Error interno al registrar paciente' });
    }
});

// GET /api/estadisticas - Obtener estadísticas de casos
router.get('/estadisticas', async (req, res) => {
    try {
        // Totales generales
        const [totalRows] = await req.db.query(
            `SELECT
                COUNT(*) as total,
                SUM(CASE WHEN nivel_gravedad = 'grave' THEN 1 ELSE 0 END) as graves,
                SUM(CASE WHEN nivel_gravedad = 'normal' THEN 1 ELSE 0 END) as normales
             FROM pacientes_dengue`
        );

        // Totales por barrio
        const [barrioRows] = await req.db.query(
            `SELECT
                direccion_barrio as barrio,
                COUNT(*) as total,
                SUM(CASE WHEN nivel_gravedad = 'grave' THEN 1 ELSE 0 END) as graves,
                SUM(CASE WHEN nivel_gravedad = 'normal' THEN 1 ELSE 0 END) as normales
             FROM pacientes_dengue
             GROUP BY direccion_barrio
             ORDER BY total DESC`
        );

        const stats = {
            total: totalRows[0].total || 0,
            graves: totalRows[0].graves || 0,
            normales: totalRows[0].normales || 0,
            por_barrio: barrioRows
        };

        res.json(stats);
    } catch (error) {
        console.error('Error al obtener estadísticas:', error);
        res.status(500).json({ error: 'Error al obtener las estadísticas' });
    }
});

module.exports = router;
