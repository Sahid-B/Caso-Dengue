# Sistema de Vigilancia Epidemiológica - La Concordia

Este es un proyecto web completo para el sistema de vigilancia epidemiológica de dengue del cantón La Concordia, Ecuador. Está construido usando una arquitectura de microservicios con Docker Compose.

## Arquitectura

- **Base de Datos:** MySQL 8.0 (con datos iniciales pre-cargados).
- **Backend:** Node.js, Express, mysql2.
- **Frontend:** Nginx (Proxy inverso + Servidor web) sirviendo HTML/CSS/JS puro con Leaflet.js para el mapa.

## Requisitos

- Docker instalado en la máquina.
- Docker Compose.

## Comandos de Inicialización y Ejecución

Para iniciar todo el sistema por primera vez o después de cambios, utiliza el siguiente comando en la raíz del proyecto:

```bash
docker compose up --build -d
```

Este comando descargará las imágenes necesarias, construirá el frontend y backend, y ejecutará los tres contenedores en segundo plano.

## URLs de Acceso

Una vez que los contenedores estén corriendo, podrás acceder a los servicios a través de las siguientes URLs:

- **Frontend (Interfaz de Usuario):** [http://localhost](http://localhost)
- **Backend (API REST):** [http://localhost:3001/api](http://localhost:3001/api)
  *(El frontend también se comunica con la API a través del proxy inverso de Nginx mediante la ruta `/api/` en el mismo puerto 80)*.

## Comandos Útiles

- **Ver los logs en tiempo real:**
  ```bash
  docker compose logs -f
  ```

- **Detener los servicios:**
  ```bash
  docker compose down
  ```

## Carga Manual de Datos Vía API

Si deseas cargar datos procedentes de un CSV o Excel de forma programática o manual, puedes usar el endpoint de creación de pacientes con la herramienta `curl`.

**Ejemplo de comando `curl` para registrar un nuevo paciente:**

```bash
curl -X POST http://localhost:3001/api/pacientes \
-H "Content-Type: application/json" \
-d '{
  "nombre_completo": "Ejemplo Paciente",
  "cedula": "1712345678",
  "telefono": "0991234567",
  "direccion_barrio": "San Pablo",
  "edad": 45,
  "sexo": "Masculino",
  "cie_10": "A971",
  "latitud": 0.0151,
  "longitud": -79.3925
}'
```

*Nota: La API calculará automáticamente el nivel de gravedad (`grave` o `normal`) según el código CIE-10 enviado, de acuerdo a las reglas de negocio.*
