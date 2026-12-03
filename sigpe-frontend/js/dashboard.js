// js/dashboard.js

// Escapa texto procedente de la base de datos antes de insertarlo en el panel.
const escapeHtmlDash = (value) => String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[char]));

// Función auxiliar para abrir/cerrar modales
const toggleModalDash = (modalId, show) => {
    const modal = document.getElementById(modalId);
    if (!modal) return;
    if (show) { 
        modal.classList.remove('hidden'); 
        modal.classList.add('flex'); 
    } else { 
        modal.classList.add('hidden'); 
        modal.classList.remove('flex'); 
    }
};

document.addEventListener('DOMContentLoaded', async () => {
    const token = localStorage.getItem('token');
    if (!token) return;
    const usuarioActual = JSON.parse(localStorage.getItem('usuario') || '{}');
    const puede = permiso => Number(usuarioActual.id_rol) === 1 || (Array.isArray(usuarioActual.permisos) && usuarioActual.permisos.includes(permiso));
    document.getElementById('btn-open-pago')?.classList.toggle('hidden', !puede('pagos.registrar'));
    document.getElementById('btn-open-gasto')?.classList.toggle('hidden', !puede('gastos.registrar'));

    // ==========================================
    // 1. CARGAR DATOS DEL DASHBOARD (TARJETAS Y GRÁFICA)
    // ==========================================
    try {
        const res = await fetch('http://localhost:4000/api/reportes/dashboard', {
            headers: { 'Authorization': `Bearer ${token}` }
        });

        if (!res.ok) throw new Error('Error al cargar datos');
        const data = await res.json();

        // Actualizar Tarjetas
        if(document.getElementById('card-recaudado')) {
            document.getElementById('card-recaudado').textContent = `L ${Number(data.caja_hoy).toFixed(2)}`;
        }
        
        if(document.getElementById('card-abonados')) {
            document.getElementById('card-abonados').textContent = data.al_dia;
            document.getElementById('card-abonados-texto').textContent = `de ${data.total_abonados} residentes activos`;
        }

        if(document.getElementById('card-morosos')) {
            document.getElementById('card-morosos').textContent = `L ${Number(data.deudores.deuda_total).toFixed(2)}`;
            document.getElementById('card-morosos-texto').textContent = `${data.deudores.cantidad_deudores} residentes con deuda`;
        }

        const fechaActual = new Date().toISOString().slice(0, 7); 
        const gastoMesActual = data.gastos_meses.find(g => g.mes_anio === fechaActual)?.total || 0;
        if (document.getElementById('card-gastos')) {
            document.getElementById('card-gastos').textContent = `L ${Number(gastoMesActual).toFixed(2)}`;
        }

        // Renderizar Gráfica
        const canvasGrafico = document.getElementById('graficoIngresos');
        if (canvasGrafico) {
            const ctx = canvasGrafico.getContext('2d');
            const mesesUnicos = [...new Set([
                ...data.ingresos_meses.map(i => i.mes_anio),
                ...data.gastos_meses.map(g => g.mes_anio)
            ])].sort();

            const mesesNombres = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];

            const labels = mesesUnicos.map(item => {
                const [year, month] = item.split('-');
                return `${mesesNombres[parseInt(month) - 1]} ${year.slice(2)}`;
            });

            const datosIngresos = mesesUnicos.map(mes => {
                const encontrado = data.ingresos_meses.find(i => i.mes_anio === mes);
                return encontrado ? encontrado.total : 0;
            });

            const datosGastos = mesesUnicos.map(mes => {
                const encontrado = data.gastos_meses.find(g => g.mes_anio === mes);
                return encontrado ? encontrado.total : 0;
            });

            if (labels.length === 0) {
                labels.push('Sin datos');
                datosIngresos.push(0);
                datosGastos.push(0);
            }

            new Chart(ctx, {
                type: 'bar',
                data: {
                    labels: labels,
                    datasets: [
                        {
                            label: 'Ingresos',
                            data: datosIngresos,
                            backgroundColor: '#005e9a',
                            borderRadius: 4,
                            barThickness: 20
                        },
                        {
                            label: 'Egresos',
                            data: datosGastos,
                            backgroundColor: '#007e98',
                            borderRadius: 4,
                            barThickness: 20
                        }
                    ]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: { display: false }
                    },
                    scales: {
                        y: { beginAtZero: true, grid: { color: '#eff4ff' } },
                        x: { grid: { display: false } }
                    }
                }
            });
        }

        // Renderizar los cinco abonados con mayor saldo pendiente.
        const listaDeudores = document.getElementById('lista-mayores-deudores');
        if (listaDeudores) {
            const deudores = Array.isArray(data.top_deudores) ? data.top_deudores : [];
            listaDeudores.innerHTML = deudores.length
                ? deudores.map(deudor => `
                    <a href="residentes.html?perfil=${encodeURIComponent(deudor.id_cuenta)}"
                       class="border border-outline-variant/50 rounded-lg p-3 hover:border-primary hover:bg-primary/5 transition-colors">
                        <p class="font-semibold text-sm text-on-surface truncate">${escapeHtmlDash(deudor.nombre_abonado)}</p>
                        <p class="text-xs text-on-surface-variant mt-1">${escapeHtmlDash(deudor.numero_cuenta || 'Cuenta')}</p>
                        <p class="font-bold text-error mt-2">L ${Number(deudor.total_deuda || 0).toLocaleString('es-HN', {minimumFractionDigits: 2, maximumFractionDigits: 2})}</p>
                    </a>`).join('')
                : '<p class="text-sm text-on-surface-variant">No hay saldos pendientes registrados.</p>';
        }

        // Renderizar pagos y gastos en una línea de tiempo unificada.
        const listaActividades = document.getElementById('lista-actividades');
        if (listaActividades) {
            listaActividades.innerHTML = '';
            if (!Array.isArray(data.actividades) || data.actividades.length === 0) {
                listaActividades.innerHTML = '<p class="text-sm text-on-surface-variant text-center py-4">Todavía no hay movimientos registrados.</p>';
            } else {
                data.actividades.forEach(act => {
                    const esPago = act.tipo === 'pago';
                    const esGasto = act.tipo === 'gasto';
                    const esAbonado = act.tipo === 'abonado';
                    const destino = (esPago || esAbonado)
                        ? (act.id_cuenta ? `residentes.html?perfil=${encodeURIComponent(act.id_cuenta)}` : 'residentes.html')
                        : (act.id_gasto ? `gastos.html?gasto=${encodeURIComponent(act.id_gasto)}` : 'gastos.html');
                    const fechaValor = act.fecha || '';
                    const fecha = fechaValor
                        ? new Date(`${String(fechaValor).slice(0, 10)}T12:00:00`).toLocaleDateString('es-HN', { day: '2-digit', month: 'short', year: 'numeric' })
                        : 'Fecha no disponible';
                    const monto = Number(act.monto || 0).toLocaleString('es-HN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
                    const titulo = escapeHtmlDash(act.titulo || (esPago ? 'Pago recibido' : (esGasto ? 'Gasto registrado' : 'Nuevo abonado registrado')));
                    const detalle = escapeHtmlDash(act.detalle || '');
                    const icono = esPago ? 'payments' : (esGasto ? 'receipt_long' : 'person_add');
                    const colorIcono = esPago ? 'bg-secondary-container/30 text-secondary' : (esGasto ? 'bg-error-container/40 text-error' : 'bg-primary-container/20 text-primary');
                    const colorMonto = esPago ? 'text-secondary' : 'text-error';
                    const signo = esPago ? '+' : '−';
                    const montoHTML = esAbonado ? '' : `<div class="ml-1 font-semibold ${colorMonto} whitespace-nowrap text-sm">${signo}L ${monto}</div>`;
                    const itemHTML = `
                        <a href="${destino}" class="flex gap-3 items-start pb-4 border-b border-outline-variant/30 last:border-0 rounded-lg hover:bg-surface-container-low/70 transition-colors focus:outline-none focus:ring-2 focus:ring-primary px-1 py-1" title="Abrir ${esPago || esAbonado ? 'perfil del abonado' : 'detalle del gasto'}">
                            <div class="w-10 h-10 rounded-full ${colorIcono} flex items-center justify-center shrink-0">
                                <span class="material-symbols-outlined text-[20px]">${icono}</span>
                            </div>
                            <div class="min-w-0 flex-1">
                                <p class="font-body-md text-on-surface font-medium truncate">${titulo}</p>
                                <p class="font-body-sm text-on-surface-variant line-clamp-2">${detalle}</p>
                                <p class="text-xs text-outline mt-1">${fecha}</p>
                            </div>
                            ${montoHTML}
                        </a>
                    `;
                    listaActividades.insertAdjacentHTML('beforeend', itemHTML);
                });
            }
        }

    } catch (error) {
        console.error("Error cargando dashboard:", error);
    }

    // ==========================================
    // 2. LÓGICA DE MODALES EN EL DASHBOARD
    // ==========================================
    
    // --- MODAL: REGISTRAR PAGO ---
    // Nota: El formulario y los envíos los maneja js/pagos.js. 
    // Aquí solo abrimos el modal.
    const btnPago = document.getElementById('btn-open-pago');
    if (btnPago) {
        btnPago.addEventListener('click', () => {
            toggleModalDash('pago-modal', true);
            if (typeof window.abrirModalPago === 'function') {
                window.abrirModalPago(); 
            }
        });
    }

    // --- MODAL: REGISTRAR GASTO DESDE EL DASHBOARD ---
    const btnGasto = document.getElementById('btn-open-gasto');
    const formGastoDashboard = document.getElementById('dashboard-gasto-form');
    const selectCategoriaDashboard = document.getElementById('dashboard-gasto-categoria');
    const cerrarGastoDashboard = () => toggleModalDash('dashboard-gasto-modal', false);

    if (btnGasto) {
        btnGasto.addEventListener('click', async () => {
            if (![1, 2].includes(rolActual)) return;
            const errorDiv = document.getElementById('dashboard-gasto-error');
            errorDiv.classList.add('hidden');
            if (formGastoDashboard) formGastoDashboard.reset();
            document.getElementById('dashboard-gasto-fecha').value = new Date().toLocaleDateString('en-CA');
            try {
                const response = await fetch('http://localhost:4000/api/gastos/categorias', {
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                const categorias = await response.json();
                if (!response.ok) throw new Error(categorias.error || 'No se pudieron cargar las categorías');
                selectCategoriaDashboard.innerHTML = categorias.map(c => `<option value="${c.id_categoria_gasto}">${escapeHtmlDash(c.nombre)}</option>`).join('');
                if (!categorias.length) throw new Error('No hay categorías de gasto disponibles.');
                toggleModalDash('dashboard-gasto-modal', true);
            } catch (error) {
                errorDiv.textContent = error.message;
                errorDiv.classList.remove('hidden');
                toggleModalDash('dashboard-gasto-modal', true);
            }
        });
    }
    document.getElementById('close-dashboard-gasto')?.addEventListener('click', cerrarGastoDashboard);
    document.getElementById('cancel-dashboard-gasto')?.addEventListener('click', cerrarGastoDashboard);

    if (formGastoDashboard) {
        formGastoDashboard.addEventListener('submit', async (e) => {
            e.preventDefault();
            const errorDiv = document.getElementById('dashboard-gasto-error');
            errorDiv.classList.add('hidden');
            const bodyData = {
                id_categoria_gasto: selectCategoriaDashboard.value,
                fecha: document.getElementById('dashboard-gasto-fecha').value,
                titular: document.getElementById('dashboard-gasto-titular').value.trim(),
                descripcion: document.getElementById('dashboard-gasto-descripcion').value.trim(),
                monto: document.getElementById('dashboard-gasto-monto').value
            };
            try {
                const response = await fetch('http://localhost:4000/api/gastos', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                    body: JSON.stringify(bodyData)
                });
                const data = await response.json();
                if (!response.ok) throw new Error(data.error || 'No se pudo registrar el gasto');
                cerrarGastoDashboard();
                window.location.reload();
            } catch (error) {
                errorDiv.textContent = error.message;
                errorDiv.classList.remove('hidden');
            }
        });
    }

    // --- MODAL: NUEVO RESIDENTE ---
    const btnResidente = document.getElementById('btn-open-residente');
    const formResidente = document.getElementById('residente-form');
    const inputTelefono = document.getElementById('res-telefono');

    // Formatear teléfono
    if (inputTelefono) {
        inputTelefono.addEventListener('input', (e) => {
            let valor = e.target.value.replace(/\D/g, '');
            if (valor.length > 4) {
                valor = valor.substring(0, 4) + '-' + valor.substring(4, 8);
            }
            e.target.value = valor;
        });
    }

    if (btnResidente) {
        btnResidente.addEventListener('click', () => {
            toggleModalDash('residente-modal', true);
            if (formResidente) formResidente.reset();

            const fechaHoy = new Date();
            document.getElementById('res-mes-inicio').value = fechaHoy.getMonth() + 1;
            document.getElementById('res-anio-inicio').value = fechaHoy.getFullYear();
        });

        const closeRes = document.getElementById('close-residente-modal');
        const cancelRes = document.getElementById('cancel-residente-btn');
        if (closeRes) closeRes.addEventListener('click', () => toggleModalDash('residente-modal', false));
        if (cancelRes) cancelRes.addEventListener('click', () => toggleModalDash('residente-modal', false));
    }

    if (formResidente) {
        formResidente.addEventListener('submit', async (e) => {
            e.preventDefault();
            const errorDiv = document.getElementById('residente-error');
            if (errorDiv) errorDiv.classList.add('hidden');

            const tipoDir = document.getElementById('res-tipo-dir').value;
            const numDir = document.getElementById('res-num-dir').value;
            const direccionCompleta = `${tipoDir} ${numDir}`;

            const bodyData = {
                nombres: document.getElementById('res-nombres').value,
                apellidos: document.getElementById('res-apellidos').value,
                telefono: document.getElementById('res-telefono').value,
                direccion: direccionCompleta,
                mes_inicio: parseInt(document.getElementById('res-mes-inicio').value),
                anio_inicio: parseInt(document.getElementById('res-anio-inicio').value)
            };

            try {
                const token = localStorage.getItem('token');
                const response = await fetch('http://localhost:4000/api/abonados', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                    body: JSON.stringify(bodyData)
                });
                const data = await response.json();

                if (response.ok) {
                    alert('Residente registrado con éxito');
                    toggleModalDash('residente-modal', false);
                    window.location.reload();
                } else {
                    throw new Error(data.error || 'Error al registrar residente');
                }
            } catch (error) {
                if (errorDiv) {
                    errorDiv.textContent = error.message;
                    errorDiv.classList.remove('hidden');
                }
            }
        });
    }
});