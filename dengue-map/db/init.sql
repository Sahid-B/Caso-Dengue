CREATE DATABASE IF NOT EXISTS dengue_db;
USE dengue_db;

CREATE TABLE catalogo_unidades_operativas (
    id INT AUTO_INCREMENT PRIMARY KEY,
    distrito_operativo VARCHAR(100) NOT NULL,
    unidad_operativa VARCHAR(255) NOT NULL,
    activo TINYINT(1) NOT NULL DEFAULT 1,
    fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uk_distrito_unidad (distrito_operativo, unidad_operativa)
);

INSERT INTO catalogo_unidades_operativas (distrito_operativo, unidad_operativa) VALUES
('La Concordia', 'Centro de Salud Plan Piloto'),
('La Concordia', 'Centro de Salud Villegas'),
('La Concordia', 'Centro de Salud Monterrey'),
('La Concordia', 'Centro de Salud Alianza'),
('La Concordia', 'Centro de Salud La Concordia'),
('Santo Domingo', 'Centro de Salud Santo Domingo Centro'),
('Santo Domingo', 'Centro de Salud Santo Domingo Norte'),
('Santo Domingo', 'Centro de Salud Santo Domingo Sur');

CREATE TABLE pacientes_dengue (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nombre_completo VARCHAR(255),
    cedula VARCHAR(10),
    telefono VARCHAR(20),
    direccion_barrio TEXT,
    edad INT,
    sexo VARCHAR(10),
    cie_10 VARCHAR(100),
    nivel_gravedad ENUM('normal', 'grave') NOT NULL,
    latitud DECIMAL(10, 8),
    longitud DECIMAL(11, 8),
    fecha_consulta DATE NOT NULL,
    unidad_operativa_id INT NULL,
    fecha_reporte TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (unidad_operativa_id) REFERENCES catalogo_unidades_operativas(id) ON DELETE SET NULL
);

INSERT INTO pacientes_dengue (nombre_completo, cedula, telefono, direccion_barrio, edad, sexo, cie_10, nivel_gravedad, latitud, longitud, fecha_consulta, unidad_operativa_id) VALUES
('Juan Pérez', '1712345678', '0991234567', 'San Pablo', 35, 'Masculino', 'A970', 'normal', 0.01250000, -79.39500000, '2026-03-10', 5),
('María López', '1723456789', '0987654321', 'Santa Rosa', 42, 'Femenino', 'A971', 'grave', 0.01510000, -79.39250000, '2026-03-12', 5),
('Carlos Gómez', '1734567890', '0976543210', '5 de Agosto', 28, 'Masculino', 'A970', 'normal', 0.01800000, -79.39000000, '2026-03-15', 1),
('Ana Rodríguez', '1745678901', '0965432109', 'Urdesa', 55, 'Femenino', 'A972', 'grave', 0.01000000, -79.40000000, '2026-03-20', 2),
('Pedro Sánchez', '1756789012', '0954321098', 'San Rafael', 15, 'Masculino', 'A970', 'normal', 0.01400000, -79.38500000, '2026-03-22', 3),
('Laura Martínez', '1767890123', '0943210987', '10 de Agosto', 60, 'Femenino', 'A971', 'grave', 0.02000000, -79.39800000, '2026-03-25', 4),
('Luis Fernández', '1778901234', '0932109876', 'San Carlos', 22, 'Masculino', 'A970', 'normal', 0.00800000, -79.39100000, '2026-04-01', 5),
('Carmen Ruiz', '1789012345', '0921098765', 'Las Delicias', 30, 'Femenino', 'A972', 'grave', 0.02200000, -79.38800000, '2026-04-03', 5);