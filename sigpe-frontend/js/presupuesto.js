// js/presupuesto.js

const toggleModalPresupuesto = (modalId, show) => {
    const modal = document.getElementById(modalId);
    if (!modal) return;
    if (show) { modal.classList.remove('hidden'); modal.classList.add('flex'); }
    else { modal.classList.add('hidden'); modal.classList.remove('flex'); }
};

document.addEventListener('DOMContentLoaded', async () => {
    const token = localStorage.getItem('token');
    const selectAnio = document.getElementById('select-anio-presupuesto');
    
    // KPIs Globales
    const globalRecaudado = document.getElementById('global-recaudado');
    const globalGastado = document.getElementById('global-gastado');
    const globalSaldo = document.getElementById('global-saldo');

    // KPIs del Año
    const kpiTotal = document.getElementById('kpi-total');
    const kpiEjecutado = document.getElementById('kpi-ejecutado');
    const barraEjecutado = document.getElementById('barra-ejecutado');
    const textoEjecutado = document.getElementById('texto-ejecutado');
    const anioIngresos = document.getElementById('anio-ingresos');
    const anioGastos = document.getElementById('anio-gastos');
    const mensajeRentabilidad = document.getElementById('mensaje-rentabilidad');
    const timelineContainer = document.getElementById('timeline-container');
    const listaCategorias = document.getElementById('lista-categorias-presupuesto');

    let presupuestosGlobales = [];
    let categoriasGlobales = [];

    // --- 1. CARGAR DATOS GLOBALES ---
    const cargarDatos = async () => {
        try {
            const resPres = await fetch('http://localhost:4000/api/presupuestos', {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            presupuestosGlobales = await resPres.json();

            const resCat = await fetch('http://localhost:4000/api/gastos/categorias', { headers: { 'Authorization': `Bearer ${token}` } });
            if(resCat.ok) categoriasGlobales = await resCat.json();

            if (presupuestosGlobales.length > 0) {
                selectAnio.innerHTML = presupuestosGlobales.map(p => `<option value="${p.anio}">Año Fiscal ${p.anio}</option>`).join('');
                mostrarResumen(parseInt(presupuestosGlobales[0].anio));
                
                selectAnio.addEventListener('change', (e) => {
                    mostrarResumen(parseInt(e.target.value));
                });
            } else {
                selectAnio.innerHTML = '<option value="">Sin presupuestos</option>';
                // Cargar al menos el resumen global del año actual
                mostrarResumen(new Date().getFullYear());
            }

        } catch (error) {
            console.error("Error cargando datos:", error);
        }
    };

    // --- 2. MOSTRAR RESUMEN (GLOBAL Y ANUAL) ---
    const mostrarResumen = async (anio) => {
        try {
            // 1. Fetch del resumen global y anual
            const resResumen = await fetch(`http://localhost:4000/api/presupuestos/resumen/${anio}`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const resumenData = await resResumen.json();

            // 2. Actualizar KPIs Globales
            globalRecaudado.textContent = `L ${resumenData.tesoreria_global.recaudado.toFixed(2)}`;
            globalGastado.textContent = `L ${resumenData.tesoreria_global.gastado.toFixed(2)}`;
            globalSaldo.textContent = `L ${resumenData.tesoreria_global.saldo.toFixed(2)}`;

            // 3. Calcular Gastos Anuales (sumando los meses)
            let gastosAnuales = 0;
            resumenData.resumen_anual.gastos_por_mes.forEach(m => gastosAnuales += Number(m.total));
            
            anioIngresos.textContent = `L ${resumenData.resumen_anual.ingresos_reales.toFixed(2)}`;
            anioGastos.textContent = `L ${gastosAnuales.toFixed(2)}`;

            // 4. Mensaje de Rentabilidad
            if (resumenData.resumen_anual.ingresos_reales > gastosAnuales) {
                mensajeRentabilidad.className = 'mt-4 p-2 rounded-lg text-center text-sm font-medium bg-secondary-container/40 text-secondary';
                mensajeRentabilidad.innerHTML = `✅ Año Rentable (Superávit de L ${(resumenData.resumen_anual.ingresos_reales - gastosAnuales).toFixed(2)})`;
            } else if (resumenData.resumen_anual.ingresos_reales < gastosAnuales) {
                mensajeRentabilidad.className = 'mt-4 p-2 rounded-lg text-center text-sm font-medium bg-error-container/40 text-error';
                mensajeRentabilidad.innerHTML = `⚠️ Año con Déficit (Faltó L ${(gastosAnuales - resumenData.resumen_anual.ingresos_reales).toFixed(2)})`;
            } else {
                mensajeRentabilidad.className = 'mt-4 p-2 rounded-lg text-center text-sm font-medium bg-surface-container-high text-on-surface';
                mensajeRentabilidad.innerHTML = `⚖️ Año Equilibrado (Ingresos = Gastos)`;
            }

            // 5. Renderizar Línea de Tiempo
            renderizarTimeline(anio, resumenData.resumen_anual.gastos_por_mes, gastosAnuales);

            // 6. Cargar el Presupuesto de ese año específico (si existe)
            const presupuestoDelAnio = presupuestosGlobales.find(p => p.anio === anio);
            if (presupuestoDelAnio) {
                mostrarPresupuesto(presupuestoDelAnio.id_presupuesto);
            } else {
                kpiTotal.textContent = 'Sin presupuesto';
                kpiEjecutado.textContent = 'L 0.00';
                barraEjecutado.style.width = '0%';
                textoEjecutado.textContent = 'No planificado';
                listaCategorias.innerHTML = '<p class="text-center py-4 text-on-surface-variant">No hay presupuesto planificado para este año.</p>';
            }

        } catch (error) {
            console.error("Error mostrando resumen:", error);
        }
    };

    // --- 3. RENDERIZAR TIMELINE ---
    const renderizarTimeline = (anio, gastosPorMes, totalAnual) => {
        timelineContainer.innerHTML = '';
        const mesesNombres = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
        
        // Crear 12 bloques para los meses
        for (let i = 1; i <= 12; i++) {
            const mesData = gastosPorMes.find(g => g.mes === i) || { total: 0, cantidad: 0 };
            const porcentaje = totalAnual > 0 ? (Number(mesData.total) / totalAnual) * 100 : 0;
            
            // Color más intenso si el gasto es mayor
            let colorBg = 'bg-surface-container-high';
            if (porcentaje > 0) colorBg = 'bg-error/20 hover:bg-error/40';
            if (porcentaje > 20) colorBg = 'bg-error/50 hover:bg-error/70';
            if (porcentaje > 50) colorBg = 'bg-error/80 hover:bg-error text-white';

            const divMes = document.createElement('div');
            divMes.className = `flex-1 relative flex items-center justify-center cursor-pointer transition-all duration-300 border-r border-white/20 last:border-0 group ${colorBg}`;
            divMes.title = `${mesesNombres[i-1]}: L ${Number(mesData.total).toFixed(2)} (${mesData.cantidad} gastos)`;
            
            // Si hay gastos, hacerlo clickeable
            if (mesData.cantidad > 0) {
                divMes.onclick = () => {
                    // Redirigir a gastos.html con filtro de año y mes
                    window.location.href = `gastos.html?anio=${anio}&mes=${i}`;
                };
            }

            divMes.innerHTML = `
                <span class="text-[10px] sm:text-xs font-medium ${porcentaje > 50 ? 'text-white' : 'text-on-surface-variant'} group-hover:scale-110 transition-transform">${mesesNombres[i-1]}</span>
                <!-- Tooltip -->
                <div class="absolute bottom-full mb-2 hidden group-hover:block bg-inverse-surface text-inverse-on-surface text-xs py-1 px-2 rounded whitespace-nowrap z-50 pointer-events-none">
                    L ${Number(mesData.total).toFixed(2)} (${mesData.cantidad} gastos)
                </div>
            `;
            timelineContainer.appendChild(divMes);
        }
    };

    // --- 4. MOSTRAR PRESUPUESTO ESPECÍFICO (Categorías) ---
    const mostrarPresupuesto = async (idPresupuesto) => {
        try {
            const res = await fetch(`http://localhost:4000/api/presupuestos/${idPresupuesto}`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const data = await res.json();

            const total = Number(data.monto_total);
            let ejecutado = 0;
            if (data.detalles) data.detalles.forEach(d => ejecutado += Number(d.gasto_real));

            kpiTotal.textContent = `L ${total.toFixed(2)}`;
            kpiEjecutado.textContent = `L ${ejecutado.toFixed(2)}`;

            const porcEjecutado = total > 0 ? (ejecutado / total) * 100 : 0;
            barraEjecutado.style.width = `${Math.min(porcEjecutado, 100)}%`;
            barraEjecutado.className = porcEjecutado > 100 ? 'bg-error h-3 rounded-full transition-all duration-500' : 'bg-tertiary-container h-3 rounded-full transition-all duration-500';
            textoEjecutado.textContent = `${porcEjecutado.toFixed(0)}% Ejecutado`;

            renderizarCategorias(data.detalles || []);

        } catch (error) {
            console.error("Error mostrando presupuesto:", error);
        }
    };

    const renderizarCategorias = (detalles) => {
        listaCategorias.innerHTML = '';
        if (detalles.length === 0) {
            listaCategorias.innerHTML = `<div class="text-center py-8 text-on-surface-variant"><span class="material-symbols-outlined text-4xl mb-2 opacity-50">inbox</span><p>No hay asignaciones en este presupuesto.</p></div>`;
            return;
        }

        const getIcono = (nombre) => {
            const n = nombre.toLowerCase();
            if (n.includes('mantenimiento') || n.includes('reparacion')) return { icon: 'plumbing', color: 'text-primary', bg: 'bg-primary' };
            if (n.includes('energ') || n.includes('luz')) return { icon: 'bolt', color: 'text-tertiary', bg: 'bg-tertiary' };
            if (n.includes('admin') || n.includes('personal')) return { icon: 'admin_panel_settings', color: 'text-secondary', bg: 'bg-secondary' };
            return { icon: 'category', color: 'text-outline', bg: 'bg-outline' };
        };

        detalles.forEach(det => {
            const presupuestado = Number(det.monto_asignado);
            const gastado = Number(det.gasto_real);
            const porcentaje = presupuestado > 0 ? (gastado / presupuestado) * 100 : 0;
            const estilos = getIcono(det.categoria);

            listaCategorias.insertAdjacentHTML('beforeend', `
                <div>
                    <div class="flex flex-col sm:flex-row sm:justify-between sm:items-end gap-1 sm:gap-0 mb-2">
                        <div>
                            <h4 class="font-body-lg text-base sm:text-body-lg text-on-surface font-semibold flex items-center gap-2">
                                <span class="material-symbols-outlined ${estilos.color} text-[20px] sm:text-[24px]">${estilos.icon}</span>
                                ${det.categoria}
                            </h4>
                        </div>
                        <div class="text-left sm:text-right mt-1 sm:mt-0 flex sm:block items-baseline gap-1">
                            <span class="font-body-md text-body-md font-semibold ${porcentaje > 100 ? 'text-error' : 'text-on-surface'} tabular-nums">L ${gastado.toFixed(2)}</span>
                            <span class="font-body-sm text-body-sm text-on-surface-variant tabular-nums sm:block">/ L ${presupuestado.toFixed(2)}</span>
                        </div>
                    </div>
                    <div class="w-full bg-surface-variant rounded-full h-3">
                        <div class="${estilos.bg} h-3 rounded-full transition-all duration-500" style="width: ${Math.min(porcentaje, 100)}%"></div>
                    </div>
                    <div class="flex justify-between items-center mt-2 flex-wrap gap-1">
                        <div>
                            ${porcentaje > 100 ? '<span class="font-label-sm text-label-sm text-error bg-error-container px-2 py-0.5 rounded">Presupuesto excedido</span>' : ''}
                        </div>
                        <span class="font-label-sm text-label-sm text-on-surface-variant">${porcentaje.toFixed(0)}% Ejecutado</span>
                    </div>
                </div>
            `);
        });
    };

    // --- 5. MODAL: NUEVO PRESUPUESTO ---
    const btnOpen = document.getElementById('btn-open-presupuesto');
    const formPres = document.getElementById('presupuesto-form');
    const listaAsignaciones = document.getElementById('lista-asignaciones');
    const inputMontoTotal = document.getElementById('pres-monto-total');
    const inputAnio = document.getElementById('pres-anio');

    const recalcularTotal = () => {
        let total = 0;
        listaAsignaciones.querySelectorAll('.input-monto-cat').forEach(input => total += Number(input.value) || 0);
        inputMontoTotal.value = total.toFixed(2);
    };

    const agregarFilaAsignacion = () => {
        const opciones = categoriasGlobales.map(c => `<option value="${c.id_categoria_gasto}">${c.nombre}</option>`).join('');
        const row = document.createElement('div');
        row.className = 'flex gap-2 items-center bg-surface-container-low p-2 rounded-lg';
        row.innerHTML = `
            <select class="select-categoria w-full bg-surface border border-outline-variant rounded-lg py-1.5 px-3 text-sm focus:ring-2">
                <option value="">Seleccione Categoría...</option>
                ${opciones}
            </select>
            <input type="number" step="0.01" placeholder="Monto (L)" class="input-monto-cat w-32 bg-surface border border-outline-variant rounded-lg py-1.5 px-3 text-sm focus:ring-2">
            <button type="button" class="btn-remove-cat p-1.5 text-error hover:bg-error-container/30 rounded-lg"><span class="material-symbols-outlined text-[18px]">delete</span></button>
        `;
        listaAsignaciones.appendChild(row);
        row.querySelector('.input-monto-cat').addEventListener('input', recalcularTotal);
        row.querySelector('.btn-remove-cat').addEventListener('click', () => { row.remove(); recalcularTotal(); });
    };

    if (btnOpen) {
        btnOpen.addEventListener('click', () => {
            listaAsignaciones.innerHTML = '';
            formPres.reset();
            document.getElementById('presupuesto-error').classList.add('hidden');
            inputAnio.value = new Date().getFullYear();
            inputMontoTotal.value = '0.00';
            toggleModalPresupuesto('presupuesto-modal', true);
            agregarFilaAsignacion();
        });
        document.getElementById('close-presupuesto-modal').addEventListener('click', () => toggleModalPresupuesto('presupuesto-modal', false));
        document.getElementById('cancel-presupuesto-btn').addEventListener('click', () => toggleModalPresupuesto('presupuesto-modal', false));
        document.getElementById('btn-add-categoria').addEventListener('click', agregarFilaAsignacion);
    }

    if (formPres) {
        formPres.addEventListener('submit', async (e) => {
            e.preventDefault();
            const errorDiv = document.getElementById('presupuesto-error');
            errorDiv.classList.add('hidden');
            const detalles = [];
            
            for (let row of listaAsignaciones.querySelectorAll('.flex')) {
                const cat = row.querySelector('.select-categoria').value;
                const monto = row.querySelector('.input-monto-cat').value;
                if (!cat || !monto || monto <= 0) {
                    errorDiv.textContent = 'Debe seleccionar una categoría y un monto válido.';
                    errorDiv.classList.remove('hidden');
                    return;
                }
                detalles.push({ id_categoria_gasto: cat, monto_asignado: Number(monto) });
            }

            const bodyData = {
                anio: parseInt(inputAnio.value),
                descripcion: document.getElementById('pres-desc').value,
                monto_total: Number(inputMontoTotal.value),
                detalles: detalles
            };

            try {
                const res = await fetch('http://localhost:4000/api/presupuestos', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                    body: JSON.stringify(bodyData)
                });
                const data = await res.json();
                if (res.ok) {
                    alert('Presupuesto creado con éxito');
                    toggleModalPresupuesto('presupuesto-modal', false);
                    cargarDatos();
                } else {
                    throw new Error(data.error || 'Error al guardar');
                }
            } catch (error) {
                errorDiv.textContent = error.message;
                errorDiv.classList.remove('hidden');
            }
        });
    }

    cargarDatos();
});