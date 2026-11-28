// js/dashboard.js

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

        // Renderizar Actividades Recientes
        const listaActividades = document.getElementById('lista-actividades');
        if (listaActividades) {
            listaActividades.innerHTML = '';
            if (data.actividades.length === 0) {
                listaActividades.innerHTML = '<p class="text-sm text-on-surface-variant text-center py-4">No hay pagos recientes.</p>';
            } else {
                data.actividades.forEach(act => {
                    const fecha = new Date(act.fecha_pago).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
                    const itemHTML = `
                        <div class="flex gap-4 items-start pb-4 border-b border-outline-variant/30 last:border-0">
                            <div class="w-10 h-10 rounded-full bg-secondary-container/30 text-secondary flex items-center justify-center shrink-0">
                                <span class="material-symbols-outlined text-[20px]">payments</span>
                            </div>
                            <div class="min-w-0 flex-1">
                                <p class="font-body-md text-on-surface font-medium truncate">Pago recibido - ${act.numero_cuenta}</p>
                                <p class="font-body-sm text-on-surface-variant truncate">${act.nombre_abonado} (Recibo: ${act.numero_recibo})</p>
                                <p class="text-xs text-outline mt-1">${fecha}</p>
                            </div>
                            <div class="ml-2 font-medium text-secondary whitespace-nowrap text-sm md:text-base">
                                +L ${Number(act.monto_pagado).toFixed(2)}
                            </div>
                        </div>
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