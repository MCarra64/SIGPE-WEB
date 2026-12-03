// js/residentes.js

// Función auxiliar para abrir/cerrar modales
const toggleModal = (modalId, show) => {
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

// Función para formatear el teléfono automáticamente (1234-5678)
const formatearTelefono = (input) => {
    let valor = input.value.replace(/\D/g, '');
    if (valor.length > 4) {
        valor = valor.substring(0, 4) + '-' + valor.substring(4, 8);
    }
    input.value = valor;
};

document.addEventListener('DOMContentLoaded', () => {
    const token = localStorage.getItem('token');
    const tablaBody = document.getElementById('tabla-residentes-body');
    const searchInput = document.getElementById('search-input');
    const btnMostrarInactivos = document.getElementById('btn-mostrar-inactivos');
    let mostrarInactivos = false;

    const nombresMeses = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];

    // Filtro de Periodos
    const btnDropdownPeriodo = document.getElementById('dropdown-periodo-btn');
    const menuDropdownPeriodo = document.getElementById('dropdown-periodo-menu');
    const listaPeriodosCheck = document.getElementById('lista-periodos-check');
    const btnTextPeriodo = document.getElementById('periodo-btn-text');
    const selectAnio = document.getElementById('filtro-anio-periodo');
    let periodosSeleccionados = [];
    let todosLosPeriodos = [];

    // Botones de filtro
    const btnTodos = document.getElementById('filter-todos');
    const btnPagados = document.getElementById('filter-pagados');
    const btnMora = document.getElementById('filter-mora');
    const btnPendientes = document.getElementById('filter-pendientes');

    // Controles de paginación
    const rowsPerPageSelect = document.getElementById('rows-per-page');
    const btnPrev = document.getElementById('btn-prev-page');
    const btnNext = document.getElementById('btn-next-page');
    const paginationText = document.getElementById('pagination-text');

    // Variables de estado
    let todosLosResidentes = [];
    let datosFiltrados = [];
    let filtroActual = 'todos';
    let currentPage = 1;
    let rowsPerPage = 15; // Por defecto
    let ordenResidentes = { campo: 'nombre', direccion: 1 };
    let ordenPagos = { campo: 'fecha', direccion: -1 };

    // --- LÓGICA DE PESTAÑAS DEL PERFIL ---
    const tabBtnPeriodos = document.getElementById('tab-btn-periodos');
    const tabBtnTransacciones = document.getElementById('tab-btn-transacciones');
    const tabPeriodos = document.getElementById('tab-periodos');
    const tabTransacciones = document.getElementById('tab-transacciones');

    if (tabBtnPeriodos && tabBtnTransacciones) {
        tabBtnPeriodos.addEventListener('click', () => {
            tabBtnPeriodos.className = 'px-4 py-2 font-medium text-primary border-b-2 border-primary';
            tabBtnTransacciones.className = 'px-4 py-2 font-medium text-on-surface-variant hover:text-primary';
            tabPeriodos.classList.remove('hidden');
            tabTransacciones.classList.add('hidden');
        });

        tabBtnTransacciones.addEventListener('click', () => {
            tabBtnTransacciones.className = 'px-4 py-2 font-medium text-primary border-b-2 border-primary';
            tabBtnPeriodos.className = 'px-4 py-2 font-medium text-on-surface-variant hover:text-primary';
            tabTransacciones.classList.remove('hidden');
            tabPeriodos.classList.add('hidden');
        });
    }

    // --- LÓGICA DE FILTROS Y ESTILOS ---
    const actualizarEstilosFiltros = () => {
        // Limpiamos todos los botones
        [btnTodos, btnPagados, btnMora, btnPendientes].forEach(btn => {
            if (btn) btn.classList.remove('ring-2', 'ring-primary', 'ring-offset-2', 'font-bold', 'bg-primary/10');

            // Restauramos los fondos originales
            if (btn === btnPagados) btn.classList.add('bg-secondary/10');
            if (btn === btnMora) btn.classList.add('bg-[#f9dedc]');
            if (btn === btnPendientes) btn.classList.add('bg-[#e0f2fe]');
            if (btn === btnTodos) btn.classList.add('bg-surface-container-lowest');
        });

        // Aplicamos el anillo azul al seleccionado
        if (filtroActual === 'todos' && btnTodos) btnTodos.classList.add('ring-2', 'ring-primary', 'ring-offset-2', 'font-bold', 'bg-primary/10');
        if (filtroActual === 'pagados' && btnPagados) btnPagados.classList.add('ring-2', 'ring-primary', 'ring-offset-2', 'font-bold', 'bg-primary/10');
        if (filtroActual === 'mora' && btnMora) btnMora.classList.add('ring-2', 'ring-primary', 'ring-offset-2', 'font-bold', 'bg-primary/10');
        if (filtroActual === 'pendientes' && btnPendientes) btnPendientes.classList.add('ring-2', 'ring-primary', 'ring-offset-2', 'font-bold', 'bg-primary/10');
    };


    if (btnTodos) btnTodos.addEventListener('click', () => { filtroActual = 'todos'; currentPage = 1; aplicarFiltros(); });
    if (btnPagados) btnPagados.addEventListener('click', () => { filtroActual = 'pagados'; currentPage = 1; aplicarFiltros(); });
    if (btnMora) btnMora.addEventListener('click', () => { filtroActual = 'mora'; currentPage = 1; aplicarFiltros(); });
    if (btnPendientes) btnPendientes.addEventListener('click', () => { filtroActual = 'pendientes'; currentPage = 1; aplicarFiltros(); });

    // --- CARGAR DATOS DESDE EL BACKEND ---

    const cargarPeriodosFiltro = async () => {
        try {
            const res = await fetch('http://localhost:4000/api/periodos', {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (res.ok) {
                todosLosPeriodos = await res.json();

                // 1. Extraer los años únicos (filtrando nulos por seguridad) y ordenarlos
                const aniosUnicos = [...new Set(todosLosPeriodos.map(p => p.anio).filter(a => a != null))].sort((a, b) => b - a);

                if (aniosUnicos.length > 0) {
                    // 2. Llenar el select de años
                    selectAnio.innerHTML = aniosUnicos.map(a => `<option value="${a}">${a}</option>`).join('');

                    // 3. Poblar los meses del año más reciente por defecto
                    poblarDropdownMeses(aniosUnicos[0]);
                } else {
                    selectAnio.innerHTML = '<option value="">Sin años</option>';
                }
            }
        } catch (error) {
            console.error("Error cargando periodos", error);
        }
    };

    // Función para llenar el dropdown basado en el año seleccionado
    const poblarDropdownMeses = (anio) => {
        periodosSeleccionados = [];
        actualizarTextoBotonPeriodo();

        if (!anio) {
            listaPeriodosCheck.innerHTML = '';
            return;
        }

        const periodosDelAnio = todosLosPeriodos.filter(p => p.anio == anio).sort((a, b) => a.mes - b.mes);

        listaPeriodosCheck.innerHTML = periodosDelAnio.map(p => `
            <label class="flex items-center gap-2 p-1.5 hover:bg-surface-container-low rounded cursor-pointer">
                <input type="checkbox" value="${p.id_periodo}" class="chk-periodo w-4 h-4 text-primary rounded border-outline-variant focus:ring-primary">
                <!-- 👇 Aquí usamos el nombre del mes 👇 -->
                <span class="text-sm text-on-surface">${nombresMeses[p.mes - 1]}</span>
            </label>
        `).join('');

        listaPeriodosCheck.querySelectorAll('.chk-periodo').forEach(chk => {
            chk.addEventListener('change', () => {
                periodosSeleccionados = Array.from(listaPeriodosCheck.querySelectorAll('.chk-periodo:checked')).map(c => parseInt(c.value));
                actualizarTextoBotonPeriodo();
                aplicarFiltros();
            });
        });
    };

    const actualizarTextoBotonPeriodo = () => {
        if (periodosSeleccionados.length === 0) {
            btnTextPeriodo.textContent = "Todos los periodos";
        } else if (periodosSeleccionados.length === 1) {
            const p = todosLosPeriodos.find(x => x.id_periodo === periodosSeleccionados[0]);
            if (p) {
                // 👇 Mostramos el nombre del mes específico 👇
                btnTextPeriodo.textContent = nombresMeses[p.mes - 1];
            }
        } else {
            btnTextPeriodo.textContent = `${periodosSeleccionados.length} periodos seleccionados`;
        }
    };

    // Control de apertura/cierre del dropdown de meses
    if (btnDropdownPeriodo) {
        btnDropdownPeriodo.addEventListener('click', (e) => {
            e.stopPropagation();
            menuDropdownPeriodo.classList.toggle('hidden');
        });
        document.addEventListener('click', (e) => {
            if (!menuDropdownPeriodo.contains(e.target) && !btnDropdownPeriodo.contains(e.target)) {
                menuDropdownPeriodo.classList.add('hidden');
            }
        });
    }

    // Evento: Cuando el usuario cambia el año en el select
    if (selectAnio) {
        selectAnio.addEventListener('change', (e) => {
            poblarDropdownMeses(e.target.value);
            aplicarFiltros();
        });
    }

    // Evento: Cuando el usuario cambia el año en el select
    if (selectAnio) {
        selectAnio.addEventListener('change', (e) => {
            // Limpiamos las selecciones anteriores porque cambiamos de año
            periodosSeleccionados = [];
            actualizarTextoBotonPeriodo();

            // Repoblamos el dropdown de meses con el nuevo año
            poblarDropdownMeses(e.target.value);

            // Aplicamos filtros (esto quitará el filtro de periodos al estar vacío)
            aplicarFiltros();
        });
    }

    // Control de apertura/cierre del dropdown de meses
    if (btnDropdownPeriodo) {
        btnDropdownPeriodo.addEventListener('click', (e) => {
            e.stopPropagation();
            menuDropdownPeriodo.classList.toggle('hidden');
        });
        document.addEventListener('click', (e) => {
            if (!menuDropdownPeriodo.contains(e.target) && !btnDropdownPeriodo.contains(e.target)) {
                menuDropdownPeriodo.classList.add('hidden');
            }
        });
    }

    // Control del Dropdown
    if (btnDropdownPeriodo) {
        btnDropdownPeriodo.addEventListener('click', (e) => {
            e.stopPropagation();
            menuDropdownPeriodo.classList.toggle('hidden');
        });
        document.addEventListener('click', (e) => {
            if (!menuDropdownPeriodo.contains(e.target) && !btnDropdownPeriodo.contains(e.target)) {
                menuDropdownPeriodo.classList.add('hidden');
            }
        });
    }

    const cargarResidentes = async () => {
        try {
            const res = await fetch('http://localhost:4000/api/abonados/tabla', {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (!res.ok) throw new Error('Error al cargar residentes');

            todosLosResidentes = await res.json();
            window.datosResidentesExportacion = todosLosResidentes;
            aplicarFiltros(); // Primera carga

            // 👇 LÓGICA PARA ABRIR EL PERFIL AUTOMÁTICAMENTE 👇
            const urlParams = new URLSearchParams(window.location.search);
            const perfilParam = urlParams.get('perfil');

            if (perfilParam) {
                // Como ya tenemos los datos, abrimos el perfil inmediatamente
                window.abrirPerfil(parseInt(perfilParam));
                // Limpiamos la URL para que no se vuelva a abrir si el usuario recarga la página
                window.history.replaceState({}, document.title, window.location.pathname);
            }

        } catch (error) {
            console.error(error);
            if (tablaBody) tablaBody.innerHTML = `<tr><td colspan="5" class="text-center py-4 text-error">Error al cargar datos</td></tr>`;
        }
    };

    // --- FILTRAR (Buscar en TODA la base y aplicar botones) ---
    const aplicarFiltros = () => {
        actualizarEstilosFiltros();
        const textoBusqueda = searchInput ? searchInput.value.toLowerCase().trim() : '';

        datosFiltrados = todosLosResidentes.filter(res => {
            let cumpleFiltro = true;
            const deudaTotal = Number(res.deuda_total);
            const deudaMora = Number(res.deuda_mora);

            if (filtroActual === 'pagados') cumpleFiltro = deudaTotal === 0;
            if (filtroActual === 'mora') cumpleFiltro = deudaMora > 0;
            if (filtroActual === 'pendientes') cumpleFiltro = (deudaTotal > 0 && deudaMora === 0);

            // 👇 FILTRO POR PERIODOS 👇
            let cumplePeriodo = true;
            if (periodosSeleccionados.length > 0) {
                // Convertimos la lista "1,2,3" en un array de números
                const pendientesRes = res.periodos_pendientes ? res.periodos_pendientes.split(',').map(Number) : [];
                // Si el residente tiene al menos uno de los periodos seleccionados pendientes
                cumplePeriodo = periodosSeleccionados.some(id => pendientesRes.includes(id));
            }

            const cumpleBusqueda = [
                res.nombre_completo,
                res.numero_cuenta,
                res.telefono,
                res.direccion
            ].some(valor => String(valor || '').toLowerCase().includes(textoBusqueda));

            const esInactivo = String(res.estado_abonado || res.estado || '').toLowerCase() === 'inactivo';
            const cumpleEstado = mostrarInactivos ? esInactivo : !esInactivo;
            return cumpleFiltro && cumpleBusqueda && cumplePeriodo && cumpleEstado;
        });

        datosFiltrados.sort((a, b) => {
            const campo = ordenResidentes.campo;
            let comparacion = 0;
            if (campo === 'nombre') comparacion = String(a.nombre_completo || '').localeCompare(String(b.nombre_completo || ''), 'es', { sensitivity: 'base' });
            if (campo === 'cuenta') comparacion = String(a.numero_cuenta || '').localeCompare(String(b.numero_cuenta || ''), 'es', { numeric: true, sensitivity: 'base' });
            if (campo === 'deuda') comparacion = Number(a.deuda_total || 0) - Number(b.deuda_total || 0);
            if (campo === 'ultimo_pago') comparacion = new Date(a.ultimo_pago || 0).getTime() - new Date(b.ultimo_pago || 0).getTime();
            return comparacion * ordenResidentes.direccion;
        });
        currentPage = 1;
        paginarYRenderizar();
    };

    document.querySelectorAll('[data-sort-residentes]').forEach(boton => {
        boton.addEventListener('click', () => {
            const campo = boton.dataset.sortResidentes;
            ordenResidentes = { campo, direccion: ordenResidentes.campo === campo ? -ordenResidentes.direccion : (campo === 'ultimo_pago' || campo === 'deuda' ? -1 : 1) };
            aplicarFiltros();
            document.querySelectorAll('[data-sort-residentes]').forEach(b => {
                const indicador = b.querySelector('.sort-indicator');
                if (indicador) indicador.textContent = b.dataset.sortResidentes === campo ? (ordenResidentes.direccion === 1 ? '↑' : '↓') : '↕';
            });
        });
    });

    if (searchInput) searchInput.addEventListener('input', aplicarFiltros);
    const actualizarBotonInactivos = () => {
        if (!btnMostrarInactivos) return;
        btnMostrarInactivos.innerHTML = `<span class="material-symbols-outlined text-[20px]">${mostrarInactivos ? 'visibility' : 'visibility_off'}</span>`;
        btnMostrarInactivos.title = mostrarInactivos ? 'Volver a residentes activos' : 'Mostrar solo residentes inactivos';
        btnMostrarInactivos.setAttribute('aria-label', btnMostrarInactivos.title);
        btnMostrarInactivos.setAttribute('aria-pressed', String(mostrarInactivos));
    };
    btnMostrarInactivos?.addEventListener('click', () => {
        mostrarInactivos = !mostrarInactivos;
        actualizarBotonInactivos();
        aplicarFiltros();
    });
    actualizarBotonInactivos();

    // --- PAGINACIÓN ---
    if (rowsPerPageSelect) {
        rowsPerPageSelect.addEventListener('change', (e) => {
            rowsPerPage = parseInt(e.target.value);
            currentPage = 1;
            paginarYRenderizar();
        });
    }

    if (btnPrev) {
        btnPrev.addEventListener('click', () => {
            if (currentPage > 1) {
                currentPage--;
                paginarYRenderizar();
            }
        });
    }

    if (btnNext) {
        btnNext.addEventListener('click', () => {
            const totalPages = rowsPerPage === -1 ? 1 : Math.ceil(datosFiltrados.length / rowsPerPage);
            if (currentPage < totalPages) {
                currentPage++;
                paginarYRenderizar();
            }
        });
    }

    const paginarYRenderizar = () => {
        const totalRegistros = datosFiltrados.length;
        const totalPages = rowsPerPage === -1 ? 1 : Math.ceil(totalRegistros / rowsPerPage);

        let start = (currentPage - 1) * rowsPerPage;
        let end = rowsPerPage === -1 ? totalRegistros : start + rowsPerPage;

        const datosPagina = rowsPerPage === -1
            ? datosFiltrados
            : datosFiltrados.slice(start, end);

        if (paginationText) {
            if (totalRegistros === 0) {
                paginationText.textContent = `Mostrando 0 de 0 residentes`;
            } else {
                const displayStart = start + 1;
                const displayEnd = Math.min(end, totalRegistros);
                paginationText.textContent = `Mostrando ${displayStart} a ${displayEnd} de ${totalRegistros} residentes`;
            }
        }

        if (btnPrev) btnPrev.disabled = currentPage === 1;
        if (btnNext) btnNext.disabled = currentPage === totalPages || totalPages === 0;

        renderizarTabla(datosPagina);
    };

    // --- RENDERIZAR TABLA ---
    const renderizarTabla = (datos) => {
        if (!tablaBody) return;
        tablaBody.innerHTML = '';

        if (datos.length === 0) {
            tablaBody.innerHTML = `<tr><td colspan="5" class="text-center py-8 text-on-surface-variant">No se encontraron residentes.</td></tr>`;
            return;
        }

        datos.forEach(res => {
            const iniciales = (res.nombres.charAt(0) + res.apellidos.charAt(0)).toUpperCase();

            const deudaTotal = Number(res.deuda_total);
            const deudaMora = Number(res.deuda_mora);

            let ultimoPagoTexto = 'Ninguno';
            if (res.ultimo_pago) {
                const fecha = new Date(res.ultimo_pago);
                ultimoPagoTexto = fecha.toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric' });
            }

            let badgeClass, badgeTexto;

            if (deudaMora > 0) {
                badgeClass = 'bg-[#fde8e8] text-[#9b1c1c]'; // Rojo
                badgeTexto = 'Atrasado';
            } else if (deudaTotal > 0) {
                badgeClass = 'bg-[#e0f2fe] text-[#0369a1]'; // Azul (Actual)
                badgeTexto = 'Actual';
            } else {
                badgeClass = 'bg-[#def7ec] text-[#03543f]'; // Verde
                badgeTexto = 'Pagado';
            }

            const fila = `
                <tr class="table-row-hover transition-colors">
                    <td class="py-4 px-4 sm:px-6">
                        <div class="flex items-center gap-3">
                            <div class="w-8 h-8 rounded-full bg-primary-container/20 flex items-center justify-center text-primary font-label-md shrink-0">${iniciales}</div>
                            <span class="font-medium whitespace-nowrap">${res.nombre_completo}${String(res.estado_abonado || res.estado || '').toLowerCase() === 'inactivo' ? ' <span class="text-xs font-semibold text-error">(Inactivo)</span>' : ''}</span>
                        </div>
                    </td>
                    <td class="py-4 px-4 sm:px-6 tabular-nums text-on-surface-variant whitespace-nowrap">${res.numero_cuenta}</td>
                    <td class="py-4 px-4 sm:px-6 whitespace-nowrap">
                        <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${badgeClass}">
                            ${badgeTexto}
                        </span>
                    </td>
                    <td class="py-4 px-4 sm:px-6 tabular-nums text-on-surface-variant whitespace-nowrap">${ultimoPagoTexto}</td>
                    <td class="py-4 px-4 sm:px-6 text-right whitespace-nowrap">
                        <div class="inline-flex items-center justify-end gap-1">
                            <button onclick="abrirPerfil(${res.id_cuenta})" class="p-2 text-on-surface-variant hover:text-primary hover:bg-surface-container-low rounded-lg transition-colors" title="Ver Perfil">
                                <span class="material-symbols-outlined text-[20px]">person</span>
                            </button>
                        </div>
                    </td>
                </tr>
            `;
            tablaBody.insertAdjacentHTML('beforeend', fila);
        });
    };

    // --- MODAL: PERFIL Y EDICIÓN ---
    const perfilModal = document.getElementById('perfil-modal');
    const editarModal = document.getElementById('editar-residente-modal');

    // Formatear teléfono en el input de edición
    const inputEditTelefono = document.getElementById('edit-telefono');
    if (inputEditTelefono) {
        inputEditTelefono.addEventListener('input', (e) => formatearTelefono(e.target));
    }

    window.abrirPerfil = async (idCuenta) => {
        // Buscamos al residente en los datos que ya tenemos cargados
        const res = todosLosResidentes.find(r => r.id_cuenta === idCuenta);
        if (!res) {
            console.warn("No se encontró el residente en la lista local. ID de cuenta:", idCuenta);
            return;
        }

        const partesDir = (res.direccion || 'Casa ').split(' ');

        // 👇 ESTAS LÍNEAS FALTABAN 👇
        document.getElementById('perfil-iniciales').textContent = (res.nombres.charAt(0) + res.apellidos.charAt(0)).toUpperCase();
        document.getElementById('perfil-nombre').textContent = res.nombre_completo;
        document.getElementById('perfil-cuenta').textContent = res.numero_cuenta;
        document.getElementById('perfil-telefono').textContent = res.telefono || 'No registrado';
        document.getElementById('perfil-direccion').textContent = res.direccion || 'No registrada';

        const fechaReg = new Date(res.fecha_registro);
        document.getElementById('perfil-fecha').textContent = fechaReg.toLocaleDateString('es-ES', { day: '2-digit', month: 'long', year: 'numeric' });
        // 👆 FIN DE LAS LÍNEAS QUE FALTABAN 👆

        // 2. Configurar botones
        const usuarioActual = JSON.parse(localStorage.getItem('usuario') || '{}');
        const btnEliminarAbonado = document.getElementById('btn-eliminar-abonado');
        const estadoAbonado = String(res.estado_abonado || res.estado || 'Activo').toLowerCase();
        const esAbonadoInactivo = estadoAbonado === 'inactivo';
        const puedeEliminarAbonado = Number(usuarioActual.id_rol) === 1 || (usuarioActual.permisos || []).includes('abonados.eliminar');
        const puedeReactivarAbonado = Number(usuarioActual.id_rol) === 1 || (usuarioActual.permisos || []).includes('abonados.reactivar');
        const estadoAbonadoTexto = document.getElementById('perfil-estado-abonado');
        if (estadoAbonadoTexto) { estadoAbonadoTexto.textContent = `Estado: ${esAbonadoInactivo ? 'Inactivo' : 'Activo'}`; estadoAbonadoTexto.className = `text-xs font-semibold mt-1 ${esAbonadoInactivo ? 'text-error' : 'text-secondary'}`; }
        if (btnEliminarAbonado) {
            const mostrarAccion = esAbonadoInactivo ? puedeReactivarAbonado : puedeEliminarAbonado;
            btnEliminarAbonado.classList.toggle('hidden', !mostrarAccion);
            document.getElementById('texto-accion-abonado').textContent = esAbonadoInactivo ? 'Reactivar' : 'Desactivar';
            document.getElementById('icono-accion-abonado').textContent = esAbonadoInactivo ? 'person_add' : 'person_remove';
            btnEliminarAbonado.className = `flex items-center gap-1.5 border ${esAbonadoInactivo ? 'border-secondary text-secondary hover:bg-secondary' : 'border-error text-error hover:bg-error'} px-3 py-2 rounded-lg text-xs sm:text-sm font-semibold hover:text-white transition-colors whitespace-nowrap${mostrarAccion ? '' : ' hidden'}`;
            btnEliminarAbonado.onclick = async () => {
                if (esAbonadoInactivo) {
                    if (!puedeReactivarAbonado) return;
                    if (typeof window.abrirModalReactivarAbonado === 'function') {
                        await window.abrirModalReactivarAbonado(res);
                    }
                    return;
                }
                if (!puedeEliminarAbonado) return;
                if (!confirm(`¿Desactivar a ${res.nombre_completo} y su cuenta de servicio? El historial de pagos se conservará.`)) return;
                try {
                    const respuesta = await fetch(`http://localhost:4000/api/abonados/${res.id_abonado}`, {method:'DELETE',headers:{'Authorization':`Bearer ${token}`}});
                    const resultado = await respuesta.json(); if (!respuesta.ok) throw new Error(resultado.error || 'No se pudo desactivar el abonado');
                    alert('Abonado desactivado correctamente. Su historial financiero se conservó.'); window.location.reload();
                } catch(error) { alert(error.message); }
            };
        }

        const btnPagarPerfil = document.getElementById('btn-pagar-perfil');
        btnPagarPerfil.classList.toggle('hidden', !(Number(usuarioActual.id_rol) === 1 || (usuarioActual.permisos || []).includes('pagos.registrar')));
        btnPagarPerfil.dataset.idCuenta = res.id_cuenta;
        btnPagarPerfil.onclick = () => {
            window.origenPago = 'perfil';
            window.idCuentaPerfilAbierto = res.id_cuenta;
            toggleModal('perfil-modal', false);
            toggleModal('pago-modal', true);
            window.abrirModalPago(res.id_cuenta);
        };

        const btnEditar = document.getElementById('btn-editar-perfil');
        btnEditar.classList.toggle('hidden', !(Number(usuarioActual.id_rol) === 1 || (usuarioActual.permisos || []).includes('abonados.editar')));
        btnEditar.onclick = () => {
            toggleModal('perfil-modal', false);
            toggleModal('editar-residente-modal', true);

            window.idCuentaEditando = res.id_cuenta;

            // Llenar datos básicos
            document.getElementById('edit-id-abonado').value = res.id_abonado;
            document.getElementById('edit-nombres').value = res.nombres;
            document.getElementById('edit-apellidos').value = res.apellidos;
            document.getElementById('edit-telefono').value = res.telefono || '';
            document.getElementById('editar-residente-error').classList.add('hidden');

            document.getElementById('edit-tipo-dir').value = partesDir[0] || 'Casa';
            document.getElementById('edit-num-dir').value = partesDir.slice(1).join(' ') || '';
        };

        // 3. Cargar estado de cuenta
        if (tabBtnPeriodos) tabBtnPeriodos.click();

        const tbodyPeriodos = document.getElementById('perfil-tbody');
        const tbodyTransacciones = document.getElementById('transacciones-tbody');

        tbodyPeriodos.innerHTML = '<tr><td colspan="3" class="text-center py-4">Cargando...</td></tr>';
        tbodyTransacciones.innerHTML = '<tr><td colspan="6" class="text-center py-4">Cargando...</td></tr>';

        // Abrimos el modal ANTES de hacer el fetch para que se vea el "Cargando..."
        toggleModal('perfil-modal', true);

        try {
            // 1. Cargar Estado de Periodos
            const respEstado = await fetch(`http://localhost:4000/api/reportes/estado-cuenta/${idCuenta}`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const dataEstado = await respEstado.json();

            const deudaTxt = document.getElementById('perfil-deuda');
            const estadoTxt = document.getElementById('perfil-estado');

            const totalPendiente = Number(dataEstado.resumen.total_pendiente);
            const totalMora = Number(dataEstado.resumen.total_mora);

            deudaTxt.textContent = `L ${totalPendiente.toFixed(2)}`;
            estadoTxt.textContent = dataEstado.resumen.estado;

            // Limpiamos colores anteriores
            deudaTxt.className = 'text-xl font-bold';
            estadoTxt.className = 'text-xl font-bold';

            // Aplicamos la jerarquía de colores
            if (totalMora > 0) {
                deudaTxt.classList.add('text-error');
                estadoTxt.classList.add('text-error');
            } else if (totalPendiente > 0) {
                deudaTxt.classList.add('text-[#0369a1]');
                estadoTxt.classList.add('text-[#0369a1]');
            } else {
                deudaTxt.classList.add('text-secondary');
                estadoTxt.classList.add('text-secondary');
            }

            // Cargar primero los pagos: el selector de año necesita sus fechas.
            const respPagos = await fetch(`http://localhost:4000/api/pagos/cuenta/${idCuenta}`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (!respPagos.ok) throw new Error('No se pudo cargar el historial de pagos del abonado.');
            const dataPagos = await respPagos.json();

            const hoy = new Date();
            const anioActualPerfil = hoy.getFullYear();
            const selectorAnioPerfil = document.getElementById('perfil-anio-filtro');
            const anioFechaPerfil = valor => {
                if (!valor) return null;
                const coincidencia = String(valor).match(/^(\d{4})/);
                if (coincidencia) return Number(coincidencia[1]);
                const fecha = new Date(valor);
                return Number.isNaN(fecha.getTime()) ? null : fecha.getFullYear();
            };
            // Para los pagos se usa el año de la fecha en que se recibió el dinero,
            // no el año del período al que se aplicó el pago.
            const aniosPerfil = [...new Set([
                ...dataEstado.historial.map(h => Number(h.anio)),
                ...dataPagos.map(p => anioFechaPerfil(p.fecha_pago))
            ].filter(Number.isInteger))].sort((a,b)=>b-a);
            if (selectorAnioPerfil) {
                const anioPrevio = selectorAnioPerfil.dataset.cuentaId === String(idCuenta) ? selectorAnioPerfil.value : String(anioActualPerfil);
                selectorAnioPerfil.dataset.cuentaId = String(idCuenta);
                selectorAnioPerfil.innerHTML = [anioActualPerfil, ...aniosPerfil.filter(a=>a!==anioActualPerfil)].map(a=>`<option value="${a}">${a}</option>`).join('');
                if (!selectorAnioPerfil.dataset.listener) { selectorAnioPerfil.addEventListener('change',()=>window.abrirPerfil(idCuenta)); selectorAnioPerfil.dataset.listener='1'; }
                selectorAnioPerfil.value = aniosPerfil.includes(Number(anioPrevio)) || Number(anioPrevio)===anioActualPerfil ? anioPrevio : String(anioActualPerfil);
            }
            const anioFiltradoPerfil = Number(selectorAnioPerfil?.value || anioActualPerfil);
            tbodyPeriodos.innerHTML = '';

            const hoy2 = new Date();
            const mesActual = hoy.getMonth() + 1;
            const anioActual = hoy.getFullYear();

            const periodosDelAnioPerfil = dataEstado.historial.filter(h => Number(h.anio) === anioFiltradoPerfil);
            if (!periodosDelAnioPerfil.length) tbodyPeriodos.innerHTML = '<tr><td colspan="3" class="text-center py-4 text-on-surface-variant">No hay períodos registrados para este año.</td></tr>';
            periodosDelAnioPerfil.forEach(h => {
                const esperado = Number(h.monto_esperado);
                const pagado = Number(h.monto_pagado);

                const esPasado = (h.anio < anioActual) || (h.anio === anioActual && h.mes < mesActual);
                const esActual = (h.anio === anioActual && h.mes === mesActual);

                let badge = '';
                if (pagado >= esperado) {
                    badge = '<span class="text-secondary font-medium">Pagado</span>';
                } else if (pagado > 0) {
                    if (esPasado) {
                        badge = '<span class="text-amber-600 font-medium">Parcial</span>';
                    } else {
                        badge = '<span class="text-teal-600 font-medium">Parcial</span>';
                    }
                } else {
                    if (esPasado) {
                        badge = '<span class="text-error font-medium">Atrasado</span>';
                    } else {
                        badge = '<span class="text-[#0369a1] font-medium">Actual</span>';
                    }
                }

                tbodyPeriodos.insertAdjacentHTML('beforeend', `
                    <tr class="border-b border-outline-variant/30">
                        <td class="py-2 px-3">${h.mes}/${h.anio}</td>
                        <td class="py-2 px-3">L ${esperado.toFixed(2)}</td>
                        <td class="py-2 px-3">${badge}</td>
                    </tr>
                `);
            });

            // 2. Renderizar el historial de transacciones del año seleccionado
            window.datosPerfilAbonadoExportacion = { residente: res, estado: dataEstado, pagos: dataPagos };
            tbodyTransacciones.innerHTML = '';
            const pagosAnioPerfil = dataPagos.filter(p => anioFechaPerfil(p.fecha_pago) === anioFiltradoPerfil);
            if (pagosAnioPerfil.length === 0) {
                tbodyTransacciones.innerHTML = '<tr><td colspan="6" class="text-center py-4 text-on-surface-variant">No hay pagos registrados.</td></tr>';
            } else {
                pagosAnioPerfil.forEach(pago => {
                    const fecha = new Date(pago.fecha_pago);
                    const fechaFormateada = fecha.toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric' });

                    const esCompleto = Number(pago.monto_pagado) >= Number(pago.monto_esperado);
                    const badgeTipo = esCompleto
                        ? '<span class="text-secondary text-xs font-medium">Completo</span>'
                        : '<span class="text-amber-600 text-xs font-medium">Parcial</span>';

                    const puedeEliminarPago = Number(usuarioActual.id_rol) === 1 || (usuarioActual.permisos || []).includes('pagos.eliminar_todos') || ((usuarioActual.permisos || []).includes('pagos.eliminar_propios') && Number(pago.id_usuario) === Number(usuarioActual.id_usuario));
                    tbodyTransacciones.insertAdjacentHTML('beforeend', `
                        <tr class="border-b border-outline-variant/30 hover:bg-surface-container-low transition-colors">
                            <td class="py-2 px-3 whitespace-nowrap">${fechaFormateada}</td>
                            <td class="py-2 px-3 whitespace-nowrap text-on-surface-variant">${pago.numero_recibo || '—'}</td>
                            <td class="py-2 px-3 whitespace-nowrap">${pago.mes}/${pago.anio}</td>
                            <td class="py-2 px-3 font-medium text-secondary whitespace-nowrap">L ${Number(pago.monto_pagado).toFixed(2)}</td>
                            <td class="py-2 px-3 whitespace-nowrap">${badgeTipo}</td>
                            <td class="py-2 px-3 whitespace-nowrap text-right">${puedeEliminarPago ? `<button type="button" class="text-error hover:underline" data-eliminar-pago="${pago.id_pago}">Eliminar</button>` : '<span class="text-slate-400">—</span>'}</td>
                        </tr>
                    `);
                    if (puedeEliminarPago) {
                        const botonEliminarPago = tbodyTransacciones.querySelector(`[data-eliminar-pago="${pago.id_pago}"]`);
                        botonEliminarPago?.addEventListener('click', async () => {
                            if (!confirm('¿Eliminar este pago? Esta acción modifica el historial financiero y recalculará la deuda del abonado.')) return;
                            try {
                                const respuesta = await fetch(`http://localhost:4000/api/pagos/${pago.id_pago}`, {
                                    method: 'DELETE',
                                    headers: { 'Authorization': `Bearer ${token}` }
                                });
                                const resultado = await respuesta.json();
                                if (!respuesta.ok) throw new Error(resultado.error || 'No se pudo eliminar el pago');
                                await window.abrirPerfil(res.id_cuenta);
                            } catch (error) {
                                alert(error.message);
                            }
                        });
                    }
                });
            }

        } catch (error) {
            console.error(error);
            tbodyPeriodos.innerHTML = '<tr><td colspan="3" class="text-center py-4 text-error">Error al cargar historial</td></tr>';
            tbodyTransacciones.innerHTML = '<tr><td colspan="6" class="text-center py-4 text-error">Error al cargar pagos</td></tr>';
        }
    };

    // Cerrar modales
    document.getElementById('close-perfil-modal').addEventListener('click', () => toggleModal('perfil-modal', false));

    // 👇 NUEVA LÓGICA PARA CERRAR EL MODAL DE EDICIÓN Y VOLVER AL PERFIL 👇
    const cerrarModalEdicion = () => {
        toggleModal('editar-residente-modal', false);

        // Si hay un ID guardado, significa que venimos del perfil
        if (window.idCuentaEditando) {
            toggleModal('perfil-modal', true);
            if (typeof window.abrirPerfil === 'function') {
                window.abrirPerfil(window.idCuentaEditando);
            }
            window.idCuentaEditando = null; // Limpiamos la variable
        }
    };

    document.getElementById('close-editar-modal').addEventListener('click', cerrarModalEdicion);
    document.getElementById('cancel-editar-btn').addEventListener('click', cerrarModalEdicion);

    // Enviar Edición
    document.getElementById('editar-residente-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const errorDiv = document.getElementById('editar-residente-error');
        const tipoDir = document.getElementById('edit-tipo-dir').value;
        const numDir = document.getElementById('edit-num-dir').value;

        errorDiv.classList.add('hidden');

        const idAbonado = document.getElementById('edit-id-abonado').value;

        const bodyData = {
            nombres: document.getElementById('edit-nombres').value,
            apellidos: document.getElementById('edit-apellidos').value,
            telefono: document.getElementById('edit-telefono').value,
            direccion: `${tipoDir} ${numDir}`,
            id_rol: 1 // Aunque no se edita el rol en abonados, el backend de updateAbonado espera este campo o ignóralo si no lo requiere.
        };

        try {
            const response = await fetch(`http://localhost:4000/api/abonados/${idAbonado}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                body: JSON.stringify(bodyData)
            });
            const data = await response.json();

            if (response.ok) {
                alert('Residente actualizado correctamente');
                window.idCuentaEditando = null;
                toggleModal('editar-residente-modal', false);
                cargarResidentes(); // Recargar tabla
            } else {
                throw new Error(data.error || 'Error al actualizar residente');
            }
        } catch (error) {
            errorDiv.textContent = error.message;
            errorDiv.classList.remove('hidden');
        }
    });

    // --- MODAL: NUEVO RESIDENTE ---
    const btnResidente = document.getElementById('btn-open-residente');
    const usuarioSesionResidentes = JSON.parse(localStorage.getItem('usuario') || '{}');
    const puedeRegistrarAbonados = Number(usuarioSesionResidentes.id_rol) === 1 || (usuarioSesionResidentes.permisos || []).includes('abonados.crear');
    const puedeReactivarAbonados = Number(usuarioSesionResidentes.id_rol) === 1 || (usuarioSesionResidentes.permisos || []).includes('abonados.reactivar');
    if (btnResidente) btnResidente.classList.toggle('hidden', !(puedeRegistrarAbonados || puedeReactivarAbonados));
    const inputTelefono = document.getElementById('res-telefono');
    if (inputTelefono) {
        inputTelefono.addEventListener('input', (e) => formatearTelefono(e.target));
    }

    if (btnResidente) {
        btnResidente.addEventListener('click', async () => {
            toggleModal('residente-modal', true);
            formResidente.reset();
            const fechaHoy = new Date();
            if (puedeRegistrarAbonados) {
                modoCrearResidente(true);
                document.getElementById('res-mes-inicio').value = fechaHoy.getMonth() + 1;
                document.getElementById('res-anio-inicio').value = fechaHoy.getFullYear();
            } else {
                modoCrearResidente(false);
                try {
                    await cargarAbonadosInactivos();
                    document.getElementById('reactivar-mes-inicio').value = fechaHoy.getMonth() + 1;
                    document.getElementById('reactivar-anio-inicio').value = fechaHoy.getFullYear();
                } catch (error) {
                    const box = document.getElementById('residente-error');
                    box.textContent = error.message;
                    box.classList.remove('hidden');
                }
            }
        });

        document.getElementById('close-residente-modal').addEventListener('click', () => toggleModal('residente-modal', false));
        document.getElementById('cancel-residente-btn').addEventListener('click', () => toggleModal('residente-modal', false));
    }

    const formResidente = document.getElementById('residente-form');
    if (formResidente) {

    let abonadosInactivos = [];
    const modoCrearResidente = (crear) => {
        formResidente.dataset.modo = crear ? 'crear' : 'reactivar';
        document.getElementById('crear-residente-fields').classList.toggle('hidden', !crear);
        document.getElementById('reactivar-residente-fields').classList.toggle('hidden', crear);
        document.getElementById('residente-modal-titulo').textContent = crear ? 'Nuevo Residente' : 'Reactivar abonado';
        document.getElementById('btn-modo-reactivar').classList.toggle('hidden', !crear || !puedeReactivarAbonados);
        document.getElementById('btn-modo-crear').classList.toggle('hidden', crear || !puedeRegistrarAbonados);
        document.getElementById('btn-guardar-residente').textContent = crear ? 'Guardar' : 'Reactivar abonado';
        ['res-nombres','res-apellidos','res-num-dir','res-mes-inicio','res-anio-inicio'].forEach(id => document.getElementById(id).required = crear);
        ['seleccionar-abonado-inactivo','reactivar-mes-inicio','reactivar-anio-inicio'].forEach(id => document.getElementById(id).required = !crear);
    };
    const filtrarAbonadosInactivos = () => {
        const texto = document.getElementById('buscar-abonado-inactivo').value.trim().toLowerCase();
        const select = document.getElementById('seleccionar-abonado-inactivo');
        const actual = select.value;
        const lista = abonadosInactivos.filter(a => [a.nombres,a.apellidos,a.numero_cuenta,a.direccion].some(v => String(v || '').toLowerCase().includes(texto)));
        select.innerHTML = '<option value="">Selecciona un abonado</option>' + lista.map(a => '<option value="' + a.id_abonado + '">' + a.nombres + ' ' + a.apellidos + ' · ' + (a.numero_cuenta || 'Sin cuenta') + '</option>').join('');
        if (lista.some(a => String(a.id_abonado) === actual)) select.value = actual;
    };
    const cargarAbonadosInactivos = async () => {
        const response = await fetch('http://localhost:4000/api/abonados/inactivos', { headers: { 'Authorization': 'Bearer ' + token } });
        if (!response.ok) throw new Error('No se pudieron cargar los abonados inactivos.');
        abonadosInactivos = await response.json();
        filtrarAbonadosInactivos();
    };
    window.abrirModalReactivarAbonado = async (residente) => {
        formResidente.reset();
        modoCrearResidente(false);
        const errorDiv = document.getElementById('residente-error');
        errorDiv.classList.add('hidden');
        toggleModal('perfil-modal', false);
        toggleModal('residente-modal', true);
        try {
            const hoy = new Date();
            document.getElementById('reactivar-mes-inicio').value = String(hoy.getMonth()+1);
            document.getElementById('reactivar-anio-inicio').value = String(hoy.getFullYear());
            await cargarAbonadosInactivos();
            const selectorAbonado = document.getElementById('seleccionar-abonado-inactivo');
            selectorAbonado.value = String(residente.id_abonado);
            const abonadoSeleccionado = abonadosInactivos.find(a => String(a.id_abonado) === String(residente.id_abonado));
            document.getElementById('detalle-abonado-inactivo').textContent = abonadoSeleccionado ? 'Cuenta: ' + (abonadoSeleccionado.numero_cuenta || 'No disponible') + ' · Dirección: ' + (abonadoSeleccionado.direccion || 'No registrada') : '';
        } catch (error) {
            errorDiv.textContent = error.message;
            errorDiv.classList.remove('hidden');
        }
    };
    document.getElementById('btn-modo-reactivar').addEventListener('click', async () => {
        try {
            modoCrearResidente(false);
            await cargarAbonadosInactivos();
            const hoy = new Date();
            document.getElementById('reactivar-mes-inicio').value = hoy.getMonth() + 1;
            document.getElementById('reactivar-anio-inicio').value = hoy.getFullYear();
        } catch (error) {
            const box = document.getElementById('residente-error');
            box.textContent = error.message;
            box.classList.remove('hidden');
        }
    });
    document.getElementById('btn-modo-crear').addEventListener('click', () => modoCrearResidente(true));
    document.getElementById('buscar-abonado-inactivo').addEventListener('input', filtrarAbonadosInactivos);
    document.getElementById('seleccionar-abonado-inactivo').addEventListener('change', e => {
        const a = abonadosInactivos.find(x => String(x.id_abonado) === e.target.value);
        document.getElementById('detalle-abonado-inactivo').textContent = a ? 'Cuenta: ' + (a.numero_cuenta || 'No disponible') + ' · Dirección: ' + (a.direccion || 'No registrada') : '';
    });

        formResidente.addEventListener('submit', async (e) => {
            e.preventDefault();
            const errorDiv = document.getElementById('residente-error');
            errorDiv.classList.add('hidden');

            if (formResidente.dataset.modo === 'reactivar') {
                const idAbonado = document.getElementById('seleccionar-abonado-inactivo').value;
                if (!idAbonado) { errorDiv.textContent = 'Selecciona un abonado inactivo.'; errorDiv.classList.remove('hidden'); return; }
                try {
                    const response = await fetch('http://localhost:4000/api/abonados/' + idAbonado + '/reactivar', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token },
                        body: JSON.stringify({ mes_inicio: Number(document.getElementById('reactivar-mes-inicio').value), anio_inicio: Number(document.getElementById('reactivar-anio-inicio').value) })
                    });
                    const data = await response.json();
                    if (!response.ok) throw new Error(data.error || 'No se pudo reactivar el abonado.');
                    toggleModal('residente-modal', false);
                    formResidente.reset();
                    modoCrearResidente(true);
                    window.location.reload();
                } catch (error) { errorDiv.textContent = error.message; errorDiv.classList.remove('hidden'); }
                return;
            }
            const tipoDir = document.getElementById('res-tipo-dir').value;
            const numDir = document.getElementById('res-num-dir').value;
            const direccionCompleta = `${tipoDir} ${numDir}`;
            const mesInicio = document.getElementById('res-mes-inicio').value;
            const anioInicio = document.getElementById('res-anio-inicio').value;


            const bodyData = {
                nombres: document.getElementById('res-nombres').value,
                apellidos: document.getElementById('res-apellidos').value,
                telefono: document.getElementById('res-telefono').value,
                direccion: direccionCompleta,
                mes_inicio: parseInt(mesInicio),
                anio_inicio: parseInt(anioInicio)
            };

            try {
                const response = await fetch('http://localhost:4000/api/abonados', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                    body: JSON.stringify(bodyData)
                });
                const data = await response.json();

                if (response.ok) {
                    alert('Residente registrado con éxito');
                    toggleModal('residente-modal', false);
                    formResidente.reset();
                    cargarResidentes(); // Recarga sin recargar la página
                } else {
                    throw new Error(data.error || 'Error al registrar residente');
                }
            } catch (error) {
                errorDiv.textContent = error.message;
                errorDiv.classList.remove('hidden');
            }
        });
    }

    // --- INICIALIZACIÓN ---
    const urlParams = new URLSearchParams(window.location.search);
    const filtroUrl = urlParams.get('filtro');
    
    if (filtroUrl === 'morosos') {
        filtroActual = 'mora';
    }
    
    // Iniciamos las dos cargas al mismo tiempo
    cargarPeriodosFiltro();
    cargarResidentes(); 
});

// ==========================================
// LÓGICA DE PESTAÑAS PRINCIPALES Y PAGOS
// ==========================================
document.addEventListener('DOMContentLoaded', () => {
    const tabResidentes = document.getElementById('main-tab-residentes');
    const tabPagos = document.getElementById('main-tab-pagos');
    const contenidoResidentes = document.getElementById('contenido-residentes');
    const contenidoPagos = document.getElementById('contenido-pagos');

    // --- 1. ELEMENTOS DEL DOM ---
    let todosLosPagosGlobales = [];
    let pagosFiltrados = [];
    let pagosCurrentPage = 1;
    let pagosRowsPerPage = 15;
    let ordenPagosActual = { campo: 'fecha', direccion: -1 };

    const tablaPagosBody = document.getElementById('tabla-pagos-body');
    const searchPagos = document.getElementById('search-input-pagos');
    const btnMostrarInactivosPagos = document.getElementById('btn-mostrar-inactivos-pagos');
    let mostrarInactivosPagos = false;
    const pagosRowsPerPageSelect = document.getElementById('rows-per-page-pagos');
    const btnPrevPagos = document.getElementById('btn-prev-page-pagos');
    const btnNextPagos = document.getElementById('btn-next-page-pagos');
    const paginationTextPagos = document.getElementById('pagination-text-pagos');
    const token = localStorage.getItem('token');

    // Inputs de Fecha
    const fechaInicioInput = document.getElementById('filtro-fecha-inicio');
    const fechaFinInput = document.getElementById('filtro-fecha-fin');
    const filtroPagosAnio = document.getElementById('filtro-pagos-anio');
    const btnLimpiarFechas = document.getElementById('btn-limpiar-fechas');

    // --- 2. FUNCIONES ---
    const cargarPagosGlobales = async () => {
        try {
            tablaPagosBody.innerHTML = '<tr><td colspan="6" class="text-center py-8 text-on-surface-variant"><span class="material-symbols-outlined animate-spin">refresh</span> Cargando pagos...</td></tr>';

            const res = await fetch('http://localhost:4000/api/pagos', {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (!res.ok) throw new Error('Error al cargar pagos');

            todosLosPagosGlobales = await res.json();
            window.datosPagosExportacion = todosLosPagosGlobales;
            if (filtroPagosAnio) {
                const anios = [...new Set(todosLosPagosGlobales.map(p => { const valor=p.fecha_pago; const match=String(valor || '').match(/^(\d{4})/); if(match)return Number(match[1]); const fecha=new Date(valor); return Number.isNaN(fecha.getTime())?null:fecha.getFullYear(); }).filter(Number.isInteger))].sort((a,b)=>b-a);
                const actual = new Date().getFullYear();
                filtroPagosAnio.innerHTML = [actual, ...anios.filter(a=>a!==actual)].map(a=>`<option value="${a}">${a}</option>`).join('') + '<option value="personalizado">Período personalizado</option>';
                filtroPagosAnio.value = String(actual);
                fechaInicioInput.value = `${actual}-01-01`;
                fechaFinInput.value = `${actual}-12-31`;
            }
            aplicarFiltrosPagos();
        } catch (error) {
            console.error(error);
            tablaPagosBody.innerHTML = `<tr><td colspan="6" class="text-center py-4 text-error">Error al cargar datos</td></tr>`;
        }
    };

    const aplicarFiltrosPagos = () => {
        const textoBusqueda = searchPagos.value.toLowerCase().trim();
        const fInicio = fechaInicioInput ? fechaInicioInput.value : '';
        const fFin = fechaFinInput ? fechaFinInput.value : '';
        const anioPago = filtroPagosAnio?.value || '';

        pagosFiltrados = todosLosPagosGlobales.filter(pago => {
            // 1. Filtro por Texto
            const cumpleTexto = (
                String(pago.nombre_abonado || '').toLowerCase().includes(textoBusqueda) ||
                String(pago.numero_recibo || '').toLowerCase().includes(textoBusqueda) ||
                String(pago.numero_cuenta || '').toLowerCase().includes(textoBusqueda) ||
                String(pago.nombre_cajero || '').toLowerCase().includes(textoBusqueda)
            );

            // 2. Filtro por Rango de Fechas
            let cumpleFecha = true;
            const fechaPagoValor = pago.fecha_pago;
            const fechaPagoString = fechaPagoValor instanceof Date
                ? `${fechaPagoValor.getFullYear()}-${String(fechaPagoValor.getMonth() + 1).padStart(2, '0')}-${String(fechaPagoValor.getDate()).padStart(2, '0')}`
                : (String(fechaPagoValor || '').match(/^(\d{4}-\d{2}-\d{2})/) || [])[1] || '';

            if (!fechaPagoString) cumpleFecha = false;
            if (fInicio && fechaPagoString && fechaPagoString < fInicio) cumpleFecha = false;
            if (fFin && fechaPagoString && fechaPagoString > fFin) cumpleFecha = false;
            if (anioPago && anioPago !== 'personalizado' && fechaPagoString.slice(0, 4) !== anioPago) cumpleFecha = false;

            const esInactivo = String(pago.estado_abonado || '').toLowerCase() === 'inactivo';
            const cumpleEstado = mostrarInactivosPagos ? esInactivo : !esInactivo;
            return cumpleTexto && cumpleFecha && cumpleEstado;
        });

        pagosFiltrados.sort((a, b) => {
            const campo = ordenPagosActual.campo;
            let comparacion = 0;
            if (campo === 'fecha') comparacion = new Date(a.fecha_pago || 0).getTime() - new Date(b.fecha_pago || 0).getTime();
            if (campo === 'recibo') comparacion = String(a.numero_recibo || '').localeCompare(String(b.numero_recibo || ''), 'es', { numeric: true, sensitivity: 'base' });
            if (campo === 'residente') comparacion = String(a.nombre_abonado || '').localeCompare(String(b.nombre_abonado || ''), 'es', { sensitivity: 'base' });
            if (campo === 'periodo') comparacion = (Number(a.periodo_anio || 0) * 100 + Number(a.periodo_mes || 0)) - (Number(b.periodo_anio || 0) * 100 + Number(b.periodo_mes || 0));
            if (campo === 'monto') comparacion = Number(a.monto_pagado || 0) - Number(b.monto_pagado || 0);
            if (campo === 'cajero') comparacion = String(a.nombre_cajero || '').localeCompare(String(b.nombre_cajero || ''), 'es', { sensitivity: 'base' });
            return comparacion * ordenPagosActual.direccion;
        });
        pagosCurrentPage = 1;
        paginarPagos();
    };

    document.querySelectorAll('[data-sort-pagos]').forEach(boton => {
        boton.addEventListener('click', () => {
            const campo = boton.dataset.sortPagos;
            ordenPagosActual = { campo, direccion: ordenPagosActual.campo === campo ? -ordenPagosActual.direccion : (campo === 'fecha' || campo === 'periodo' || campo === 'monto' ? -1 : 1) };
            aplicarFiltrosPagos();
            document.querySelectorAll('[data-sort-pagos]').forEach(b => {
                const indicador = b.querySelector('.sort-indicator-pagos');
                if (indicador) indicador.textContent = b.dataset.sortPagos === campo ? (ordenPagosActual.direccion === 1 ? '↑' : '↓') : '↕';
            });
        });
    });

    const actualizarBotonInactivosPagos = () => {
        if (!btnMostrarInactivosPagos) return;
        btnMostrarInactivosPagos.innerHTML = `<span class="material-symbols-outlined text-[20px]">${mostrarInactivosPagos ? 'visibility' : 'visibility_off'}</span>`;
        btnMostrarInactivosPagos.title = mostrarInactivosPagos ? 'Volver a pagos de residentes activos' : 'Mostrar solo pagos de residentes inactivos';
        btnMostrarInactivosPagos.setAttribute('aria-label', btnMostrarInactivosPagos.title);
        btnMostrarInactivosPagos.setAttribute('aria-pressed', String(mostrarInactivosPagos));
    };
    btnMostrarInactivosPagos?.addEventListener('click', () => {
        mostrarInactivosPagos = !mostrarInactivosPagos;
        actualizarBotonInactivosPagos();
        aplicarFiltrosPagos();
    });
    actualizarBotonInactivosPagos();

    const paginarPagos = () => {
        const totalRegistros = pagosFiltrados.length;
        const totalPages = pagosRowsPerPage === -1 ? 1 : Math.ceil(totalRegistros / pagosRowsPerPage);

        let start = (pagosCurrentPage - 1) * pagosRowsPerPage;
        let end = pagosRowsPerPage === -1 ? totalRegistros : start + pagosRowsPerPage;

        const datosPagina = pagosRowsPerPage === -1 ? pagosFiltrados : pagosFiltrados.slice(start, end);

        if (paginationTextPagos) {
            if (totalRegistros === 0) {
                paginationTextPagos.textContent = `Mostrando 0 de 0 pagos`;
            } else {
                const displayStart = start + 1;
                const displayEnd = Math.min(end, totalRegistros);
                paginationTextPagos.textContent = `Mostrando ${displayStart} a ${displayEnd} de ${totalRegistros} pagos`;
            }
        }

        if (btnPrevPagos) btnPrevPagos.disabled = pagosCurrentPage === 1;
        if (btnNextPagos) btnNextPagos.disabled = pagosCurrentPage === totalPages || totalPages === 0;

        renderizarTablaPagos(datosPagina);
    };

    const renderizarTablaPagos = (datos) => {
        if (!tablaPagosBody) return;
        tablaPagosBody.innerHTML = '';

        if (datos.length === 0) {
            tablaPagosBody.innerHTML = `<tr><td colspan="6" class="text-center py-8 text-on-surface-variant">No se encontraron pagos.</td></tr>`;
            return;
        }

        datos.forEach(pago => {
            const fecha = new Date(pago.fecha_pago);
            const fechaFormateada = fecha.toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric' });

            const fila = `
                <tr class="table-row-hover transition-colors">
                    <td class="py-4 px-4 sm:px-6 text-on-surface-variant whitespace-nowrap">${fechaFormateada}</td>
                    <td class="py-4 px-4 sm:px-6 font-medium text-on-surface whitespace-nowrap">${pago.numero_recibo}</td>
                    <td class="py-4 px-4 sm:px-6 whitespace-nowrap">
                        <button onclick="abrirPerfil(${pago.id_cuenta})" class="font-medium text-primary hover:underline hover:text-primary-container transition-colors text-left block" title="Ver perfil de ${pago.nombre_abonado}">
                            ${pago.nombre_abonado}${String(pago.estado_abonado || '').toLowerCase() === 'inactivo' ? ' <span class="text-xs font-semibold text-error">(Inactivo)</span>' : ''}
                        </button>
                        <span class="text-xs text-on-surface-variant">${pago.numero_cuenta}</span>
                    </td>
                    <td class="py-4 px-4 sm:px-6 whitespace-nowrap">${pago.periodo_mes}/${pago.periodo_anio}</td>
                    <td class="py-4 px-4 sm:px-6 font-bold text-secondary whitespace-nowrap">L ${Number(pago.monto_pagado).toFixed(2)}</td>
                    <td class="py-4 px-4 sm:px-6 text-on-surface-variant whitespace-nowrap">
                        <button onclick="abrirPerfilUsuario(${pago.id_usuario})" class="hover:underline hover:text-primary transition-colors" title="Ver perfil del cajero">
                            ${pago.nombre_cajero}
                        </button>
                    </td>
                </tr>
            `;
            tablaPagosBody.insertAdjacentHTML('beforeend', fila);
        });
    };

    // --- 3. EVENT LISTENERS ---

    // Pestañas
    if (tabResidentes && tabPagos) {
        tabResidentes.addEventListener('click', () => {
            tabResidentes.className = 'px-6 py-3 font-headline-sm text-lg font-bold text-primary border-b-2 border-primary transition-colors';
            tabPagos.className = 'px-6 py-3 font-headline-sm text-lg font-medium text-on-surface-variant hover:text-primary transition-colors';
            contenidoResidentes.classList.remove('hidden');
            contenidoPagos.classList.add('hidden');
        });

        tabPagos.addEventListener('click', () => {
            tabPagos.className = 'px-6 py-3 font-headline-sm text-lg font-bold text-primary border-b-2 border-primary transition-colors';
            tabResidentes.className = 'px-6 py-3 font-headline-sm text-lg font-medium text-on-surface-variant hover:text-primary transition-colors';
            contenidoPagos.classList.remove('hidden');
            contenidoResidentes.classList.add('hidden');

            // Cargar pagos la primera vez que se abre la pestaña
            if (todosLosPagosGlobales.length === 0) {
                cargarPagosGlobales();
            }
        });
    }

    // Buscador
    if (searchPagos) searchPagos.addEventListener('input', aplicarFiltrosPagos);

    // Filtro de Fechas
    if (fechaInicioInput) fechaInicioInput.addEventListener('change', () => { if(filtroPagosAnio) filtroPagosAnio.value='personalizado'; aplicarFiltrosPagos(); });
    if (fechaFinInput) fechaFinInput.addEventListener('change', () => { if(filtroPagosAnio) filtroPagosAnio.value='personalizado'; aplicarFiltrosPagos(); });
    filtroPagosAnio?.addEventListener('change', () => {
        const anio = filtroPagosAnio.value;
        if (anio !== 'personalizado') {
            if (fechaInicioInput) fechaInicioInput.value = `${anio}-01-01`;
            if (fechaFinInput) fechaFinInput.value = `${anio}-12-31`;
        }
        aplicarFiltrosPagos();
    });

    if (btnLimpiarFechas) {
        btnLimpiarFechas.addEventListener('click', () => {
            const anio = new Date().getFullYear();
            if (filtroPagosAnio) filtroPagosAnio.value = String(anio);
            if (fechaInicioInput) fechaInicioInput.value = `${anio}-01-01`;
            if (fechaFinInput) fechaFinInput.value = `${anio}-12-31`;
            aplicarFiltrosPagos();
        });
    }

    const formatearFechaLocal = fecha => {
        const anio = fecha.getFullYear();
        const mes = String(fecha.getMonth() + 1).padStart(2, '0');
        const dia = String(fecha.getDate()).padStart(2, '0');
        return `${anio}-${mes}-${dia}`;
    };
    const btnUltimosSieteDias = document.getElementById('btn-pagos-7dias');
    const btnMesActual = document.getElementById('btn-pagos-mes');
    if (btnUltimosSieteDias) btnUltimosSieteDias.addEventListener('click', () => {
        const hoy = new Date();
        const inicio = new Date(hoy);
        inicio.setDate(hoy.getDate() - 6);
        if(filtroPagosAnio) filtroPagosAnio.value='personalizado';
        fechaInicioInput.value = formatearFechaLocal(inicio);
        fechaFinInput.value = formatearFechaLocal(hoy);
        aplicarFiltrosPagos();
    });
    if (btnMesActual) btnMesActual.addEventListener('click', () => {
        const hoy = new Date();
        if(filtroPagosAnio) filtroPagosAnio.value='personalizado';
        fechaInicioInput.value = formatearFechaLocal(new Date(hoy.getFullYear(), hoy.getMonth(), 1));
        fechaFinInput.value = formatearFechaLocal(hoy);
        aplicarFiltrosPagos();
    });

    // Paginación
    if (pagosRowsPerPageSelect) {
        pagosRowsPerPageSelect.addEventListener('change', (e) => {
            pagosRowsPerPage = parseInt(e.target.value);
            pagosCurrentPage = 1;
            paginarPagos();
        });
    }

    if (btnPrevPagos) {
        btnPrevPagos.addEventListener('click', () => {
            if (pagosCurrentPage > 1) {
                pagosCurrentPage--;
                paginarPagos();
            }
        });
    }

    if (btnNextPagos) {
        btnNextPagos.addEventListener('click', () => {
            const totalPages = pagosRowsPerPage === -1 ? 1 : Math.ceil(pagosFiltrados.length / pagosRowsPerPage);
            if (pagosCurrentPage < totalPages) {
                pagosCurrentPage++;
                paginarPagos();
            }
        });
    }
});

// ==========================================
// FUNCIÓN GLOBAL: PERFIL DEL CAJERO (COPIADA DE GASTOS)
// ==========================================
window.abrirPerfilUsuario = (id_usuario) => {
    const token = localStorage.getItem('token');

    // Resetear UI
    document.getElementById('pu-tbody-gastos').innerHTML = '<tr><td colspan="4" class="text-center py-2">Cargando...</td></tr>';
    document.getElementById('pu-tbody-pagos').innerHTML = '<tr><td colspan="4" class="text-center py-2">Cargando...</td></tr>';

    // Eventos de las pestañas
    const tabGastosBtn = document.getElementById('pu-tab-gastos-btn');
    const tabPagosBtn = document.getElementById('pu-tab-pagos-btn');
    const tabGastos = document.getElementById('pu-tab-gastos');
    const tabPagos = document.getElementById('pu-tab-pagos');

    tabGastosBtn.onclick = () => {
        tabGastosBtn.className = 'px-4 py-2 font-medium text-primary border-b-2 border-primary';
        tabPagosBtn.className = 'px-4 py-2 font-medium text-on-surface-variant hover:text-primary';
        tabGastos.classList.remove('hidden'); tabPagos.classList.add('hidden');
    };
    tabPagosBtn.onclick = () => {
        tabPagosBtn.className = 'px-4 py-2 font-medium text-primary border-b-2 border-primary';
        tabGastosBtn.className = 'px-4 py-2 font-medium text-on-surface-variant hover:text-primary';
        tabPagos.classList.remove('hidden'); tabGastos.classList.add('hidden');
    };

    // Por defecto mostrar gastos
    tabGastosBtn.click();

    // Abrir el modal (usando el toggleModal local)
    toggleModal('perfil-usuario-modal', true);

    fetch(`http://localhost:4000/api/usuarios/${id_usuario}/historial`, {
        headers: { 'Authorization': `Bearer ${token}` }
    })
        .then(res => res.json())
        .then(data => {
            if (!data.usuario) {
                alert('Error al cargar perfil');
                return;
            }

            window.datosPerfilUsuarioExportacion = data;
            // Llenar cabecera
            document.getElementById('pu-iniciales').textContent = data.usuario.nombre.charAt(0) + data.usuario.apellido.charAt(0);
            document.getElementById('pu-nombre').textContent = `${data.usuario.nombre} ${data.usuario.apellido}`;
            document.getElementById('pu-username').textContent = `@${data.usuario.username}`;
            const nombresRoles = { 1: 'Administrador', 2: 'Tesorero', 3: 'Secretario', 4: 'Auditor' };
            document.getElementById('pu-rol').textContent = nombresRoles[Number(data.usuario.id_rol)] || 'Rol no definido';
            let permisosExtra = data.usuario.permisos_extra ?? [];
            if (typeof permisosExtra === 'string') {
                try { permisosExtra = JSON.parse(permisosExtra); } catch { permisosExtra = []; }
            }
            if (!Array.isArray(permisosExtra)) permisosExtra = [];
            const etiquetasPermisos = {
                'abonados.consultar':'Consultar abonados','abonados.crear':'Registrar abonados','abonados.editar':'Editar abonados','abonados.eliminar':'Desactivar abonados','abonados.reactivar':'Reactivar abonados',
                'cuentas.consultar':'Consultar cuentas','cuentas.crear':'Crear cuentas de servicio','cuentas.editar':'Editar cuentas de servicio','cuentas.desactivar':'Desactivar cuentas de servicio',
                'pagos.consultar':'Consultar pagos','pagos.registrar':'Registrar pagos','pagos.editar_propios':'Editar sus propios pagos','pagos.eliminar_propios':'Eliminar sus propios pagos','pagos.editar_todos':'Editar pagos de cualquier usuario','pagos.eliminar_todos':'Eliminar pagos de cualquier usuario',
                'gastos.consultar':'Consultar gastos','gastos.registrar':'Registrar gastos','gastos.editar_propios':'Editar sus propios gastos','gastos.eliminar_propios':'Eliminar sus propios gastos','gastos.editar_todos':'Editar gastos de cualquier usuario','gastos.eliminar_todos':'Eliminar gastos de cualquier usuario',
                'presupuesto.consultar':'Consultar presupuesto','presupuesto.modificar':'Modificar presupuesto','presupuesto.eliminar':'Eliminar planificación anual','reportes.consultar':'Consultar reportes','reportes.exportar':'Exportar reportes'
            };
            const seccionPermisos = document.getElementById('pu-permisos-section');
            const contenedorPermisos = document.getElementById('pu-permisos-extra');
            contenedorPermisos.innerHTML = permisosExtra.map(p => etiquetasPermisos[p] || p)
                .map(nombre => `<span class="inline-flex items-center rounded-full bg-primary/10 text-primary px-3 py-1 text-xs font-medium">${nombre}</span>`).join('');
            seccionPermisos.classList.toggle('hidden', permisosExtra.length === 0);

            // Filtros de año y rango de fechas para el historial del usuario.
            const tGastos = document.getElementById('pu-tbody-gastos');
            const tPagos = document.getElementById('pu-tbody-pagos');
            const usuarioSesion = JSON.parse(localStorage.getItem('usuario') || '{}');
            const puedeEliminarGastosTodos = Number(usuarioSesion.id_rol) === 1 || (usuarioSesion.permisos || []).includes('gastos.eliminar_todos');
            const puedeEliminarPagosTodos = Number(usuarioSesion.id_rol) === 1 || (usuarioSesion.permisos || []).includes('pagos.eliminar_todos');
            const puedeEliminarGastosPropios = (usuarioSesion.permisos || []).includes('gastos.eliminar_propios');
            const puedeEliminarPagosPropios = (usuarioSesion.permisos || []).includes('pagos.eliminar_propios');
            const filtroAnio = document.getElementById('pu-anio-filtro');
            const filtroDesde = document.getElementById('pu-desde-filtro');
            const filtroHasta = document.getElementById('pu-hasta-filtro');
            const fechaISO = valor => {
                const texto = String(valor ?? '').trim();
                const coincidencia = texto.match(/^(\d{4}-\d{2}-\d{2})/);
                if (coincidencia) return coincidencia[1];
                const fecha = new Date(texto);
                if (Number.isNaN(fecha.getTime())) return '';
                return [fecha.getFullYear(), String(fecha.getMonth()+1).padStart(2,'0'), String(fecha.getDate()).padStart(2,'0')].join('-');
            };
            const obtenerAnioRegistro = valor => {
                const fecha = fechaISO(valor);
                return fecha ? Number(fecha.slice(0,4)) : null;
            };
            const aniosDisponibles = [...new Set([
                ...(data.gastos || []).map(g => obtenerAnioRegistro(g.fecha)),
                ...(data.pagos || []).map(p => obtenerAnioRegistro(p.fecha_pago))
            ].filter(anio => Number.isInteger(anio)))].sort((a,b) => b-a);
            const anioActualPerfilUsuario = new Date().getFullYear();
            filtroAnio.innerHTML = [...new Set([anioActualPerfilUsuario,...aniosDisponibles])].map(anio => '<option value="'+anio+'">'+anio+'</option>').join('') + '<option value="personalizado">Personalizado</option>';
            const establecerRangoAnual = anio => {
                filtroDesde.value = anio+'-01-01';
                filtroHasta.value = anio+'-12-31';
            };
            filtroAnio.value = String(anioActualPerfilUsuario);
            establecerRangoAnual(anioActualPerfilUsuario);
            const formatearFecha = valor => {
                const fecha = fechaISO(valor);
                return fecha ? new Date(fecha+'T12:00:00').toLocaleDateString('es-HN') : '—';
            };
            const renderizarRegistrosUsuario = () => {
                const desde = filtroDesde.value;
                const hasta = filtroHasta.value;
                const dentroDelRango = valor => {
                    const fecha = fechaISO(valor);
                    return !!fecha && (!desde || fecha >= desde) && (!hasta || fecha <= hasta);
                };
                const gastosFiltrados = (data.gastos || []).filter(g => dentroDelRango(g.fecha));
                const pagosFiltrados = (data.pagos || []).filter(p => dentroDelRango(p.fecha_pago));
                const totalGastos = gastosFiltrados.reduce((total,gasto) => total+Number(gasto.monto||0),0);
                const totalPagos = pagosFiltrados.reduce((total,pago) => total+Number(pago.monto_pagado||0),0);
                document.getElementById('pu-total-gastos').textContent = 'L '+totalGastos.toFixed(2);
                document.getElementById('pu-total-pagos').textContent = 'L '+totalPagos.toFixed(2);
                tGastos.innerHTML = gastosFiltrados.length ? '' : '<tr><td colspan="4" class="text-center py-8 text-on-surface-variant">No hay gastos registrados en este período.</td></tr>';
                gastosFiltrados.forEach(g => {
                    const puedeEliminar = puedeEliminarGastosTodos || (puedeEliminarGastosPropios && Number(g.id_usuario)===Number(usuarioSesion.id_usuario));
                    tGastos.insertAdjacentHTML('beforeend','<tr class="border-b border-outline-variant/30 hover:bg-surface-container-low/50"><td class="py-3 px-3 whitespace-nowrap">'+formatearFecha(g.fecha)+'</td><td class="py-3 px-3">'+(g.titular||g.descripcion||'—')+'</td><td class="py-3 px-3 text-right text-error font-semibold whitespace-nowrap">L '+Number(g.monto||0).toFixed(2)+'</td><td class="py-3 px-3 text-right">'+(puedeEliminar?'<button class="text-error hover:underline" data-user-delete="gasto" data-id="'+g.id_gasto+'">Eliminar</button>':'—')+'</td></tr>');
                });
                tPagos.innerHTML = pagosFiltrados.length ? '' : '<tr><td colspan="4" class="text-center py-8 text-on-surface-variant">No hay pagos recibidos en este período.</td></tr>';
                pagosFiltrados.forEach(p => {
                    const puedeEliminar = puedeEliminarPagosTodos || (puedeEliminarPagosPropios && Number(p.id_usuario)===Number(usuarioSesion.id_usuario));
                    tPagos.insertAdjacentHTML('beforeend','<tr class="border-b border-outline-variant/30 hover:bg-surface-container-low/50"><td class="py-3 px-3 whitespace-nowrap">'+formatearFecha(p.fecha_pago)+'</td><td class="py-3 px-3">'+(p.numero_recibo||'—')+'</td><td class="py-3 px-3 text-right text-secondary font-semibold whitespace-nowrap">L '+Number(p.monto_pagado||0).toFixed(2)+'</td><td class="py-3 px-3 text-right">'+(puedeEliminar?'<button class="text-error hover:underline" data-user-delete="pago" data-id="'+p.id_pago+'">Eliminar</button>':'—')+'</td></tr>');
                });
            };
            filtroAnio.addEventListener('change', () => {
                if (filtroAnio.value !== 'personalizado') establecerRangoAnual(filtroAnio.value);
                renderizarRegistrosUsuario();
            });
            [filtroDesde,filtroHasta].forEach(input => input.addEventListener('change', () => {
                filtroAnio.value = 'personalizado';
                renderizarRegistrosUsuario();
            }));
            renderizarRegistrosUsuario();

            [tGastos, tPagos].forEach(tabla => {
                tabla.addEventListener('click', async event => {
                    const boton = event.target.closest('[data-user-delete]');
                    if (!boton || !tabla.contains(boton)) return;
                    const tipo = boton.dataset.userDelete;
                    const id = boton.dataset.id;
                    if (!confirm('¿Eliminar este '+tipo+'? Esta acción no se puede deshacer.')) return;
                    try {
                        const respuesta = await fetch('http://localhost:4000/api/'+(tipo==='pago'?'pagos':'gastos')+'/'+id, {
                            method: 'DELETE',
                            headers: { 'Authorization': 'Bearer '+token }
                        });
                        const resultado = await respuesta.json();
                        if (!respuesta.ok) throw new Error(resultado.error || 'No se pudo eliminar el registro');
                        window.abrirPerfilUsuario(id_usuario);
                    } catch (error) {
                        alert(error.message);
                    }
                });
            });
        })
        .catch(err => {
            console.error(err);
            alert('Error al cargar el historial del usuario');
        });
};
document.addEventListener('DOMContentLoaded', () => {
    const btnExportarPerfil = document.getElementById('btn-exportar-perfil');
    const usuarioExportPerfil = JSON.parse(localStorage.getItem('usuario') || '{}');
    const puedeExportarPerfil = Number(usuarioExportPerfil.id_rol) === 1 || (usuarioExportPerfil.permisos || []).includes('reportes.exportar');
    btnExportarPerfil?.classList.toggle('hidden', !puedeExportarPerfil);
    const modalExportarPerfil = document.getElementById('exportar-perfil-modal');
    const cerrar = () => toggleModal('exportar-perfil-modal', false);
    btnExportarPerfil?.addEventListener('click', () => toggleModal('exportar-perfil-modal', true));
    document.getElementById('cerrar-exportar-perfil')?.addEventListener('click', cerrar);
    document.getElementById('cancelar-exportar-perfil')?.addEventListener('click', cerrar);
    document.getElementById('confirmar-exportar-perfil')?.addEventListener('click', () => {
        const datos = window.datosPerfilAbonadoExportacion;
        if (!datos) return alert('Primero abre el perfil de un abonado.');
        const desde = document.getElementById('perfil-export-desde').value;
        const hasta = document.getElementById('perfil-export-hasta').value;
        const incluirInfo = document.getElementById('perfil-export-info').checked;
        const incluirPeriodos = document.getElementById('perfil-export-periodos').checked;
        const incluirPagos = document.getElementById('perfil-export-pagos').checked;
        if (!incluirInfo && !incluirPeriodos && !incluirPagos) return alert('Selecciona al menos una sección.');
        const residente = datos.residente;
        const historial = (datos.estado.historial || []).filter(p => {
            const periodo = `${p.anio}-${String(p.mes).padStart(2,'0')}`;
            const desdeMes = desde ? desde.slice(0,7) : '';
            const hastaMes = hasta ? hasta.slice(0,7) : '';
            return (!desdeMes || periodo >= desdeMes) && (!hastaMes || periodo <= hastaMes);
        });
        const pagos = (datos.pagos || []).filter(p => {
            const fecha = String(p.fecha_pago || '').slice(0,10);
            return (!desde || fecha >= desde) && (!hasta || fecha <= hasta);
        });
        const esc = v => String(v ?? '—').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
        const money = v => `L ${Number(v||0).toLocaleString('es-HN',{minimumFractionDigits:2,maximumFractionDigits:2})}`;
        const fmt = v => v ? new Date(`${String(v).slice(0,10)}T12:00:00`).toLocaleDateString('es-HN') : '—';
        const seccionInfo = incluirInfo ? `<section><h2>Datos del abonado</h2><p><b>Nombre:</b> ${esc(residente.nombres)} ${esc(residente.apellidos)}</p><p><b>Cuenta:</b> ${esc(residente.numero_cuenta)}</p><p><b>Dirección:</b> ${esc(residente.direccion)}</p><p><b>Teléfono:</b> ${esc(residente.telefono)}</p><p><b>Estado actual:</b> ${esc(datos.estado.resumen.estado)}</p><p><b>Saldo pendiente actual:</b> ${money(datos.estado.resumen.total_pendiente)}</p></section>` : '';
        const seccionPeriodos = incluirPeriodos ? `<section><h2>Estado de períodos</h2><table><thead><tr><th>Período</th><th>Cuota</th><th>Pagado</th><th>Saldo</th><th>Estado</th></tr></thead><tbody>${historial.map(p=>{const esperado=Number(p.monto_esperado||0),pagado=Number(p.monto_pagado||0);return `<tr><td>${p.mes}/${p.anio}</td><td>${money(esperado)}</td><td>${money(pagado)}</td><td>${money(Math.max(0,esperado-pagado))}</td><td>${pagado>=esperado?'Pagado':pagado>0?'Parcial':'Pendiente'}</td></tr>`}).join('')}</tbody></table></section>` : '';
        const seccionPagos = incluirPagos ? `<section><h2>Historial de pagos</h2><table><thead><tr><th>Fecha</th><th>Recibo</th><th>Período</th><th>Monto</th></tr></thead><tbody>${pagos.map(p=>`<tr><td>${fmt(p.fecha_pago)}</td><td>${esc(p.numero_recibo)}</td><td>${p.mes}/${p.anio}</td><td>${money(p.monto_pagado)}</td></tr>`).join('')}</tbody></table></section>` : '';
        const ventana = window.open('', '_blank');
        if (!ventana) return alert('Permite las ventanas emergentes para generar el PDF.');
        ventana.document.write(`<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Estado de cuenta - ${esc(residente.nombres)} ${esc(residente.apellidos)}</title><style>body{font-family:Arial,sans-serif;color:#1f2937;padding:28px}h1{margin-bottom:4px}h2{font-size:16px;margin-top:24px;border-bottom:1px solid #cbd5e1;padding-bottom:6px}p{font-size:13px;margin:6px 0}table{width:100%;border-collapse:collapse;margin-top:10px;font-size:11px}th,td{padding:8px;border-bottom:1px solid #e5e7eb;text-align:left}th{background:#f1f5f9}@media print{body{padding:0}}</style></head><body><h1>Estado de cuenta del abonado</h1><p>Sistema Integral de Gestión Puerto Escondido · Generado: ${new Date().toLocaleDateString('es-HN')}</p><p>Rango del informe: ${desde||'Inicio'} — ${hasta||'Actualidad'}</p>${seccionInfo}${seccionPeriodos}${seccionPagos}</body></html>`);
        ventana.document.close(); cerrar(); ventana.focus(); ventana.print();
    });
    document.getElementById('confirmar-exportar-perfil-excel')?.addEventListener('click', () => {
        const datos = window.datosPerfilAbonadoExportacion;
        if (!datos) return alert('Primero abre el perfil de un abonado.');
        if (!window.XLSX) return alert('No se pudo cargar el módulo de Excel.');
        const desde = document.getElementById('perfil-export-desde').value, hasta = document.getElementById('perfil-export-hasta').value;
        const incluirInfo = document.getElementById('perfil-export-info').checked, incluirPeriodos = document.getElementById('perfil-export-periodos').checked, incluirPagos = document.getElementById('perfil-export-pagos').checked;
        if (!incluirInfo && !incluirPeriodos && !incluirPagos) return alert('Selecciona al menos una sección.');
        const residente = datos.residente, libro = XLSX.utils.book_new();
        const periodoEnRango = p => { const key = `${p.anio}-${String(p.mes).padStart(2,'0')}`; return (!desde||key>=desde.slice(0,7))&&(!hasta||key<=hasta.slice(0,7)); };
        const pagoEnRango = p => { const key=String(p.fecha_pago||'').slice(0,10); return (!desde||key>=desde)&&(!hasta||key<=hasta); };
        if (incluirInfo) XLSX.utils.book_append_sheet(libro, XLSX.utils.json_to_sheet([{
            'Nombre': `${residente.nombres} ${residente.apellidos}`, 'Cuenta': residente.numero_cuenta, 'Dirección': residente.direccion,
            'Teléfono': residente.telefono, 'Estado': datos.estado.resumen.estado, 'Saldo pendiente (L)': Number(datos.estado.resumen.total_pendiente||0)
        }]), 'Abonado');
        if (incluirPeriodos) XLSX.utils.book_append_sheet(libro, XLSX.utils.json_to_sheet((datos.estado.historial||[]).filter(periodoEnRango).map(p => {
            const cuota=Number(p.monto_esperado||0), pagado=Number(p.monto_pagado||0);
            return {'Mes':p.mes,'Año':p.anio,'Cuota (L)':cuota,'Pagado (L)':pagado,'Saldo (L)':Math.max(0,cuota-pagado),'Estado':pagado>=cuota?'Pagado':pagado>0?'Parcial':'Pendiente'};
        })), 'Periodos');
        if (incluirPagos) XLSX.utils.book_append_sheet(libro, XLSX.utils.json_to_sheet((datos.pagos||[]).filter(pagoEnRango).map(p=>({'Fecha':String(p.fecha_pago||'').slice(0,10),'Recibo':p.numero_recibo||'','Mes':p.mes,'Año':p.anio,'Monto (L)':Number(p.monto_pagado||0)}))), 'Pagos');
        XLSX.writeFile(libro, `SIGPE_Estado_Cuenta_${residente.apellidos||'Abonado'}_${new Date().toISOString().slice(0,10)}.xlsx`);
        cerrar();
    });
});

document.addEventListener('DOMContentLoaded', () => {
    const usuarioExportResidentes = JSON.parse(localStorage.getItem('usuario') || '{}');
    const puedeExportarReporteResidentes = Number(usuarioExportResidentes.id_rol) === 1 || (usuarioExportResidentes.permisos || []).includes('reportes.exportar');
    const abrir = document.getElementById('btn-exportar-reporte');
    abrir?.classList.toggle('hidden', !puedeExportarReporteResidentes);
    const cerrar = () => toggleModal('exportar-residentes-modal', false);
    abrir?.addEventListener('click', () => {
        document.getElementById('residentes-export-desde').value = '';
        document.getElementById('residentes-export-hasta').value = '';
        toggleModal('exportar-residentes-modal', true);
    });
    document.getElementById('cerrar-exportar-residentes')?.addEventListener('click', cerrar);
    document.getElementById('cancelar-exportar-residentes')?.addEventListener('click', cerrar);
    document.getElementById('confirmar-exportar-residentes')?.addEventListener('click', () => {
        const residentesBase = window.datosResidentesExportacion || [];
        const pagosBase = window.datosPagosExportacion || [];
        const desde = document.getElementById('residentes-export-desde').value;
        const hasta = document.getElementById('residentes-export-hasta').value;
        const incluirDirectorio = document.getElementById('residentes-export-directorio').checked;
        const incluirPagos = document.getElementById('residentes-export-pagos').checked;
        if (!incluirDirectorio && !incluirPagos) return alert('Selecciona al menos una sección.');
        const fechaValida = f => {const fecha=String(f||'').slice(0,10);return (!desde||fecha>=desde)&&(!hasta||fecha<=hasta);};
        const residentes = residentesBase;
        const pagos = pagosBase.filter(p => fechaValida(p.fecha_pago));
        const esc = v => String(v ?? '—').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
        const money = v => `L ${Number(v||0).toLocaleString('es-HN',{minimumFractionDigits:2,maximumFractionDigits:2})}`;
        const fmt = v => v ? new Date(`${String(v).slice(0,10)}T12:00:00`).toLocaleDateString('es-HN') : '—';
        const directorio = incluirDirectorio ? `<section><h2>Directorio y estado de deuda</h2><table><thead><tr><th>Residente</th><th>Cuenta</th><th>Dirección</th><th>Teléfono</th><th>Deuda total</th><th>Deuda vencida</th><th>Último pago</th></tr></thead><tbody>${residentes.map(r=>`<tr><td>${esc(r.nombre_completo)}</td><td>${esc(r.numero_cuenta)}</td><td>${esc(r.direccion)}</td><td>${esc(r.telefono)}</td><td>${money(r.deuda_total)}</td><td>${money(r.deuda_mora)}</td><td>${fmt(r.ultimo_pago)}</td></tr>`).join('')}</tbody></table></section>` : '';
        const historial = incluirPagos ? `<section><h2>Historial de pagos</h2><table><thead><tr><th>Fecha</th><th>Recibo</th><th>Residente</th><th>Cuenta</th><th>Período</th><th>Cajero</th><th>Monto</th></tr></thead><tbody>${pagos.map(p=>`<tr><td>${fmt(p.fecha_pago)}</td><td>${esc(p.numero_recibo)}</td><td>${esc(p.nombre_abonado)}</td><td>${esc(p.numero_cuenta)}</td><td>${p.periodo_mes}/${p.periodo_anio}</td><td>${esc(p.nombre_cajero)}</td><td>${money(p.monto_pagado)}</td></tr>`).join('')}</tbody></table></section>` : '';
        const ventana = window.open('', '_blank');
        if (!ventana) return alert('Permite las ventanas emergentes para generar el PDF.');
        ventana.document.write(`<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Reporte de residentes y pagos</title><style>body{font-family:Arial,sans-serif;color:#1f2937;padding:28px}h1{margin-bottom:4px}h2{font-size:16px;margin-top:24px;border-bottom:1px solid #cbd5e1;padding-bottom:6px}p{font-size:13px}table{width:100%;border-collapse:collapse;margin-top:10px;font-size:10px}th,td{padding:7px;border-bottom:1px solid #e5e7eb;text-align:left}th{background:#f1f5f9}@media print{body{padding:0}}</style></head><body><h1>Reporte de residentes y pagos</h1><p>Sistema Integral de Gestión Puerto Escondido · Generado: ${new Date().toLocaleDateString('es-HN')}</p><p>Rango de pagos: ${desde||'Inicio'} — ${hasta||'Actualidad'}</p>${directorio}${historial}</body></html>`);
        ventana.document.close(); cerrar(); ventana.focus(); ventana.print();
    });
    document.getElementById('confirmar-exportar-residentes-excel')?.addEventListener('click', () => {
        const residentes = window.datosResidentesExportacion || [];
        const pagosBase = window.datosPagosExportacion || [];
        const desde = document.getElementById('residentes-export-desde').value;
        const hasta = document.getElementById('residentes-export-hasta').value;
        const dentro = f => { const fecha=String(f||'').slice(0,10); return (!desde||fecha>=desde)&&(!hasta||fecha<=hasta); };
        const incluirDirectorio = document.getElementById('residentes-export-directorio').checked;
        const incluirPagos = document.getElementById('residentes-export-pagos').checked;
        if (!incluirDirectorio && !incluirPagos) return alert('Selecciona al menos una sección.');
        if (!window.XLSX) return alert('No se pudo cargar el módulo de Excel.');
        const libro = XLSX.utils.book_new();
        if (incluirDirectorio) XLSX.utils.book_append_sheet(libro, XLSX.utils.json_to_sheet(residentes.map(r => ({
            'Residente': r.nombre_completo, 'Cuenta': r.numero_cuenta, 'Dirección': r.direccion, 'Teléfono': r.telefono,
            'Deuda total (L)': Number(r.deuda_total||0), 'Deuda vencida (L)': Number(r.deuda_mora||0), 'Último pago': r.ultimo_pago || ''
        }))), 'Directorio');
        if (incluirPagos) XLSX.utils.book_append_sheet(libro, XLSX.utils.json_to_sheet(pagosBase.filter(p=>dentro(p.fecha_pago)).map(p => ({
            'Fecha': String(p.fecha_pago||'').slice(0,10), 'Recibo': p.numero_recibo||'', 'Residente': p.nombre_abonado,
            'Cuenta': p.numero_cuenta, 'Período': `${p.periodo_mes}/${p.periodo_anio}`, 'Cajero': p.nombre_cajero, 'Monto (L)': Number(p.monto_pagado||0)
        }))), 'Pagos');
        XLSX.writeFile(libro, `SIGPE_Residentes_Pagos_${new Date().toISOString().slice(0,10)}.xlsx`);
        cerrar();
    });
});

document.addEventListener('DOMContentLoaded', () => {
    const parametros = new URLSearchParams(window.location.search);
    if (parametros.get('tab') === 'pagos') {
        document.getElementById('main-tab-pagos')?.click();
    }
});

document.addEventListener('DOMContentLoaded', () => {
    const botonExportar = document.getElementById('btn-exportar-perfil-usuario-pagos');
    const usuarioActual = JSON.parse(localStorage.getItem('usuario') || '{}');
    const puedeExportar = Number(usuarioActual.id_rol) === 1 || (usuarioActual.permisos || []).includes('reportes.exportar');
    botonExportar?.classList.toggle('hidden', !puedeExportar);
    botonExportar?.addEventListener('click', () => {
        const datos = window.datosPerfilUsuarioExportacion;
        if (!datos?.usuario) return alert('Primero abre el perfil de un usuario.');
        const desde = document.getElementById('pu-desde-filtro')?.value || '';
        const hasta = document.getElementById('pu-hasta-filtro')?.value || '';
        const dentro = fecha => {
            const valor = String(fecha || '').slice(0, 10);
            return !!valor && (!desde || valor >= desde) && (!hasta || valor <= hasta);
        };
        const gastos = (datos.gastos || []).filter(g => dentro(g.fecha));
        const pagos = (datos.pagos || []).filter(p => dentro(p.fecha_pago));
        const esc = valor => String(valor ?? '—').replace(/[&<>"']/g, caracter => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[caracter]));
        const fecha = valor => valor ? new Date(String(valor).slice(0,10)+'T12:00:00').toLocaleDateString('es-HN') : '—';
        const dinero = valor => 'L '+Number(valor || 0).toLocaleString('es-HN',{minimumFractionDigits:2,maximumFractionDigits:2});
        const nombre = esc((datos.usuario.nombre || '')+' '+(datos.usuario.apellido || ''));
        const htmlGastos = gastos.map(g => '<tr><td>'+fecha(g.fecha)+'</td><td>'+esc(g.titular || g.descripcion)+'</td><td>'+esc(g.nombre_categoria)+'</td><td>'+dinero(g.monto)+'</td></tr>').join('');
        const htmlPagos = pagos.map(p => '<tr><td>'+fecha(p.fecha_pago)+'</td><td>'+esc(p.numero_recibo)+'</td><td>'+esc(p.nombre_abonado || p.nombre_residente || '—')+'</td><td>'+dinero(p.monto_pagado)+'</td></tr>').join('');
        const ventana = window.open('', '_blank');
        if (!ventana) return alert('Permite las ventanas emergentes para generar el PDF.');
        ventana.document.write(`<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Actividad del usuario</title><style>body{font-family:Arial,sans-serif;color:#1f2937;padding:28px}h1{margin:0 0 4px}h2{font-size:16px;margin:24px 0 8px;border-bottom:1px solid #cbd5e1;padding-bottom:6px}p{font-size:13px;margin:5px 0}table{width:100%;border-collapse:collapse;margin-top:8px;font-size:11px}th,td{padding:8px;border-bottom:1px solid #e5e7eb;text-align:left}th{background:#f1f5f9}@media print{body{padding:0}}</style></head><body><h1>Actividad del usuario</h1><p>Sistema Integral de Gestión Puerto Escondido</p><p><b>Usuario:</b> ${nombre} · <b>Cuenta:</b> @${esc(datos.usuario.username)}</p><p><b>Rol:</b> ${esc(({1:'Administrador',2:'Tesorero',3:'Secretario',4:'Auditor'})[Number(datos.usuario.id_rol)] || 'No definido')}</p><p><b>Período:</b> ${desde ? fecha(desde) : 'Inicio'} — ${hasta ? fecha(hasta) : 'Actualidad'}</p><p><b>Total gastos:</b> ${dinero(gastos.reduce((s,g)=>s+Number(g.monto||0),0))} · <b>Total pagos:</b> ${dinero(pagos.reduce((s,p)=>s+Number(p.monto_pagado||0),0))}</p><h2>Gastos registrados</h2><table><thead><tr><th>Fecha</th><th>Concepto</th><th>Categoría</th><th>Monto</th></tr></thead><tbody>${htmlGastos || '<tr><td colspan="4">Sin gastos en el período</td></tr>'}</tbody></table><h2>Pagos recibidos</h2><table><thead><tr><th>Fecha</th><th>Recibo</th><th>Residente</th><th>Monto</th></tr></thead><tbody>${htmlPagos || '<tr><td colspan="4">Sin pagos en el período</td></tr>'}</tbody></table></body></html>`);
        ventana.document.close();
        ventana.focus();
        ventana.print();
    });
});
