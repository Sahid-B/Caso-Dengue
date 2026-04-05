let miniMap;
let marker;

document.addEventListener('DOMContentLoaded', () => {
    initMiniMap();
    setupLocationButton();
    setupFormSubmit();

    // Configurar validación estricta de cédula al escribir
    const cedulaInput = document.getElementById('cedula');
    cedulaInput.addEventListener('input', function(e) {
        // Solo permitir números
        this.value = this.value.replace(/[^0-9]/g, '');
    });
});

function initMiniMap() {
    // Centro aproximado de La Concordia
    const centerLat = 0.0151;
    const centerLng = -79.3925;

    miniMap = L.map('mini-map').setView([centerLat, centerLng], 14);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap'
    }).addTo(miniMap);

    // Evento click en el mapa para capturar coordenadas
    miniMap.on('click', function(e) {
        const lat = e.latlng.lat;
        const lng = e.latlng.lng;

        updateCoordinateInputs(lat, lng);
        updateMarker(lat, lng);
    });

    window.miniMap = miniMap;
}

function updateCoordinateInputs(lat, lng) {
    document.getElementById('latitud').value = lat.toFixed(8);
    document.getElementById('longitud').value = lng.toFixed(8);
}

function updateMarker(lat, lng) {
    if (marker) {
        marker.setLatLng([lat, lng]);
    } else {
        marker = L.marker([lat, lng]).addTo(miniMap);
    }
    miniMap.setView([lat, lng]);
}

function setupLocationButton() {
    const btn = document.getElementById('btn-location');

    btn.addEventListener('click', () => {
        if (!navigator.geolocation) {
            alert('La geolocalización no está soportada por tu navegador.');
            return;
        }

        btn.textContent = '⏳ Obteniendo...';
        btn.disabled = true;

        navigator.geolocation.getCurrentPosition(
            (position) => {
                const lat = position.coords.latitude;
                const lng = position.coords.longitude;

                updateCoordinateInputs(lat, lng);
                updateMarker(lat, lng);

                btn.textContent = '📍 Ubicación obtenida';
                btn.disabled = false;

                // Si el mapa es visible, redimensionar (soluciona bug de Leaflet en tabs ocultos)
                setTimeout(() => miniMap.invalidateSize(), 100);
            },
            (error) => {
                console.error("Error geolocalización:", error);
                alert('No se pudo obtener la ubicación. Por favor, selecciona en el mapa manualmente.');
                btn.textContent = '📍 Usar mi ubicación actual';
                btn.disabled = false;
            },
            { enableHighAccuracy: true }
        );
    });
}

function showAlert(message, type) {
    const alertBox = document.getElementById('form-alert');
    alertBox.textContent = message;
    alertBox.className = `alert ${type}`;
    alertBox.classList.remove('hidden');

    // Ocultar después de 5 segundos
    setTimeout(() => {
        alertBox.classList.add('hidden');
    }, 5000);
}

function setupFormSubmit() {
    const form = document.getElementById('registro-form');
    const submitBtn = document.getElementById('btn-submit');

    form.addEventListener('submit', async (e) => {
        e.preventDefault();

        // Validar cédula antes de enviar
        const cedula = document.getElementById('cedula').value;
        if (cedula && !/^\d{10}$/.test(cedula)) {
            showAlert('La cédula debe contener exactamente 10 dígitos numéricos.', 'error');
            return;
        }

        // Validar coordenadas
        const lat = document.getElementById('latitud').value;
        const lng = document.getElementById('longitud').value;
        if (!lat || !lng) {
            showAlert('Debe seleccionar una ubicación geográfica (coordenadas).', 'error');
            return;
        }

        submitBtn.disabled = true;
        submitBtn.textContent = 'Enviando...';

        const formData = {
            nombre_completo: document.getElementById('nombre_completo').value,
            cedula: cedula || null,
            telefono: document.getElementById('telefono').value || null,
            edad: parseInt(document.getElementById('edad').value, 10),
            sexo: document.getElementById('sexo').value,
            cie_10: document.getElementById('cie_10').value,
            direccion_barrio: document.getElementById('direccion_barrio').value,
            latitud: parseFloat(lat),
            longitud: parseFloat(lng)
        };

        try {
            const response = await fetch('/api/pacientes', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(formData)
            });

            const data = await response.json();

            if (response.ok) {
                showAlert('¡Paciente registrado exitosamente!', 'success');
                form.reset();
                if (marker) {
                    miniMap.removeLayer(marker);
                    marker = null;
                }
                document.getElementById('btn-location').textContent = '📍 Usar mi ubicación actual';

                // Recargar el mapa de la pestaña principal
                if (window.recargarDatosMapa) {
                    window.recargarDatosMapa();
                }

                // Opcional: Volver a la pestaña del mapa automáticamente después de 2 segs
                setTimeout(() => {
                    document.querySelector('[data-tab="tab-mapa"]').click();
                }, 2000);

            } else {
                showAlert(data.error || 'Ocurrió un error al registrar.', 'error');
            }

        } catch (error) {
            console.error('Error al enviar form:', error);
            showAlert('Error de conexión con el servidor.', 'error');
        } finally {
            submitBtn.disabled = false;
            submitBtn.textContent = 'REGISTRAR PACIENTE';
        }
    });
}
