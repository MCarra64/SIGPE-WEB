// js/presupuesto.js

const toggleModalPresupuesto = (modalId, show) => {
    const modal = document.getElementById(modalId);
    if (!modal) return;
    if (show) { modal.classList.remove('hidden'); modal.classList.add('flex'); }
    else { modal.classList.add('hidden'); modal.classList.remove('flex'); }
};

document.addEventListener('DOMContentLoaded', async () => {
    const token = localStorage.getItem('token');
    const usuarioActual = JSON.parse(localStorage.getItem('usuario') || '{}');
    const esAdministrador = Number(usuarioActual.id_rol) === 1;
    const selectAnio = document.getElementById('select-anio-presupuesto');
    const globalRecaudado = document.getElementById('global-recaudado');
    const globalGastado = document.getElementById('global-gastado');
    const globalSaldo = document.getElementById('global-saldo');
    const kpiTotal = document.getElementById('kpi-total');
    const kpiEjecutado = document.getElementById('kpi-ejecutado');
    const barraEjecutado = document.getElementById('barra-ejecutado');
    const textoEjecutado = document.getElementById('texto-ejecutado');
    const listaCategorias = document.getElementById('lista-categorias-presupuesto');
    const btnAddDetalle = document.getElementById('btn-add-detalle-presupuesto');
    let presupuestoSeleccionadoId = null;
    let detallesPresupuestoActuales = [];

    let presupuestosGlobales = [];
    let categoriasGlobales = [];
    const formatoLempiras = valor => `L ${Number(valor || 0).toLocaleString('es-HN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

    // Los roles 2, 3 y 4 consultan la planificación sin poder modificarla.
    if (!esAdministrador && btnAddDetalle) {
        btnAddDetalle.disabled = true;
        btnAddDetalle.title = 'Solo el Administrador puede modificar las categorías';
        btnAddDetalle.classList.add('opacity-60', 'cursor-not-allowed');
        btnAddDetalle.innerHTML = '<span class="material-symbols-outlined text-[18px]">lock</span> Solo lectura';
    }
    const btnDeletePresupuesto = document.getElementById('btn-delete-presupuesto');
    const actualizarBotonEliminarPresupuesto = anio => {
        const mostrar = esAdministrador && Boolean(presupuestoSeleccionadoId) && Number(anio) !== new Date().getFullYear();
        if (btnDeletePresupuesto) {
            btnDeletePresupuesto.hidden = !mostrar;
            btnDeletePresupuesto.classList.toggle('flex', mostrar);
        }
    };

    const actualizarBotonAgregarCategoria = (hayPresupuesto = Boolean(presupuestoSeleccionadoId)) => {
        if (!btnAddDetalle) return;
        const asignadas = new Set(detallesPresupuestoActuales.map(item => Number(item.id_categoria_gasto)));
        const quedanCategorias = categoriasGlobales.some(cat => !asignadas.has(Number(cat.id_categoria_gasto)));
        const mostrar = hayPresupuesto && quedanCategorias;
        btnAddDetalle.hidden = !mostrar;
        if (mostrar && !esAdministrador) {
            btnAddDetalle.disabled = true;
            btnAddDetalle.title = 'Solo el Administrador puede modificar las categorías';
        } else if (mostrar) {
            btnAddDetalle.disabled = false;
            btnAddDetalle.title = 'Agregar una categoría al presupuesto';
        }
    };

    const renderizarResumenPlanificacion = (detalles, hayPresupuesto = true) => {
        const estado = document.getElementById('estado-planificacion');
        const conteo = document.getElementById('conteo-categorias-planificadas');
        const barra = document.getElementById('barra-categorias-planificadas');
        const ayuda = document.getElementById('ayuda-planificacion');
        const totalCategorias = categoriasGlobales.length;
        const asignadas = detalles.length;
        const porcentaje = totalCategorias ? Math.min(asignadas / totalCategorias * 100, 100) : 0;
        conteo.textContent = hayPresupuesto ? `${asignadas} de ${totalCategorias} categorías` : `0 de ${totalCategorias} categorías`;
        barra.style.width = `${hayPresupuesto ? porcentaje : 0}%`;
        if (!hayPresupuesto) {
            estado.textContent = 'Sin planificación para este año';
            ayuda.textContent = 'Este año solo muestra movimientos financieros. La planificación se habilita al iniciar el nuevo año fiscal.';
            return;
        }
        if (asignadas === 0) {
            estado.textContent = 'Pendiente de planificación';
            ayuda.textContent = 'El año fiscal ya está preparado, pero aún no tiene categorías ni montos asignados. El presupuesto se define cuando la presidencia lo apruebe.';
        } else if (totalCategorias > 0 && asignadas >= totalCategorias) {
            estado.textContent = 'Todas las categorías asignadas';
            ayuda.textContent = 'Ya se incluyeron todas las categorías disponibles en la planificación de este año.';
        } else {
            estado.textContent = 'Planificación en curso';
            ayuda.textContent = `Faltan ${Math.max(totalCategorias - asignadas, 0)} categorías por incorporar al presupuesto.`;
        }
    };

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

            const presupuesto = presupuestosGlobales.find(p => Number(p.anio) === Number(anio));
            if (presupuesto) {
                presupuestoSeleccionadoId = Number(presupuesto.id_presupuesto);
                await mostrarPresupuesto(presupuesto.id_presupuesto);
            } else {
                presupuestoSeleccionadoId = null;
                detallesPresupuestoActuales = [];
                actualizarBotonAgregarCategoria(false);
                actualizarBotonEliminarPresupuesto(anio);
                renderizarResumenPlanificacion([], false);
                kpiTotal.textContent = 'Sin presupuesto';
                kpiEjecutado.textContent = formatoLempiras(0);
                barraEjecutado.style.width = '0%';
                textoEjecutado.textContent = 'No planificado';
                renderizarIndicadores([], 0, 0, false);
                listaCategorias.innerHTML = '<p class="text-center py-4 text-on-surface-variant">No hay presupuesto planificado para este año. Se muestran los datos financieros disponibles del período.</p>';
            }
        } catch (error) {
            console.error('Error mostrando resumen:', error);
        }
    };

    const renderizarIndicadores = (detalles, total, ejecutado, hayPresupuesto = true) => {
        const disponibleEl = document.getElementById('indicador-disponible');
        const excedidasEl = document.getElementById('indicador-excedidas');
        const gastosEl = document.getElementById('indicador-gastos');
        const sinGastoEl = document.getElementById('indicador-sin-gasto');
        const categoriaMayorEl = document.getElementById('indicador-categoria-mayor');
        const totalGastos = detalles.reduce((sum, detalle) => sum + (Array.isArray(detalle.gastos) ? detalle.gastos.length : 0), 0);
        const excedidas = detalles.filter(detalle => Number(detalle.gasto_real || 0) > Number(detalle.monto_asignado || 0));
        const sinGasto = detalles.filter(detalle => Number(detalle.gasto_real || 0) === 0);
        const categoriaMayor = [...detalles].sort((a, b) => Number(b.gasto_real || 0) - Number(a.gasto_real || 0))[0];

        disponibleEl.textContent = hayPresupuesto ? formatoLempiras(total - ejecutado) : 'Sin planificar';
        disponibleEl.className = hayPresupuesto
            ? `font-headline-sm text-lg font-bold mt-1 ${total - ejecutado < 0 ? 'text-error' : 'text-secondary'}`
            : 'font-headline-sm text-lg font-bold text-on-surface-variant mt-1';
        excedidasEl.textContent = hayPresupuesto ? String(excedidas.length) : '—';
        excedidasEl.className = `font-headline-sm text-lg font-bold mt-1 ${excedidas.length ? 'text-error' : 'text-on-surface'}`;
        gastosEl.textContent = hayPresupuesto ? String(totalGastos) : '—';
        sinGastoEl.textContent = hayPresupuesto ? String(sinGasto.length) : '—';
        categoriaMayorEl.textContent = hayPresupuesto && categoriaMayor && Number(categoriaMayor.gasto_real) > 0
            ? `${categoriaMayor.categoria} · ${formatoLempiras(categoriaMayor.gasto_real)}`
            : (hayPresupuesto ? 'Todavía no hay gastos' : 'No hay presupuesto para comparar');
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
            presupuestoSeleccionadoId = Number(data.id_presupuesto || id);
            detallesPresupuestoActuales = detalles;
            actualizarBotonAgregarCategoria(true);
            actualizarBotonEliminarPresupuesto(data.anio);
            renderizarResumenPlanificacion(detalles, true);
            const ejecutado = detalles.reduce((sum, item) => sum + Number(item.gasto_real || 0), 0);
            const porcentaje = total > 0 ? ejecutado / total * 100 : 0;

            kpiTotal.textContent = formatoLempiras(total);
            kpiEjecutado.textContent = formatoLempiras(ejecutado);
            barraEjecutado.style.width = `${Math.min(porcentaje, 100)}%`;
            barraEjecutado.className = porcentaje > 100
                ? 'bg-error h-3 rounded-full transition-all duration-500'
                : 'bg-tertiary-container h-3 rounded-full transition-all duration-500';
            textoEjecutado.textContent = `${porcentaje.toFixed(0)}% Ejecutado`;
            renderizarIndicadores(detalles, total, ejecutado, true);
            renderizarCategorias(detalles);
        } catch (error) {
            console.error('Error mostrando presupuesto:', error);
        }
    };

    const escaparHTML = valor => String(valor ?? '').replace(/[&<>"']/g, caracter => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[caracter]);

    const renderizarCategorias = detalles => {
        listaCategorias.innerHTML = '';
        if (!detalles.length) {
            listaCategorias.innerHTML = '<div class="text-center py-8 text-on-surface-variant"><span class="material-symbols-outlined text-4xl mb-2 opacity-50">inbox</span><p>No hay asignaciones en este presupuesto.</p></div>';
            return;
        }
        const getIcono = nombre => {
            const n = String(nombre || '').toLowerCase();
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
                const title = escaparHTML(`${nombre} | ${fecha} | ${formatoLempiras(monto)}`);
                return `<div class="h-3 ${porcentaje > 100 ? 'bg-error' : 'bg-primary'} border-r border-white/70" style="width:${ancho}%" title="${title}"></div>`;
            }).join('');
            const filas = gastos.length ? `
                <details class="mt-3 group">
                    <summary class="flex items-center justify-between gap-3 cursor-pointer list-none rounded-lg bg-surface-container-low hover:bg-surface-container-high px-3 py-2 text-xs font-semibold text-primary transition-colors">
                        <span class="flex items-center gap-2"><span class="material-symbols-outlined text-[17px] group-open:rotate-90 transition-transform">chevron_right</span>Ver ${gastos.length} ${gastos.length === 1 ? 'gasto registrado' : 'gastos registrados'}</span>
                        <span class="text-on-surface-variant font-medium">Mostrar detalle</span>
                    </summary>
                    <div class="mt-2 space-y-1.5">
                        ${gastos.map(gasto => {
                            const nombre = escaparHTML(gasto.titular || gasto.descripcion || 'Gasto sin descripción');
                            const fecha = gasto.fecha ? new Date(gasto.fecha).toLocaleDateString('es-HN') : 'Fecha no disponible';
                            const idGasto = Number(gasto.id_gasto);
                            return `<a href="gastos.html?gasto=${encodeURIComponent(idGasto)}" class="flex justify-between items-center gap-3 rounded-lg border border-transparent hover:border-primary/20 hover:bg-primary/5 px-3 py-2 text-xs text-on-surface-variant transition-colors" title="Abrir detalle del gasto en el módulo Gastos">
                                <span class="min-w-0 flex items-center gap-2"><span class="material-symbols-outlined text-[16px] text-primary">open_in_new</span><span class="min-w-0"><span class="block font-semibold text-on-surface truncate">${nombre}</span><span class="block text-on-surface-variant">${escaparHTML(fecha)}</span></span></span>
                                <span class="font-semibold whitespace-nowrap text-on-surface">${formatoLempiras(gasto.monto)}</span>
                            </a>`;
                        }).join('')}
                    </div>
                </details>` : '<p class="mt-3 text-xs text-on-surface-variant">Todavía no hay gastos registrados en esta categoría.</p>';
            listaCategorias.insertAdjacentHTML('beforeend', `
                <div class="rounded-lg border border-outline-variant/40 p-4">
                    <div class="flex flex-col sm:flex-row sm:justify-between sm:items-end gap-1 mb-3">
                        <h4 class="font-body-lg text-base sm:text-body-lg text-on-surface font-semibold flex items-center gap-2"><span class="material-symbols-outlined ${estilo.color} text-[22px]">${estilo.icon}</span>${escaparHTML(det.categoria)}</h4>
                        <div class="flex items-center justify-between sm:justify-end gap-3">
                            <div class="text-left sm:text-right"><span class="font-body-md text-body-md font-semibold ${porcentaje > 100 ? 'text-error' : 'text-on-surface'} tabular-nums">${formatoLempiras(gastado)}</span><span class="font-body-sm text-body-sm text-on-surface-variant tabular-nums sm:block">/ ${formatoLempiras(asignado)}</span></div>
                            ${esAdministrador
                                ? `<div class="flex items-center gap-1 shrink-0">
                                    <button type="button" data-action="edit" data-detalle-id="${det.id_detalle}" title="Editar asignación" class="p-2 rounded-lg text-primary hover:bg-primary/10 transition-colors"><span class="material-symbols-outlined text-[19px]">edit</span></button>
                                    <button type="button" data-action="delete" data-detalle-id="${det.id_detalle}" title="Retirar categoría del presupuesto" class="p-2 rounded-lg text-error hover:bg-error-container/40 transition-colors"><span class="material-symbols-outlined text-[19px]">delete</span></button>
                                  </div>`
                                : `<span class="inline-flex items-center gap-1 text-xs text-on-surface-variant bg-surface-container-high px-2 py-1 rounded-md" title="Permiso de solo lectura"><span class="material-symbols-outlined text-[15px]">lock</span></span>`}
                        </div>
                    </div>
                    <div class="w-full bg-surface-variant rounded-full h-3 overflow-hidden" role="img" aria-label="Ejecución presupuestaria de ${escaparHTML(det.categoria)}">
                        <div class="h-3 flex overflow-hidden rounded-full" style="width:${Math.min(porcentaje, 100)}%">${segmentos}</div>
                    </div>
                    <div class="flex justify-between items-center mt-2 flex-wrap gap-1"><span>${porcentaje > 100 ? '<span class="font-label-sm text-label-sm text-error bg-error-container px-2 py-0.5 rounded">Presupuesto excedido</span>' : ''}</span><span class="font-label-sm text-label-sm text-on-surface-variant">${porcentaje.toFixed(0)}% Ejecutado</span></div>
                    ${filas}
                </div>`);
        });
    };

    // --- Administración de categorías asignadas al presupuesto ---
    const lineaModal = document.getElementById('linea-presupuesto-modal');
    const lineaForm = document.getElementById('linea-presupuesto-form');
    const lineaCategoria = document.getElementById('linea-categoria');
    const lineaMonto = document.getElementById('linea-monto');
    const lineaError = document.getElementById('linea-presupuesto-error');

    const cerrarLineaModal = () => toggleModalPresupuesto('linea-presupuesto-modal', false);

    const abrirLineaModal = (detalle = null) => {
        if (!esAdministrador || !presupuestoSeleccionadoId) return;
        const categoriasOcupadas = new Set(
            detallesPresupuestoActuales
                .filter(item => !detalle || Number(item.id_detalle) !== Number(detalle.id_detalle))
                .map(item => Number(item.id_categoria_gasto))
        );
        const opciones = categoriasGlobales
            .filter(cat => !categoriasOcupadas.has(Number(cat.id_categoria_gasto)) ||
                (detalle && Number(cat.id_categoria_gasto) === Number(detalle.id_categoria_gasto)))
            .map(cat => `<option value="${cat.id_categoria_gasto}">${cat.nombre}</option>`)
            .join('');

        if (!opciones) {
            alert('No hay más categorías disponibles para agregar a este presupuesto.');
            return;
        }

        lineaCategoria.innerHTML = '<option value="">Seleccione una categoría...</option>' + opciones;
        lineaCategoria.value = detalle ? String(detalle.id_categoria_gasto) : '';
        lineaMonto.value = detalle ? Number(detalle.monto_asignado).toFixed(2) : '';
        lineaModal.dataset.detalleId = detalle ? String(detalle.id_detalle) : '';
        document.getElementById('linea-modal-title').textContent = detalle ? 'Editar asignación' : 'Agregar categoría';
        document.getElementById('save-linea-presupuesto').textContent = detalle ? 'Guardar cambios' : 'Agregar al presupuesto';
        lineaError.classList.add('hidden');
        toggleModalPresupuesto('linea-presupuesto-modal', true);
    };

    if (btnAddDetalle) {
        btnAddDetalle.addEventListener('click', () => {
            if (!esAdministrador) return;
            if (!presupuestoSeleccionadoId) {
                alert('Primero debes crear un presupuesto para el año seleccionado.');
                return;
            }
            abrirLineaModal();
        });
    }

    listaCategorias.addEventListener('click', async event => {
        const button = event.target.closest('[data-action][data-detalle-id]');
        if (!button || !esAdministrador) return;
        const detalle = detallesPresupuestoActuales.find(item =>
            Number(item.id_detalle) === Number(button.dataset.detalleId)
        );
        if (!detalle) return;

        if (button.dataset.action === 'edit') {
            abrirLineaModal(detalle);
            return;
        }

        if (button.dataset.action === 'delete') {
            const confirmar = confirm(`¿Retirar la categoría "${detalle.categoria}" de este presupuesto? Los gastos registrados no se eliminarán.`);
            if (!confirmar) return;
            try {
                const response = await fetch(`http://localhost:4000/api/presupuestos/${presupuestoSeleccionadoId}/detalles/${detalle.id_detalle}`, {
                    method: 'DELETE',
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                const data = await response.json();
                if (!response.ok) throw new Error(data.error || 'No se pudo retirar la categoría.');
                await actualizarPresupuestoSeleccionado();
            } catch (error) {
                alert(error.message);
            }
        }
    });

    const actualizarPresupuestoSeleccionado = async () => {
        const anioActual = Number(selectAnio.value);
        const response = await fetch('http://localhost:4000/api/presupuestos', {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        if (!response.ok) throw new Error('No se pudo actualizar la lista de presupuestos.');
        presupuestosGlobales = await response.json();
        await mostrarResumen(anioActual);
    };

    if (lineaForm) {
        lineaForm.addEventListener('submit', async event => {
            event.preventDefault();
            if (!esAdministrador || !presupuestoSeleccionadoId) return;
            lineaError.classList.add('hidden');

            const idCategoria = Number(lineaCategoria.value);
            const monto = Number(lineaMonto.value);
            if (!Number.isInteger(idCategoria) || idCategoria <= 0 || !Number.isFinite(monto) || monto <= 0) {
                lineaError.textContent = 'Selecciona una categoría y escribe un monto mayor que cero.';
                lineaError.classList.remove('hidden');
                return;
            }

            const detalleId = lineaModal.dataset.detalleId;
            const url = detalleId
                ? `http://localhost:4000/api/presupuestos/${presupuestoSeleccionadoId}/detalles/${detalleId}`
                : `http://localhost:4000/api/presupuestos/${presupuestoSeleccionadoId}/detalles`;
            try {
                const response = await fetch(url, {
                    method: detalleId ? 'PUT' : 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${token}`
                    },
                    body: JSON.stringify({ id_categoria_gasto: idCategoria, monto_asignado: monto })
                });
                const data = await response.json();
                if (!response.ok) throw new Error(data.error || 'No se pudo guardar la asignación.');
                cerrarLineaModal();
                await actualizarPresupuestoSeleccionado();
            } catch (error) {
                lineaError.textContent = error.message;
                lineaError.classList.remove('hidden');
            }
        });
    }

    document.getElementById('close-linea-modal')?.addEventListener('click', cerrarLineaModal);
    document.getElementById('cancel-linea-modal')?.addEventListener('click', cerrarLineaModal);

    // El presupuesto del año calendario se prepara automáticamente desde el backend.

    if (btnDeletePresupuesto) {
        btnDeletePresupuesto.addEventListener('click', async () => {
            if (!esAdministrador || !presupuestoSeleccionadoId) return;
            const anio = Number(selectAnio.value);
            if (anio === new Date().getFullYear()) {
                alert('El presupuesto del año en curso se genera automáticamente y no puede eliminarse.');
                return;
            }
            const confirmar = confirm(
                `¿Eliminar la planificación presupuestaria del año ${anio}? Se eliminarán sus asignaciones y montos planificados. Los pagos y gastos registrados se conservarán.`
            );
            if (!confirmar) return;
            try {
                const response = await fetch(`http://localhost:4000/api/presupuestos/${presupuestoSeleccionadoId}`, {
                    method: 'DELETE',
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                const data = await response.json();
                if (!response.ok) throw new Error(data.error || 'No se pudo eliminar el año fiscal.');
                alert('La planificación presupuestaria fue eliminada. Los movimientos financieros se conservaron.');
                const [resPres, resAnios] = await Promise.all([
                    fetch('http://localhost:4000/api/presupuestos', { headers: { 'Authorization': `Bearer ${token}` } }),
                    fetch('http://localhost:4000/api/presupuestos/anios', { headers: { 'Authorization': `Bearer ${token}` } })
                ]);
                if (!resPres.ok || !resAnios.ok) throw new Error('No se pudo actualizar la lista de años fiscales.');
                presupuestosGlobales = await resPres.json();
                const aniosDisponibles = await resAnios.json();
                selectAnio.innerHTML = aniosDisponibles.map(anio => `<option value="${anio}">Año Fiscal ${anio}</option>`).join('');
                const anioDestino = aniosDisponibles.includes(anio) ? anio : aniosDisponibles[0];
                selectAnio.value = String(anioDestino);
                await mostrarResumen(Number(anioDestino));
            } catch (error) {
                alert(error.message);
            }
        });
    }

    cargarDatos();
});