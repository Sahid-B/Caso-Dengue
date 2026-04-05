// Configuración inicial del mapa
let map;
let markersLayer;

// Inicializar el mapa de Leaflet
function initMap() {
    // Coordenadas centrales de La Concordia
    const centerLat = 0.0151;
    const centerLng = -79.3925;

    map = L.map('main-map').setView([centerLat, centerLng], 14);

    // Capa de OpenStreetMap
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
    }).addTo(map);

    markersLayer = L.layerGroup().addTo(map);

    // Configurar filtros por defecto (últimos 30 días a hoy)
    const hoy = new Date();
    const hace30 = new Date();
    hace30.setDate(hoy.getDate() - 30);

    document.getElementById('filtro-fin').value = hoy.toISOString().split('T')[0];
    document.getElementById('filtro-inicio').value = hace30.toISOString().split('T')[0];

    // Listeners de los botones de filtro
    document.getElementById('btn-filtrar').addEventListener('click', () => cargarDatos());
    document.getElementById('btn-limpiar').addEventListener('click', limpiarFiltros);

    // Cargar datos iniciales
    cargarDatos();

    // Exportar referencia global para ajuste de tamaño
    window.mainMap = map;
}

function limpiarFiltros() {
    document.getElementById('filtro-inicio').value = '';
    document.getElementById('filtro-fin').value = '';
    cargarDatos();
}

// Cargar pacientes y estadísticas desde la API
async function cargarDatos() {
    try {
        const fechaInicio = document.getElementById('filtro-inicio').value;
        const fechaFin = document.getElementById('filtro-fin').value;

        let queryParams = new URLSearchParams();
        if (fechaInicio) queryParams.append('fecha_inicio', fechaInicio);
        if (fechaFin) queryParams.append('fecha_fin', fechaFin);

        const queryStr = queryParams.toString() ? `?${queryParams.toString()}` : '';

        const [pacientesRes, estadisticasRes] = await Promise.all([
            fetch(`/api/pacientes${queryStr}`),
            fetch(`/api/estadisticas${queryStr}`)
        ]);

        if (!pacientesRes.ok || !estadisticasRes.ok) {
            throw new Error('Error en la respuesta de la red');
        }

        const pacientes = await pacientesRes.json();
        const estadisticas = await estadisticasRes.json();

        actualizarBadgeFiltros(fechaInicio, fechaFin, estadisticas.total);
        actualizarMapa(pacientes);
        actualizarEstadisticas(estadisticas, pacientes);

    } catch (error) {
        console.error('Error al cargar datos:', error);
        // Opcional: mostrar notificación de error al usuario
    }
}

function actualizarBadgeFiltros(fechaInicio, fechaFin, total) {
    const badge = document.getElementById('filter-badge');

    if (!fechaInicio && !fechaFin) {
        badge.classList.add('hidden');
        return;
    }

    let texto = '📅 Mostrando casos ';
    if (fechaInicio && fechaFin) {
        texto += `del ${formatearFecha(fechaInicio)} al ${formatearFecha(fechaFin)}`;
    } else if (fechaInicio) {
        texto += `desde el ${formatearFecha(fechaInicio)}`;
    } else if (fechaFin) {
        texto += `hasta el ${formatearFecha(fechaFin)}`;
    }

    texto += ` — ${total} casos`;
    badge.textContent = texto;
    badge.classList.remove('hidden');
}

function formatearFecha(fechaISO) {
    const [year, month, day] = fechaISO.split('-');
    return `${day}/${month}/${year}`;
}

