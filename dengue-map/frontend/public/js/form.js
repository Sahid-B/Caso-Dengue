let miniMap;
let marker;
let unidadesGlobales = []; // Guardará el array de distritos y unidades

document.addEventListener('DOMContentLoaded', () => {
    initMiniMap();
    setupLocationButton();
    setupFormSubmit();
    setupUnidadesDropdowns();
    setupModalUnidad();

    // Configurar validación estricta de cédula al escribir
    const cedulaInput = document.getElementById('cedula');
    cedulaInput.addEventListener('input', function(e) {
        // Solo permitir números
        this.value = this.value.replace(/[^0-9]/g, '');
    });

    // Configurar fecha máxima (hoy) para fecha_consulta
    const fechaInput = document.getElementById('fecha_consulta');
    if (fechaInput) {
        const hoy = new Date().toISOString().split('T')[0];
        fechaInput.value = hoy;
        fechaInput.max = hoy;
    }
});

async function cargarUnidades() {
    try {
        const res = await fetch('/api/unidades');
        if (res.ok) {
            unidadesGlobales = await res.json();
            return true;
        }
    } catch (e) {
        console.error("Error al cargar unidades:", e);
    }
    return false;
}

function setupUnidadesDropdowns() {
    const distritoSelect = document.getElementById('distrito');
    const unidadSelect = document.getElementById('unidad_operativa_id');
    const btnAdd = document.getElementById('btn-add-unidad');

    cargarUnidades().then(ok => {
        if (!ok) return;

        // Limpiar distritos (mantener el placeholder)
        distritoSelect.innerHTML = '<option value="" disabled selected>Seleccione distrito...</option>';

        unidadesGlobales.forEach(item => {
            const opt = document.createElement('option');
            opt.value = item.distrito;
            opt.textContent = item.distrito;
            distritoSelect.appendChild(opt);
        });
    });

    distritoSelect.addEventListener('change', () => {
        const distritoActivo = distritoSelect.value;
        unidadSelect.innerHTML = '<option value="" disabled selected>Seleccione unidad...</option>';

        if (distritoActivo) {
            unidadSelect.disabled = false;
            btnAdd.disabled = false;

            const grupo = unidadesGlobales.find(u => u.distrito === distritoActivo);
            if (grupo && grupo.unidades) {
                grupo.unidades.forEach(u => {
                    const opt = document.createElement('option');
                    opt.value = u.id;
                    opt.textContent = u.nombre;
                    unidadSelect.appendChild(opt);
                });
            }
        } else {
            unidadSelect.disabled = true;
            btnAdd.disabled = true;
        }
    });
}

function setupModalUnidad() {
    const modal = document.getElementById('modal-unidad');
    const btnAdd = document.getElementById('btn-add-unidad');
    const btnCancel = document.getElementById('btn-cancel-unidad');
    const btnSave = document.getElementById('btn-save-unidad');

    const inputDistrito = document.getElementById('nuevo_distrito');
    const inputUnidad = document.getElementById('nueva_unidad');
    const errBox = document.getElementById('modal-error');
    const distritoSelect = document.getElementById('distrito');

    btnAdd.addEventListener('click', () => {
        inputDistrito.value = distritoSelect.value;
        inputUnidad.value = '';
        errBox.classList.add('hidden');
        modal.classList.remove('hidden');
    });

    btnCancel.addEventListener('click', () => {
        modal.classList.add('hidden');
    });

    btnSave.addEventListener('click', async () => {
        const dist = inputDistrito.value.trim();
        const uni = inputUnidad.value.trim();

        if (!dist || !uni) {
            errBox.textContent = 'Ambos campos son obligatorios.';
            errBox.classList.remove('hidden');
            return;
        }

        btnSave.disabled = true;
        btnSave.textContent = 'Guardando...';

        try {
            const res = await fetch('/api/unidades', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ distrito_operativo: dist, unidad_operativa: uni })
            });

            const data = await res.json();

            if (res.ok) {
                modal.classList.add('hidden');

                // Recargar unidades y seleccionar la nueva
                await cargarUnidades();

                // Refrescar el select de distritos si es uno nuevo
                if (!Array.from(distritoSelect.options).some(o => o.value === data.distrito_operativo)) {
                    const opt = document.createElement('option');
                    opt.value = data.distrito_operativo;
                    opt.textContent = data.distrito_operativo;
                    distritoSelect.appendChild(opt);
                }

                // Setear el distrito y forzar el evento change
                distritoSelect.value = data.distrito_operativo;
                distritoSelect.dispatchEvent(new Event('change'));

                // Seleccionar la unidad recién creada
                setTimeout(() => {
                    document.getElementById('unidad_operativa_id').value = data.id;
                }, 50);

            } else if (res.status === 409) {
                errBox.textContent = 'Esta unidad ya existe en el distrito.';
                errBox.classList.remove('hidden');
            } else {
                errBox.textContent = data.error || 'Error al guardar.';
                errBox.classList.remove('hidden');
            }
        } catch (e) {
            errBox.textContent = 'Error de conexión.';
            errBox.classList.remove('hidden');
        } finally {
            btnSave.disabled = false;
            btnSave.textContent = 'Guardar';
        }
    });
}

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
            fecha_consulta: document.getElementById('fecha_consulta').value,
            unidad_operativa_id: document.getElementById('unidad_operativa_id').value ? parseInt(document.getElementById('unidad_operativa_id').value, 10) : null,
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

                // Guardar unidad seleccionada para mantenerla tras el reset
                const selectedDistrito = document.getElementById('distrito').value;
                const selectedUnidad = document.getElementById('unidad_operativa_id').value;

                form.reset();

                // Restaurar fecha de hoy y unidad
                const fechaInput = document.getElementById('fecha_consulta');
                if (fechaInput) {
                    fechaInput.value = new Date().toISOString().split('T')[0];
                }
                if (selectedDistrito) {
                    document.getElementById('distrito').value = selectedDistrito;
                    document.getElementById('distrito').dispatchEvent(new Event('change'));
                    setTimeout(() => {
                        document.getElementById('unidad_operativa_id').value = selectedUnidad;
                    }, 50);
                }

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
