CREATE DATABASE IF NOT EXISTS dengue_db;
USE dengue_db;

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
    fecha_reporte TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO pacientes_dengue (nombre_completo, cedula, telefono, direccion_barrio, edad, sexo, cie_10, nivel_gravedad, latitud, longitud) VALUES
('Juan Pérez', '1712345678', '0991234567', 'San Pablo', 35, 'Masculino', 'A970', 'normal', 0.01250000, -79.39500000),
('María López', '1723456789', '0987654321', 'Santa Rosa', 42, 'Femenino', 'A971', 'grave', 0.01510000, -79.39250000),
('Carlos Gómez', '1734567890', '0976543210', '5 de Agosto', 28, 'Masculino', 'A970', 'normal', 0.01800000, -79.39000000),
('Ana Rodríguez', '1745678901', '0965432109', 'Urdesa', 55, 'Femenino', 'A972', 'grave', 0.01000000, -79.40000000),
('Pedro Sánchez', '1756789012', '0954321098', 'San Rafael', 15, 'Masculino', 'A970', 'normal', 0.01400000, -79.38500000),
('Laura Martínez', '1767890123', '0943210987', '10 de Agosto', 60, 'Femenino', 'A971', 'grave', 0.02000000, -79.39800000),
('Luis Fernández', '1778901234', '0932109876', 'San Carlos', 22, 'Masculino', 'A970', 'normal', 0.00800000, -79.39100000),
('Carmen Ruiz', '1789012345', '0921098765', 'Las Delicias', 30, 'Femenino', 'A972', 'grave', 0.02200000, -79.38800000);