// Actualizar marcadores en el mapa
function actualizarMapa(pacientes) {
    markersLayer.clearLayers();

    // Quitar mensaje de mapa vacío si existe
    const oldEmptyMessage = document.getElementById('empty-map-msg');
    if (oldEmptyMessage) {
        oldEmptyMessage.remove();
    }

    if (!pacientes || pacientes.length === 0) {
        // Mostrar mensaje visual si no hay pacientes
        const emptyMsg = document.createElement('div');
        emptyMsg.id = 'empty-map-msg';
        emptyMsg.style.cssText = 'position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); z-index: 1000; background: rgba(0,0,0,0.7); color: white; padding: 15px 20px; border-radius: 8px; text-align: center; font-weight: bold; pointer-events: none;';
        emptyMsg.innerHTML = '🦟 No hay pacientes registrados aún.<br>Utiliza la pestaña "Registrar Paciente" para añadir el primero.';
        document.querySelector('.map-container').appendChild(emptyMsg);
        return;
    }

    pacientes.forEach(p => {
        if (p.latitud && p.longitud) {
            // Determinar color y clase CSS
            const isGrave = p.nivel_gravedad === 'grave';
            const markerClass = isGrave ? 'marker-grave' : 'marker-normal';

            // Icono personalizado HTML
            const customIcon = L.divIcon({
                className: 'custom-div-icon',
                html: `<div class="marker-circle ${markerClass}"></div>`,
                iconSize: [24, 24],
                iconAnchor: [12, 12],
                popupAnchor: [0, -12]
            });

            // Formatear fechas
            const fechaConsultaStr = new Date(p.fecha_consulta).toLocaleDateString('es-EC', { timeZone: 'UTC' });
            const fechaReporteStr = new Date(p.fecha_reporte).toLocaleString('es-EC');

            // Crear popup
            const popupContent = `
                <div style="font-family: 'Inter', sans-serif; color: #1a202c;">
                    <h3 style="margin: 0 0 5px 0; border-bottom: 1px solid #ccc; padding-bottom: 5px;">
                        ${p.nombre_completo}
                    </h3>
                    <p style="margin: 2px 0;"><strong>Edad:</strong> ${p.edad !== null ? p.edad : 'No especificada'} | <strong>Sexo:</strong> ${p.sexo || 'No especificado'}</p>
                    <p style="margin: 2px 0;"><strong>Barrio:</strong> ${p.barrio}</p>
                    <p style="margin: 2px 0;"><strong>Unidad:</strong> ${p.unidad_operativa || 'No especificada'} (${p.distrito_operativo || 'N/A'})</p>
                    <p style="margin: 2px 0;">
                        <strong>CIE-10:</strong> ${p.cie_10}
                        <span style="color: ${isGrave ? '#e53e3e' : '#ed8936'}; font-weight: bold;">
                            (${p.nivel_gravedad.toUpperCase()})
                        </span>
                    </p>
                    <p style="margin: 2px 0; font-size: 0.85em; color: #666;">
                        <strong>Atención:</strong> ${fechaConsultaStr}
                    </p>
                </div>
            `;

            L.marker([p.latitud, p.longitud], { icon: customIcon })
             .bindPopup(popupContent)
             .addTo(markersLayer);
        }
    });
}

// Actualizar panel lateral
function actualizarEstadisticas(stats, pacientes) {
    // Actualizar totales
    document.getElementById('stat-total').textContent = stats.total;
    document.getElementById('stat-graves').textContent = stats.graves;
    document.getElementById('stat-normales').textContent = stats.normales;

    // Actualizar último reporte
    if (pacientes && pacientes.length > 0) {
        // Asumiendo que el array ya viene ordenado DESC por fecha desde el backend
        const lastDate = new Date(pacientes[0].fecha_reporte);
        document.getElementById('stat-ultimo').textContent = lastDate.toLocaleString('es-EC', {
            day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit'
        });
    } else {
        document.getElementById('stat-ultimo').textContent = 'Sin datos';
    }

    // Actualizar lista de barrios
    const barriosContainer = document.getElementById('barrios-container');
    barriosContainer.innerHTML = '';

    if (!stats.por_barrio || stats.por_barrio.length === 0) {
        barriosContainer.innerHTML = '<p class="text-muted" style="padding: 0.5rem; font-size: 0.9rem;">No hay datos registrados.</p>';
        return;
    }

    stats.por_barrio.forEach(b => {
        const item = document.createElement('div');
        item.className = 'barrio-item';

        item.innerHTML = `
            <div class="barrio-name">${b.barrio} <small style="color:#a0aec0">(${b.total})</small></div>
            <div class="barrio-counts">
                ${b.graves > 0 ? `<span class="b-graves" title="Graves">${b.graves}</span>` : ''}
                ${b.normales > 0 ? `<span class="b-normales" title="Sin alarma">${b.normales}</span>` : ''}
            </div>
        `;

        barriosContainer.appendChild(item);
    });
}

// Exponer la función cargarDatos para ser llamada desde form.js después de un registro
window.recargarDatosMapa = cargarDatos;

// Inicializar cuando el DOM esté listo
document.addEventListener('DOMContentLoaded', initMap);
