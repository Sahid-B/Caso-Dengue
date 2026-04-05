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

// GET /api/unidades - Obtener unidades agrupadas por distrito
router.get('/unidades', async (req, res) => {
    try {
        const [rows] = await req.db.query(
            'SELECT id, distrito_operativo, unidad_operativa FROM catalogo_unidades_operativas WHERE activo = 1 ORDER BY distrito_operativo, unidad_operativa'
        );

        // Agrupar por distrito
        const distritosMap = {};
        rows.forEach(row => {
            if (!distritosMap[row.distrito_operativo]) {
                distritosMap[row.distrito_operativo] = [];
            }
            distritosMap[row.distrito_operativo].push({
                id: row.id,
                nombre: row.unidad_operativa
            });
        });

        const resultado = Object.keys(distritosMap).map(distrito => ({
            distrito: distrito,
            unidades: distritosMap[distrito]
        }));

        res.json(resultado);
    } catch (error) {
        console.error('Error al obtener unidades:', error);
        res.status(500).json({ error: 'Error al obtener las unidades operativas' });
    }
});

// POST /api/unidades - Crear nueva unidad operativa
router.post('/unidades', async (req, res) => {
    try {
        const { distrito_operativo, unidad_operativa } = req.body;

        if (!distrito_operativo || !unidad_operativa) {
            return res.status(400).json({ error: 'Distrito y unidad operativa son requeridos' });
        }

        const [result] = await req.db.query(
            'INSERT INTO catalogo_unidades_operativas (distrito_operativo, unidad_operativa) VALUES (?, ?)',
            [distrito_operativo, unidad_operativa]
        );

        res.status(201).json({
            mensaje: 'Unidad creada exitosamente',
            id: result.insertId,
            distrito_operativo,
            unidad_operativa
        });

    } catch (error) {
        // Error de duplicado (MySQL ER_DUP_ENTRY es 1062)
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({ error: 'Esta unidad operativa ya existe en el distrito seleccionado.' });
        }
        console.error('Error al crear unidad:', error);
        res.status(500).json({ error: 'Error interno al crear unidad operativa' });
    }
});


// GET /api/pacientes - Obtener todos los pacientes con filtro por fecha_consulta
router.get('/pacientes', async (req, res) => {
    try {
        const { fecha_inicio, fecha_fin } = req.query;

        let query = `
            SELECT
                p.id, p.nombre_completo, p.edad, p.sexo, p.cie_10, p.nivel_gravedad,
                p.latitud, p.longitud, p.direccion_barrio AS barrio, p.fecha_reporte, p.fecha_consulta,
                u.distrito_operativo, u.unidad_operativa
            FROM pacientes_dengue p
            LEFT JOIN catalogo_unidades_operativas u ON p.unidad_operativa_id = u.id
            WHERE 1=1
        `;
        const queryParams = [];

        if (fecha_inicio) {
            query += ' AND p.fecha_consulta >= ?';
            queryParams.push(fecha_inicio);
        }

        if (fecha_fin) {
            query += ' AND p.fecha_consulta <= ?';
            queryParams.push(fecha_fin);
        }

        query += ' ORDER BY p.fecha_consulta DESC, p.fecha_reporte DESC';

        const [rows] = await req.db.query(query, queryParams);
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
            `SELECT p.*, u.distrito_operativo, u.unidad_operativa
             FROM pacientes_dengue p
             LEFT JOIN catalogo_unidades_operativas u ON p.unidad_operativa_id = u.id
             WHERE p.id = ?`,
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
            longitud,
            fecha_consulta,
            unidad_operativa_id
        } = req.body;

        // Validaciones requeridas
        if (!nombre_completo || !direccion_barrio || edad === undefined || !cie_10 || latitud === undefined || longitud === undefined || !fecha_consulta) {
            return res.status(400).json({ error: 'Faltan campos obligatorios' });
        }

        // Validación formato fecha simple
        if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha_consulta)) {
             return res.status(400).json({ error: 'Formato de fecha_consulta inválido. Use YYYY-MM-DD.' });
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
                edad, sexo, cie_10, nivel_gravedad, latitud, longitud,
                fecha_consulta, unidad_operativa_id
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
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
                longitud,
                fecha_consulta,
                unidad_operativa_id || null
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

// GET /api/estadisticas - Obtener estadísticas de casos con filtro por fecha_consulta
router.get('/estadisticas', async (req, res) => {
    try {
        const { fecha_inicio, fecha_fin } = req.query;
        let whereClause = 'WHERE 1=1';
        const queryParams = [];

        if (fecha_inicio) {
            whereClause += ' AND fecha_consulta >= ?';
            queryParams.push(fecha_inicio);
        }
        if (fecha_fin) {
            whereClause += ' AND fecha_consulta <= ?';
            queryParams.push(fecha_fin);
        }

        // Totales generales
        const [totalRows] = await req.db.query(
            `SELECT
                COUNT(*) as total,
                SUM(CASE WHEN nivel_gravedad = 'grave' THEN 1 ELSE 0 END) as graves,
                SUM(CASE WHEN nivel_gravedad = 'normal' THEN 1 ELSE 0 END) as normales
             FROM pacientes_dengue ${whereClause}`,
             queryParams
        );

        // Totales por barrio
        const [barrioRows] = await req.db.query(
            `SELECT
                direccion_barrio as barrio,
                COUNT(*) as total,
                SUM(CASE WHEN nivel_gravedad = 'grave' THEN 1 ELSE 0 END) as graves,
                SUM(CASE WHEN nivel_gravedad = 'normal' THEN 1 ELSE 0 END) as normales
             FROM pacientes_dengue
             ${whereClause}
             GROUP BY direccion_barrio
             ORDER BY total DESC`,
             queryParams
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
