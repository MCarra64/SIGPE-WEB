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
    const globalRecaudado = document.getElementById('global-recaudado');
    const globalGastado = document.getElementById('global-gastado');
    const globalSaldo = document.getElementById('global-saldo');
    const kpiTotal = document.getElementById('kpi-total');
    const kpiEjecutado = document.getElementById('kpi-ejecutado');
    const barraEjecutado = document.getElementById('barra-ejecutado');
    const textoEjecutado = document.getElementById('texto-ejecutado');
    const anioIngresos = document.getElementById('anio-ingresos');
    const anioGastos = document.getElementById('anio-gastos');
    const mensajeRentabilidad = document.getElementById('mensaje-rentabilidad');
    const listaCategorias = document.getElementById('lista-categorias-presupuesto');

    let presupuestosGlobales = [];
    let categoriasGlobales = [];
    const formatoLempiras = valor => `L ${Number(valor || 0).toLocaleString('es-HN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

    const cargarDatos = async () => {
        try {
            const [resPres, resCat, resAnios] = await Promise.all([
                fetch('http://localhost:4000/api/presupuestos', { headers: { 'Authorization': `Bearer ${token}` } }),
                fetch('http://localhost:4000/api/gastos/categorias', { headers: { 'Authorization': `Bearer ${token}` } }),
                fetch('http://localhost:4000/api/presupuestos/anios', { headers: { 'Authorization': `Bearer ${token}` } })
            ]);
            if (!resPres.ok || !resAnios.ok) throw new Error('No se pudieron cargar los años o presupuestos.');
            presupuestosGlobales = await resPres.json();
            if (resCat.ok) categoriasGlobales = await resCat.json();
            const anios = await resAnios.json();

            if (anios.length) {
                selectAnio.innerHTML = anios.map(anio => `<option value="${anio}">Año Fiscal ${anio}</option>`).join('');
                selectAnio.value = String(anios[0]);
                await mostrarResumen(Number(anios[0]));
            } else {
                selectAnio.innerHTML = '<option value="">Sin actividad registrada</option>';
                await mostrarResumen(new Date().getFullYear());
            }
            selectAnio.addEventListener('change', e => mostrarResumen(Number(e.target.value)));
        } catch (error) {
            console.error('Error cargando datos:', error);
        }
    };

    const mostrarResumen = async anio => {
        try {
            const response = await fetch(`http://localhost:4000/api/presupuestos/resumen/${anio}`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (!response.ok) throw new Error('No se pudo cargar el resumen del año.');
            const data = await response.json();

            // Recaudado y gastado son del año seleccionado; saldo disponible es histórico.
            globalRecaudado.textContent = formatoLempiras(data.tesoreria_global.recaudado);
            globalGastado.textContent = formatoLempiras(data.tesoreria_global.gastado);
            globalSaldo.textContent = formatoLempiras(data.tesoreria_global.saldo);

            const ingresos = Number(data.resumen_anual.ingresos_reales || 0);
            const gastos = Number(data.resumen_anual.gastos_reales || 0);
            const diferencia = ingresos - gastos;
            anioIngresos.textContent = formatoLempiras(ingresos);
            anioGastos.textContent = formatoLempiras(gastos);

            if (diferencia > 0) {
                mensajeRentabilidad.className = 'mt-2 rounded-lg p-3 text-sm font-semibold bg-secondary-container/40 text-secondary';
                mensajeRentabilidad.innerHTML = `<span class="block text-xs uppercase tracking-wide">Superávit del año</span><span class="block text-xl mt-1">${formatoLempiras(diferencia)}</span><span class="block text-xs font-normal mt-1">Los ingresos superaron a los gastos.</span>`;
            } else if (diferencia < 0) {
                mensajeRentabilidad.className = 'mt-2 rounded-lg p-3 text-sm font-semibold bg-error-container/40 text-error';
                mensajeRentabilidad.innerHTML = `<span class="block text-xs uppercase tracking-wide">Déficit del año</span><span class="block text-xl mt-1">${formatoLempiras(Math.abs(diferencia))}</span><span class="block text-xs font-normal mt-1">Los gastos superaron a los ingresos.</span>`;
            } else {
                mensajeRentabilidad.className = 'mt-2 rounded-lg p-3 text-sm font-semibold bg-surface-container-high text-on-surface';
                mensajeRentabilidad.innerHTML = '<span class="block text-xs uppercase tracking-wide">Balance equilibrado</span><span class="block text-xl mt-1">L 0.00</span><span class="block text-xs font-normal mt-1">Los ingresos y gastos son iguales.</span>';
            }

            const presupuesto = presupuestosGlobales.find(p => Number(p.anio) === Number(anio));
            if (presupuesto) {
                await mostrarPresupuesto(presupuesto.id_presupuesto);
            } else {
                kpiTotal.textContent = 'Sin presupuesto';
                kpiEjecutado.textContent = formatoLempiras(0);
                barraEjecutado.style.width = '0%';
                textoEjecutado.textContent = 'No planificado';
                listaCategorias.innerHTML = '<p class="text-center py-4 text-on-surface-variant">No hay presupuesto planificado para este año. Se muestran los datos financieros disponibles del período.</p>';
            }
        } catch (error) {
            console.error('Error mostrando resumen:', error);
        }
    };

    const mostrarPresupuesto = async id => {
        try {
            const response = await fetch(`http://localhost:4000/api/presupuestos/${id}`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (!response.ok) throw new Error('No se pudo cargar el presupuesto.');
            const data = await response.json();
            const total = Number(data.monto_total || 0);
            const detalles = data.detalles || [];
            const ejecutado = detalles.reduce((sum, item) => sum + Number(item.gasto_real || 0), 0);
            const porcentaje = total > 0 ? ejecutado / total * 100 : 0;

            kpiTotal.textContent = formatoLempiras(total);
            kpiEjecutado.textContent = formatoLempiras(ejecutado);
            barraEjecutado.style.width = `${Math.min(porcentaje, 100)}%`;
            barraEjecutado.className = porcentaje > 100
                ? 'bg-error h-3 rounded-full transition-all duration-500'
                : 'bg-tertiary-container h-3 rounded-full transition-all duration-500';
            textoEjecutado.textContent = `${porcentaje.toFixed(0)}% Ejecutado`;
            renderizarCategorias(detalles);
        } catch (error) {
            console.error('Error mostrando presupuesto:', error);
        }
    };

    const renderizarCategorias = detalles => {
        listaCategorias.innerHTML = '';
        if (!detalles.length) {
            listaCategorias.innerHTML = '<div class="text-center py-8 text-on-surface-variant"><span class="material-symbols-outlined text-4xl mb-2 opacity-50">inbox</span><p>No hay asignaciones en este presupuesto.</p></div>';
            return;
        }

        const getIcono = nombre => {
            const n = nombre.toLowerCase();
            if (n.includes('mantenimiento') || n.includes('reparacion')) return { icon: 'plumbing', color: 'text-primary' };
            if (n.includes('energ') || n.includes('luz')) return { icon: 'bolt', color: 'text-tertiary' };
            if (n.includes('admin') || n.includes('personal')) return { icon: 'admin_panel_settings', color: 'text-secondary' };
            return { icon: 'category', color: 'text-outline' };
        };

        detalles.forEach(det => {
            const asignado = Number(det.monto_asignado || 0);
            const gastado = Number(det.gasto_real || 0);
            const porcentaje = asignado > 0 ? gastado / asignado * 100 : (gastado > 0 ? 100 : 0);
            const gastos = Array.isArray(det.gastos) ? det.gastos : [];
            const estilo = getIcono(det.categoria);
            const segmentos = gastos.map(gasto => {
                const monto = Number(gasto.monto || 0);
                const ancho = gastado > 0 ? monto / gastado * 100 : 0;
                const nombre = String(gasto.titular || gasto.descripcion || 'Gasto sin descripción');
                const fecha = gasto.fecha ? new Date(gasto.fecha).toLocaleDateString('es-HN') : 'Fecha no disponible';
                const title = `${nombre} | ${fecha} | ${formatoLempiras(monto)}`;
                const seguro = title.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
                return `<div class="h-3 ${porcentaje > 100 ? 'bg-error' : 'bg-primary'} border-r border-white/70" style="width:${ancho}%" title="${seguro}"></div>`;
            }).join('');

            const filas = gastos.length ? `<div class="mt-3 space-y-1.5">${gastos.map(gasto => {
                const nombre = gasto.titular || gasto.descripcion || 'Gasto sin descripción';
                const fecha = gasto.fecha ? new Date(gasto.fecha).toLocaleDateString('es-HN') : 'Fecha no disponible';
                return `<div class="flex justify-between items-start gap-3 text-xs text-on-surface-variant"><span class="min-w-0"><span class="font-medium text-on-surface">${nombre}</span><span class="ml-2">${fecha}</span></span><span class="font-semibold whitespace-nowrap">${formatoLempiras(gasto.monto)}</span></div>`;
            }).join('')}</div>` : '<p class="mt-2 text-xs text-on-surface-variant">Todavía no hay gastos registrados en esta categoría.</p>';

            listaCategorias.insertAdjacentHTML('beforeend', `
                <div class="rounded-lg border border-outline-variant/40 p-4">
                    <div class="flex flex-col sm:flex-row sm:justify-between sm:items-end gap-1 mb-3">
                        <h4 class="font-body-lg text-base sm:text-body-lg text-on-surface font-semibold flex items-center gap-2"><span class="material-symbols-outlined ${estilo.color} text-[22px]">${estilo.icon}</span>${det.categoria}</h4>
                        <div class="text-left sm:text-right"><span class="font-body-md text-body-md font-semibold ${porcentaje > 100 ? 'text-error' : 'text-on-surface'} tabular-nums">${formatoLempiras(gastado)}</span><span class="font-body-sm text-body-sm text-on-surface-variant tabular-nums sm:block">/ ${formatoLempiras(asignado)}</span></div>
                    </div>
                    <div class="w-full bg-surface-variant rounded-full h-3 overflow-hidden" role="img" aria-label="Ejecución presupuestaria de ${det.categoria}">
                        <div class="h-3 flex overflow-hidden rounded-full" style="width:${Math.min(porcentaje, 100)}%">${segmentos}</div>
                    </div>
                    <div class="flex justify-between items-center mt-2 flex-wrap gap-1"><span>${porcentaje > 100 ? '<span class="font-label-sm text-label-sm text-error bg-error-container px-2 py-0.5 rounded">Presupuesto excedido</span>' : ''}</span><span class="font-label-sm text-label-sm text-on-surface-variant">${porcentaje.toFixed(0)}% Ejecutado</span></div>
                    ${filas}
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