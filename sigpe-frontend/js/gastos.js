// js/gastos.js

const toggleModalGasto = (modalId, show) => {
    const modal = document.getElementById(modalId);
    if (!modal) return;
    if (show) { modal.classList.remove('hidden'); modal.classList.add('flex'); }
    else { modal.classList.add('hidden'); modal.classList.remove('flex'); }
};

document.addEventListener('DOMContentLoaded', async () => {
    const token = localStorage.getItem('token');
    const usuarioLogueado = JSON.parse(localStorage.getItem('usuario'));
    const tablaBody = document.getElementById('tabla-gastos-body');

    // Filtros
    const searchInput = document.getElementById('search-gastos');
    const filtroInicio = document.getElementById('filtro-gasto-inicio');
    const filtroFin = document.getElementById('filtro-gasto-fin');
    const filtroAnioGastos = document.getElementById('filtro-gasto-anio');
    const btnLimpiarFiltros = document.getElementById('btn-limpiar-filtros');
    const btnExportar = document.getElementById('btn-exportar-gastos');
    const puedeExportarGastos = Number(usuarioLogueado?.id_rol) === 1 || (usuarioLogueado?.permisos || []).includes('reportes.exportar');
    btnExportar?.classList.toggle('hidden', !puedeExportarGastos);

    // Filtro de Cajero
    const btnDropdownCajero = document.getElementById('dropdown-cajero-btn');
    const menuDropdownCajero = document.getElementById('dropdown-cajero-menu');
    const listaCajerosCheck = document.getElementById('lista-cajeros-check');
    const btnTextCajero = document.getElementById('cajero-btn-text');
    let cajerosSeleccionados = [];

    // Filtro de Categoría
    const btnDropdownCategoria = document.getElementById('dropdown-categoria-btn');
    const menuDropdownCategoria = document.getElementById('dropdown-categoria-menu');
    const listaCategoriasCheck = document.getElementById('lista-categorias-check');
    const btnTextCategoria = document.getElementById('categoria-btn-text');
    let categoriasSeleccionadas = [];

    // Paginación
    const rowsPerPageSelect = document.getElementById('rows-per-page-gastos');
    const btnPrev = document.getElementById('btn-prev-gastos');
    const btnNext = document.getElementById('btn-next-gastos');
    const paginationText = document.getElementById('pagination-text-gastos');

    let todosLosGastos = [];
    let categoriasDisponibles = [];
    let gastosFiltrados = [];
    let currentPage = 1;
    let rowsPerPage = 15;

    // --- 1. CARGAR DATOS ---
    const cargarGastos = async () => {
        try {
            tablaBody.innerHTML = '<tr><td colspan="6" class="text-center py-8 text-on-surface-variant"><span class="material-symbols-outlined animate-spin">refresh</span> Cargando gastos...</td></tr>';

            const res = await fetch('http://localhost:4000/api/gastos', {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (!res.ok) throw new Error('Error al cargar gastos');

            todosLosGastos = await res.json();

            poblarFiltros(todosLosGastos);
            if (filtroAnioGastos) {
                const anios=[...new Set(todosLosGastos.map(g=>Number(String(g.fecha||'').slice(0,4))).filter(Number.isInteger))].sort((a,b)=>b-a);
                const actual=new Date().getFullYear();
                filtroAnioGastos.innerHTML=[actual,...anios.filter(a=>a!==actual)].map(a=>`<option value="${a}">${a}</option>`).join('')+'<option value="personalizado">Período personalizado</option>';
                filtroAnioGastos.value=String(actual); filtroInicio.value=`${actual}-01-01`; filtroFin.value=`${actual}-12-31`;
            }
            aplicarFiltros();
        } catch (error) {
            console.error(error);
            tablaBody.innerHTML = `<tr><td colspan="6" class="text-center py-4 text-error">Error al cargar datos</td></tr>`;
        }
    };

    // --- 2. POBLAR FILTROS DINÁMICOS ---
    const poblarFiltros = (gastos) => {
        // Poblar Cajeros
        const cajerosUnicos = [];
        gastos.forEach(g => {
            if (!cajerosUnicos.find(c => c.id_usuario === g.id_usuario)) {
                cajerosUnicos.push({ id_usuario: g.id_usuario, nombre: g.nombre_cajero });
            }
        });
        cajerosUnicos.sort((a, b) => a.nombre.localeCompare(b.nombre));

        listaCajerosCheck.innerHTML = cajerosUnicos.map(c => `
            <label class="flex items-center gap-2 p-1.5 hover:bg-surface-container-low rounded cursor-pointer">
                <input type="checkbox" value="${c.id_usuario}" class="chk-cajero w-4 h-4 text-primary rounded border-outline-variant focus:ring-primary">
                <span class="text-sm text-on-surface">${c.nombre}</span>
            </label>
        `).join('');

        listaCajerosCheck.querySelectorAll('.chk-cajero').forEach(chk => {
            chk.addEventListener('change', () => {
                cajerosSeleccionados = Array.from(listaCajerosCheck.querySelectorAll('.chk-cajero:checked')).map(c => parseInt(c.value));
                actualizarTextoBotonCajero(cajerosUnicos);
                aplicarFiltros();
            });
        });

        // Poblar Categorías
        const categoriasUnicas = [...new Set(gastos.map(g => g.nombre_categoria).filter(Boolean))].sort();

        listaCategoriasCheck.innerHTML = categoriasUnicas.map(cat => `
            <label class="flex items-center gap-2 p-1.5 hover:bg-surface-container-low rounded cursor-pointer">
                <input type="checkbox" value="${cat}" class="chk-categoria w-4 h-4 text-primary rounded border-outline-variant focus:ring-primary">
                <span class="text-sm text-on-surface">${cat}</span>
            </label>
        `).join('');

        listaCategoriasCheck.querySelectorAll('.chk-categoria').forEach(chk => {
            chk.addEventListener('change', () => {
                categoriasSeleccionadas = Array.from(listaCategoriasCheck.querySelectorAll('.chk-categoria:checked')).map(c => c.value);
                actualizarTextoBotonCategoria();
                aplicarFiltros();
            });
        });
    };

    const actualizarTextoBotonCajero = (listaOriginal) => {
        if (cajerosSeleccionados.length === 0) btnTextCajero.textContent = "Todos los cajeros";
        else if (cajerosSeleccionados.length === 1) {
            const nombre = listaOriginal.find(c => c.id_usuario === cajerosSeleccionados[0]).nombre;
            btnTextCajero.textContent = nombre;
        } else btnTextCajero.textContent = `${cajerosSeleccionados.length} cajeros seleccionados`;
    };

    const actualizarTextoBotonCategoria = () => {
        if (categoriasSeleccionadas.length === 0) btnTextCategoria.textContent = "Todas las categorías";
        else if (categoriasSeleccionadas.length === 1) btnTextCategoria.textContent = categoriasSeleccionadas[0];
        else btnTextCategoria.textContent = `${categoriasSeleccionadas.length} categorías seleccionadas`;
    };

    // --- Control de Dropdowns ---
    if (btnDropdownCajero) {
        btnDropdownCajero.addEventListener('click', (e) => {
            e.stopPropagation();
            menuDropdownCajero.classList.toggle('hidden');
            menuDropdownCategoria.classList.add('hidden');
        });
    }
    if (btnDropdownCategoria) {
        btnDropdownCategoria.addEventListener('click', (e) => {
            e.stopPropagation();
            menuDropdownCategoria.classList.toggle('hidden');
            menuDropdownCajero.classList.add('hidden');
        });
    }
    document.addEventListener('click', (e) => {
        if (!menuDropdownCajero.contains(e.target) && !btnDropdownCajero.contains(e.target)) menuDropdownCajero.classList.add('hidden');
        if (!menuDropdownCategoria.contains(e.target) && !btnDropdownCategoria.contains(e.target)) menuDropdownCategoria.classList.add('hidden');
    });


    // --- 3. TARJETAS DINÁMICAS ---
    const calcularTarjetas = (gastos) => {
        const fInicio = filtroInicio.value;
        const fFin = filtroFin.value;

        let titulo = "Total Mes Actual";
        let subtitulo = "registros este mes";
        let tituloDesglose = "Desglose por Categoría (Mes Actual)";

        if (fInicio || fFin) {
            titulo = "Total del Rango";
            subtitulo = "registros en el rango";
            tituloDesglose = "Desglose por Categoría (Rango)";
        } else {
            const hoy = new Date();
            const mesActual = hoy.getMonth();
            const anioActual = hoy.getFullYear();

            gastos = gastos.filter(g => {
                const fecha = new Date(g.fecha);
                fecha.setMinutes(fecha.getMinutes() + fecha.getTimezoneOffset());
                return fecha.getMonth() === mesActual && fecha.getFullYear() === anioActual;
            });
        }

        document.getElementById('titulo-total-gastos').textContent = titulo;
        document.getElementById('titulo-desglose').textContent = tituloDesglose;

        const total = gastos.reduce((sum, g) => sum + Number(g.monto), 0);
        document.getElementById('gasto-total-mes').textContent = `L ${total.toFixed(2)}`;
        document.getElementById('gasto-cantidad-mes').textContent = `${gastos.length} ${subtitulo}`;

        const categorias = {};
        gastos.forEach(g => {
            const cat = g.nombre_categoria || 'Sin Categoría';
            categorias[cat] = (categorias[cat] || 0) + Number(g.monto);
        });

        const barraHTML = [];
        const leyendaHTML = [];
        const colores = ['bg-primary', 'bg-tertiary', 'bg-secondary-container', 'bg-error', 'bg-outline-variant'];

        let indexColor = 0;
        for (const [cat, monto] of Object.entries(categorias)) {
            const porcentaje = total > 0 ? (monto / total) * 100 : 0;
            const color = colores[indexColor % colores.length];

            barraHTML.push(`<div class="${color} h-full transition-all" style="width: ${porcentaje}%;" title="${cat} - ${porcentaje.toFixed(1)}%"></div>`);
            leyendaHTML.push(`
                <div class="flex items-center gap-1.5">
                    <div class="w-2.5 h-2.5 rounded-full ${color} shrink-0"></div>
                    <span class="font-body-sm text-xs sm:text-body-sm text-on-surface-variant">${cat} (${porcentaje.toFixed(0)}%)</span>
                </div>
            `);
            indexColor++;
        }
        document.getElementById('barra-categorias').innerHTML = barraHTML.join('') || '<div class="w-full text-center text-xs text-on-surface-variant pt-1">Sin datos</div>';
        document.getElementById('leyenda-categorias').innerHTML = leyendaHTML.join('');
    };

    // --- 4. FILTRAR Y PAGINAR ---
    const aplicarFiltros = () => {
        const texto = searchInput.value.toLowerCase().trim();
        const fInicio = filtroInicio.value;
        const fFin = filtroFin.value;

        gastosFiltrados = todosLosGastos.filter(g => {
            const cumpleTexto = g.descripcion.toLowerCase().includes(texto) || (g.nombre_categoria && g.nombre_categoria.toLowerCase().includes(texto));

            let cumpleFecha = true;
            const fechaGasto = new Date(g.fecha).toISOString().split('T')[0];
            if (fInicio && fechaGasto < fInicio) cumpleFecha = false;
            if (fFin && fechaGasto > fFin) cumpleFecha = false;

            let cumpleCajero = true;
            if (cajerosSeleccionados.length > 0) cumpleCajero = cajerosSeleccionados.includes(g.id_usuario);

            let cumpleCategoria = true;
            if (categoriasSeleccionadas.length > 0) cumpleCategoria = categoriasSeleccionadas.includes(g.nombre_categoria);

            return cumpleTexto && cumpleFecha && cumpleCajero && cumpleCategoria;
        });

        calcularTarjetas(gastosFiltrados);

        currentPage = 1;
        paginarYRenderizar();
    };

    if (searchInput) searchInput.addEventListener('input', aplicarFiltros);
    if (filtroFin) filtroFin.addEventListener('change', () => { if(filtroAnioGastos) filtroAnioGastos.value='personalizado'; aplicarFiltros(); });
    if (filtroInicio) filtroInicio.addEventListener('change', () => { if(filtroAnioGastos) filtroAnioGastos.value='personalizado'; aplicarFiltros(); });
    filtroAnioGastos?.addEventListener('change',()=>{if(filtroAnioGastos.value!=='personalizado'){const a=filtroAnioGastos.value;filtroInicio.value=`${a}-01-01`;filtroFin.value=`${a}-12-31`;}aplicarFiltros();});

    // Botón de Limpiar Todo
    if (btnLimpiarFiltros) {
        btnLimpiarFiltros.addEventListener('click', () => {
            // Limpiar fechas
            const anioActual=new Date().getFullYear();
            if(filtroAnioGastos) filtroAnioGastos.value=String(anioActual);
            filtroInicio.value = `${anioActual}-01-01`;
            filtroFin.value = `${anioActual}-12-31`;

            // Limpiar buscador
            searchInput.value = '';

            // Limpiar cajeros
            listaCajerosCheck.querySelectorAll('.chk-cajero').forEach(chk => chk.checked = false);
            cajerosSeleccionados = [];
            btnTextCajero.textContent = "Todos los cajeros";

            // Limpiar categorías
            listaCategoriasCheck.querySelectorAll('.chk-categoria').forEach(chk => chk.checked = false);
            categoriasSeleccionadas = [];
            btnTextCategoria.textContent = "Todas las categorías";

            // Aplicar filtros (lo que recalcula todo a su estado original)
            aplicarFiltros();
        });
    }

    // --- 5. PAGINACIÓN ---
    if (rowsPerPageSelect) {
        rowsPerPageSelect.addEventListener('change', (e) => {
            rowsPerPage = parseInt(e.target.value);
            currentPage = 1;
            paginarYRenderizar();
        });
    }
    if (btnPrev) btnPrev.addEventListener('click', () => { if (currentPage > 1) { currentPage--; paginarYRenderizar(); } });
    if (btnNext) btnNext.addEventListener('click', () => {
        const totalPages = rowsPerPage === -1 ? 1 : Math.ceil(gastosFiltrados.length / rowsPerPage);
        if (currentPage < totalPages) { currentPage++; paginarYRenderizar(); }
    });

    const paginarYRenderizar = () => {
        const totalRegistros = gastosFiltrados.length;
        const totalPages = rowsPerPage === -1 ? 1 : Math.ceil(totalRegistros / rowsPerPage);
        let start = (currentPage - 1) * rowsPerPage;
        let end = rowsPerPage === -1 ? totalRegistros : start + rowsPerPage;
        const datosPagina = rowsPerPage === -1 ? gastosFiltrados : gastosFiltrados.slice(start, end);

        if (paginationText) {
            if (totalRegistros === 0) paginationText.textContent = `Mostrando 0 de 0 gastos`;
            else {
                const displayStart = start + 1;
                const displayEnd = Math.min(end, totalRegistros);
                paginationText.textContent = `Mostrando ${displayStart} a ${displayEnd} de ${totalRegistros} gastos`;
            }
        }

        if (btnPrev) btnPrev.disabled = currentPage === 1;
        if (btnNext) btnNext.disabled = currentPage === totalPages || totalPages === 0;

        renderizarTabla(datosPagina);
    };

    // --- 6. RENDERIZAR TABLA (Con Seguridad) ---
    const renderizarTabla = (datos) => {
        if (!tablaBody) return;
        tablaBody.innerHTML = '';

        if (datos.length === 0) {
            tablaBody.innerHTML = `<tr><td colspan="6" class="text-center py-8 text-on-surface-variant">No se encontraron gastos.</td></tr>`;
            return;
        }

        datos.forEach(gasto => {
            const fecha = new Date(gasto.fecha);
            fecha.setMinutes(fecha.getMinutes() + fecha.getTimezoneOffset());
            const fechaFormateada = fecha.toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric' });

            const fila = `
                <tr class="hover:bg-surface-container-low/50 transition-colors">
                    <td class="py-3.5 px-6 max-w-[200px] truncate">
                        <p class="font-medium text-on-surface truncate" title="${gasto.titular}">${gasto.titular}</p>
                    </td>
                    <td class="py-3.5 px-6 whitespace-nowrap">
                        <span class="inline-flex items-center gap-1 bg-surface-container px-2 py-1 rounded-md text-primary font-medium text-xs">
                            <span class="material-symbols-outlined text-[14px]">label</span>
                            ${gasto.nombre_categoria || 'General'}
                        </span>
                    </td>
                    <td class="py-3.5 px-6 whitespace-nowrap text-on-surface-variant">${fechaFormateada}</td>
                    <td class="py-3.5 px-6 whitespace-nowrap">
                        <button onclick="abrirPerfilUsuario(${gasto.id_usuario})" class="text-primary hover:underline font-medium text-sm transition-colors" title="Ver historial de este usuario">
                            ${gasto.nombre_cajero}
                        </button>
                    </td>
                    <td class="py-3.5 px-6 text-right tabular-nums font-semibold text-error whitespace-nowrap">-L ${Number(gasto.monto).toFixed(2)}</td>
                    <td class="py-3.5 px-6 text-center whitespace-nowrap">
                        <div class="flex items-center justify-center gap-1">
                            <button onclick="verDetallesGasto(${gasto.id_gasto})" class="p-1.5 text-on-surface-variant hover:text-primary hover:bg-surface-container rounded-lg transition-colors" title="Ver Detalles">
                                <span class="material-symbols-outlined text-[18px]">visibility</span>
                            </button>
                        </div>
                    </td>
                </tr>
            `;
            tablaBody.insertAdjacentHTML('beforeend', fila);
        });
    };

    // --- 7. EXPORTAR REPORTE PERSONALIZADO ---
    const modalExportarGastos = document.getElementById('exportar-gastos-modal');
    const cerrarExportacionGastos = () => toggleModalGasto('exportar-gastos-modal', false);
    const obtenerGastosExportados = () => {
        const desde = document.getElementById('export-gasto-desde').value;
        const hasta = document.getElementById('export-gasto-hasta').value;
        const categorias = Array.from(document.querySelectorAll('.exp-chk-categoria:checked')).map(o => Number(o.value)).filter(Boolean);
        return todosLosGastos.filter(g => {
            const fecha = String(g.fecha || '').slice(0, 10);
            return (!desde || fecha >= desde) && (!hasta || fecha <= hasta) &&
                (!categorias.length || categorias.includes(Number(g.id_categoria_gasto)));
        });
    };
    const columnasGasto = [
        ['fecha', 'Fecha', 'exp-gasto-fecha'],
        ['titular', 'Concepto', 'exp-gasto-concepto'],
        ['descripcion', 'Descripción', 'exp-gasto-descripcion'],
        ['nombre_categoria', 'Categoría', 'exp-gasto-categoria'],
        ['nombre_cajero', 'Registrado por', 'exp-gasto-usuario'],
        ['monto', 'Monto (L)', 'exp-gasto-monto']
    ];
    const celdasGasto = (g, key) => {
        if (key === 'fecha') return new Date(String(g.fecha).slice(0,10) + 'T12:00:00').toLocaleDateString('es-HN');
        if (key === 'monto') return Number(g.monto || 0).toFixed(2);
        return String(g[key] ?? '');
    };
    if (btnExportar) {
        btnExportar.addEventListener('click', () => {
            const categorias = categoriasDisponibles;
            const lista = document.getElementById('export-gasto-categoria-checks');
            lista.innerHTML = categorias.map(cat => `<label class="flex items-center gap-2 p-1.5 hover:bg-surface-container-low rounded cursor-pointer"><input type="checkbox" value="${cat.id_categoria_gasto}" class="exp-chk-categoria w-4 h-4 text-primary rounded border-outline-variant"><span class="text-sm text-on-surface">${String(cat.nombre).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]))}</span></label>`).join('');
            lista.querySelectorAll('.exp-chk-categoria').forEach(chk => chk.addEventListener('change', () => { actualizarTextoCategoriasExportacion(); actualizarResumenExportacion(); }));
            actualizarTextoCategoriasExportacion();
            const anioActual = new Date().getFullYear();
            const aniosDisponibles = [...new Set(todosLosGastos.map(g => Number(String(g.fecha || '').slice(0,4))).filter(a => Number.isInteger(a) && a > 1900))].sort((a,b) => b-a);
            const selectorAnio = document.getElementById('export-gasto-anio');
            selectorAnio.innerHTML = aniosDisponibles.map(a => `<option value="${a}">${a}</option>`).join('') + '<option value="todos">Todos los registros disponibles</option><option value="personalizado">Período personalizado</option>';
            const anioInicial = aniosDisponibles.includes(anioActual) ? anioActual : (aniosDisponibles[0] || 'todos');
            selectorAnio.value = String(anioInicial);
            document.getElementById('export-gasto-desde').value = anioInicial === 'todos' ? '' : `${anioInicial}-01-01`;
            document.getElementById('export-gasto-hasta').value = anioInicial === 'todos' ? '' : `${anioInicial}-12-31`;
            toggleModalGasto('exportar-gastos-modal', true);
            actualizarResumenExportacion();
        });
    }
    const actualizarTextoCategoriasExportacion = () => {
        const seleccionadas = Array.from(document.querySelectorAll('.exp-chk-categoria:checked'));
        const texto = seleccionadas.length === 0 ? 'Todas las categorías' : seleccionadas.length === 1 ? seleccionadas[0].parentElement.textContent.trim() : `${seleccionadas.length} categorías seleccionadas`;
        document.getElementById('export-gasto-categoria-text').textContent = texto;
    };
    const actualizarResumenExportacion = () => {
        const datos = obtenerGastosExportados();
        document.getElementById('export-gasto-resumen').textContent = `${datos.length} gastos seleccionados · Total: L ${datos.reduce((s,g)=>s+Number(g.monto||0),0).toLocaleString('es-HN',{minimumFractionDigits:2,maximumFractionDigits:2})}`;
    };
    ['export-gasto-desde','export-gasto-hasta'].forEach(id => document.getElementById(id).addEventListener('change', () => { document.getElementById('export-gasto-anio').value = 'personalizado'; actualizarResumenExportacion(); }));
    document.getElementById('export-gasto-anio').addEventListener('change', e => { const a=e.target.value; if(a==='todos'){document.getElementById('export-gasto-desde').value='';document.getElementById('export-gasto-hasta').value='';} else if(a!=='personalizado'){document.getElementById('export-gasto-desde').value=`${a}-01-01`;document.getElementById('export-gasto-hasta').value=`${a}-12-31`;} actualizarResumenExportacion(); });
    const btnCategoriasExport = document.getElementById('export-gasto-categoria-btn');
    const menuCategoriasExport = document.getElementById('export-gasto-categoria-menu');
    btnCategoriasExport.addEventListener('click', e => { e.stopPropagation(); menuCategoriasExport.classList.toggle('hidden'); });
    document.getElementById('export-gasto-categoria-limpiar').addEventListener('click', () => { document.querySelectorAll('.exp-chk-categoria').forEach(chk => chk.checked = false); actualizarTextoCategoriasExportacion(); actualizarResumenExportacion(); });
    document.addEventListener('click', e => { if (!document.getElementById('export-gasto-categoria-wrap').contains(e.target)) menuCategoriasExport.classList.add('hidden'); });
    document.getElementById('close-exportar-gastos').addEventListener('click', cerrarExportacionGastos);
    document.getElementById('cancel-exportar-gastos').addEventListener('click', cerrarExportacionGastos);

    const generarTablaExportacion = () => {
        const datos = obtenerGastosExportados();
        if (!datos.length) throw new Error('No hay gastos que coincidan con los filtros.');
        const columnas = columnasGasto.filter(([key,label,id]) => document.getElementById(id).checked);
        if (!columnas.length) throw new Error('Selecciona al menos una columna para el reporte.');
        return { datos, columnas };
    };
    document.getElementById('exportar-gastos-excel').addEventListener('click', () => {
        try {
            const {datos,columnas} = generarTablaExportacion();
            if (!window.XLSX) throw new Error('No se pudo cargar el módulo de Excel.');
            const filas = datos.map(g => Object.fromEntries(columnas.map(c => [c[1], celdasGasto(g,c[0])] )));
            const libro = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(libro, XLSX.utils.json_to_sheet(filas), 'Gastos');
            XLSX.utils.book_append_sheet(libro, XLSX.utils.aoa_to_sheet([['Total de gastos (L)', datos.reduce((s,g)=>s+Number(g.monto||0),0)],['Cantidad de registros',datos.length]]), 'Resumen');
            XLSX.writeFile(libro, `SIGPE_Reporte_Gastos_${new Date().toISOString().slice(0,10)}.xlsx`);
            cerrarExportacionGastos();
        } catch(error) { alert(error.message); }
    });
    document.getElementById('exportar-gastos-pdf').addEventListener('click', () => {
        try {
            const {datos,columnas} = generarTablaExportacion();
            const desde=document.getElementById('export-gasto-desde').value||'Inicio';
            const hasta=document.getElementById('export-gasto-hasta').value||'Actualidad';
            const esc = value => String(value ?? '').replace(/[&<>\"]/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','\"':'&quot;'}[ch]));
            const tabla = '<table><thead><tr>'+columnas.map(col=>'<th>'+esc(col[1])+'</th>').join('')+'</tr></thead><tbody>'+datos.map(g=>'<tr>'+columnas.map(col=>'<td>'+esc(celdasGasto(g,col[0]))+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
            const total=datos.reduce((s,g)=>s+Number(g.monto||0),0);
            const ventana=window.open('', '_blank');
            if(!ventana) throw new Error('Permite las ventanas emergentes para imprimir el reporte.');
            ventana.document.write(`<!doctype html><html lang="es"><head><meta charset="utf-8"><title>SIGPE · Reporte de gastos</title><style>body{font-family:Arial,sans-serif;color:#1f2937;padding:28px}h1{margin-bottom:4px;color:#235347}p{font-size:13px;color:#4b5563}table{width:100%;border-collapse:collapse;margin-top:10px;font-size:10px}th,td{padding:7px;border-bottom:1px solid #e5e7eb;text-align:left}th{background:#f1f5f9}@page{size:A4 landscape;margin:12mm}@media print{body{padding:0}}</style></head><body><h1>Reporte de gastos</h1><p>Sistema Integral de Gestión Puerto Escondido · Generado: ${new Date().toLocaleDateString('es-HN')}</p><p>Período: ${esc(desde)} — ${esc(hasta)} · Registros: ${datos.length}</p>${tabla}<p><strong>Total de gastos: L ${total.toLocaleString('es-HN',{minimumFractionDigits:2,maximumFractionDigits:2})}</strong></p></body></html>`);
            ventana.document.close();
            cerrarExportacionGastos();
            ventana.focus();
            ventana.print();
        } catch(error) { alert(error.message); }
    });;

    // --- 8. MODALES ---
    const btnOpenGasto = document.getElementById('btn-open-gasto');
    const puedePermiso = permiso => Number(usuarioLogueado?.id_rol) === 1 || (Array.isArray(usuarioLogueado?.permisos) && usuarioLogueado.permisos.includes(permiso));
    if (btnOpenGasto) btnOpenGasto.classList.toggle('hidden', !puedePermiso('gastos.registrar'));
    const formGasto = document.getElementById('gasto-form');
    const selectCategoria = document.getElementById('gasto-categoria');

    const cargarCategoriasSelects = async () => {
        try {
            const res = await fetch('http://localhost:4000/api/gastos/categorias', { headers: { 'Authorization': `Bearer ${token}` } });
            if (res.ok) {
                const categorias = await res.json();
                categoriasDisponibles = categorias;
                const options = categorias.map(c => `<option value="${c.id_categoria_gasto}">${c.nombre}</option>`).join('');
                if (selectCategoria) selectCategoria.innerHTML = options;
                document.getElementById('edit-gasto-categoria').innerHTML = options;
            }
        } catch (error) { console.error("Error cargando categorías", error); }
    };
    // Cargar el catálogo completo, incluso si no se abre el formulario de registro.
    cargarCategoriasSelects();

    if (btnOpenGasto) {
        btnOpenGasto.addEventListener('click', () => {
            toggleModalGasto('gasto-modal', true);
            if (formGasto) formGasto.reset();
            document.getElementById('gasto-fecha').valueAsDate = new Date();
            cargarCategoriasSelects();
        });
        document.getElementById('close-gasto-modal').addEventListener('click', () => toggleModalGasto('gasto-modal', false));
        document.getElementById('cancel-gasto-btn').addEventListener('click', () => toggleModalGasto('gasto-modal', false));
    }

    if (formGasto) {
        formGasto.addEventListener('submit', async (e) => {
            e.preventDefault();
            const errorDiv = document.getElementById('gasto-error');
            errorDiv.classList.add('hidden');

            const bodyData = {
                id_categoria_gasto: document.getElementById('gasto-categoria').value,
                fecha: document.getElementById('gasto-fecha').value,
                titular: document.getElementById('gasto-titular').value,
                descripcion: document.getElementById('gasto-desc').value,
                monto: document.getElementById('gasto-monto').value
            };

            try {
                const res = await fetch('http://localhost:4000/api/gastos', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                    body: JSON.stringify(bodyData)
                });
                if (res.ok) {
                    alert('Gasto registrado con éxito');
                    toggleModalGasto('gasto-modal', false);
                    cargarGastos();
                } else {
                    const data = await res.json();
                    throw new Error(data.error || 'Error al registrar gasto');
                }
            } catch (error) {
                errorDiv.textContent = error.message;
                errorDiv.classList.remove('hidden');
            }
        });
    }

    window.abrirEditarGasto = (id) => {
        const gasto = todosLosGastos.find(g => g.id_gasto === id);
        if (!gasto) return;

        cargarCategoriasSelects();

        document.getElementById('edit-gasto-id').value = gasto.id_gasto;
        document.getElementById('edit-gasto-titular').value = gasto.titular;
        document.getElementById('edit-gasto-desc').value = gasto.descripcion;
        document.getElementById('edit-gasto-monto').value = gasto.monto;

        const fechaFormat = new Date(gasto.fecha).toISOString().split('T')[0];
        document.getElementById('edit-gasto-fecha').value = fechaFormat;

        setTimeout(() => {
            const catSelect = document.getElementById('edit-gasto-categoria');
            const option = Array.from(catSelect.options).find(opt => opt.text === gasto.nombre_categoria);
            if (option) catSelect.value = option.value;
        }, 100);

        document.getElementById('editar-gasto-error').classList.add('hidden');
        toggleModalGasto('editar-gasto-modal', true);
    };

    document.getElementById('close-editar-gasto-modal').addEventListener('click', () => toggleModalGasto('editar-gasto-modal', false));
    document.getElementById('cancel-editar-gasto-btn').addEventListener('click', () => toggleModalGasto('editar-gasto-modal', false));

    document.getElementById('editar-gasto-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const errorDiv = document.getElementById('editar-gasto-error');
        errorDiv.classList.add('hidden');

        const id = document.getElementById('edit-gasto-id').value;

        const bodyData = {
            id_categoria_gasto: document.getElementById('edit-gasto-categoria').value,
            fecha: document.getElementById('edit-gasto-fecha').value,
            titular: document.getElementById('edit-gasto-titular').value,
            descripcion: document.getElementById('edit-gasto-desc').value,
            monto: document.getElementById('edit-gasto-monto').value
        };

        try {
            const res = await fetch(`http://localhost:4000/api/gastos/${id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                body: JSON.stringify(bodyData)
            });

            if (res.ok) {
                alert('Gasto actualizado con éxito');
                toggleModalGasto('editar-gasto-modal', false);
                cargarGastos();
            } else {
                const data = await res.json();
                throw new Error(data.error || 'Error al actualizar');
            }
        } catch (error) {
            errorDiv.textContent = error.message;
            errorDiv.classList.remove('hidden');
        }
    });

    window.eliminarGasto = async (id) => {
        if (!confirm('¿Estás seguro de que deseas eliminar este gasto?')) return;

        try {
            const res = await fetch(`http://localhost:4000/api/gastos/${id}`, {
                method: 'DELETE',
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (res.ok) {
                alert('Gasto eliminado correctamente');
                cargarGastos();
            } else {
                const data = await res.json();
                throw new Error(data.error || 'Error al eliminar');
            }
        } catch (error) {
            alert(error.message);
        }
    };

    // Inicializar y abrir automáticamente el gasto solicitado desde Presupuesto.
    const parametrosURL = new URLSearchParams(window.location.search);
    const gastoSolicitado = Number(parametrosURL.get('gasto'));
    await cargarGastos();
    if (parametrosURL.get('nuevo') === '1') {
        if (puedePermiso('gastos.registrar')) {
            toggleModalGasto('gasto-modal', true);
        }
        parametrosURL.delete('nuevo');
        const queryRestante = parametrosURL.toString();
        window.history.replaceState({}, '', `${window.location.pathname}${queryRestante ? `?${queryRestante}` : ''}${window.location.hash}`);
    }
    if (Number.isInteger(gastoSolicitado) && gastoSolicitado > 0) {
        window.verDetallesGasto(gastoSolicitado);
        parametrosURL.delete('gasto');
        const queryRestante = parametrosURL.toString();
        window.history.replaceState({}, '', `${window.location.pathname}${queryRestante ? `?${queryRestante}` : ''}${window.location.hash}`);
    }
});

// --- FUNCIONES GLOBALES PARA MODALES ---

window.verDetallesGasto = (id) => {
    const usuarioLogueado = JSON.parse(localStorage.getItem('usuario'));

    fetch(`http://localhost:4000/api/gastos`, {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
    })
        .then(res => res.json())
        .then(gastos => {
            if (!Array.isArray(gastos)) throw new Error('La respuesta de gastos no es válida.');
            const gasto = gastos.find(g => Number(g.id_gasto) === Number(id));
            if (!gasto) throw new Error('No se encontró el gasto solicitado.');

            // 1. Llenar los datos del modal
            document.getElementById('det-titular').textContent = gasto.titular;
            document.getElementById('det-desc').textContent = gasto.descripcion;
            document.getElementById('det-monto').textContent = `L ${Number(gasto.monto).toFixed(2)}`;

            const fecha = new Date(gasto.fecha);
            fecha.setMinutes(fecha.getMinutes() + fecha.getTimezoneOffset());
            document.getElementById('det-fecha').textContent = fecha.toLocaleDateString('es-ES', { day: '2-digit', month: 'long', year: 'numeric' });

            document.getElementById('det-categoria').textContent = gasto.nombre_categoria;
            document.getElementById('det-cajero').textContent = gasto.nombre_cajero;

            const tienePermiso = permiso => Number(usuarioLogueado?.id_rol) === 1 || (Array.isArray(usuarioLogueado?.permisos) && usuarioLogueado.permisos.includes(permiso));
            const esPropietarioGasto = Number(gasto.id_usuario) === Number(usuarioLogueado?.id_usuario);
            const puedeModificar = tienePermiso('gastos.editar_todos') || (tienePermiso('gastos.editar_propios') && esPropietarioGasto);
            const puedeEliminar = tienePermiso('gastos.eliminar_todos') || (tienePermiso('gastos.eliminar_propios') && esPropietarioGasto);
            const btnEditar = document.getElementById('btn-editar-detalle');
            const btnEliminar = document.getElementById('btn-eliminar-detalle');
            btnEditar.classList.toggle('hidden', !puedeModificar);
            btnEliminar.classList.toggle('hidden', !puedeEliminar);
            btnEditar.onclick = puedeModificar ? () => {
                toggleModalGasto('detalle-gasto-modal', false);
                window.abrirEditarGasto(gasto.id_gasto);
            } : null;
            btnEliminar.onclick = puedeEliminar ? () => {
                toggleModalGasto('detalle-gasto-modal', false);
                window.eliminarGasto(gasto.id_gasto);
            } : null;

            // 3. Abrir el modal
            toggleModalGasto('detalle-gasto-modal', true);
        })
        .catch(error => {
            console.error('Error al abrir los detalles del gasto:', error);
            alert(error.message || 'No se pudieron cargar los detalles del gasto.');
        });
};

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

    toggleModalGasto('perfil-usuario-modal', true);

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
            contenedorPermisos.innerHTML = permisosExtra.length
                ? permisosExtra.map(p => etiquetasPermisos[p] || p).map(nombre => `<span class="inline-flex items-center rounded-full bg-primary/10 text-primary px-3 py-1 text-xs font-medium">${nombre}</span>`).join('')
                : '';
            seccionPermisos.classList.toggle('hidden', permisosExtra.length === 0);

            const tGastos = document.getElementById('pu-tbody-gastos');
            const tPagos = document.getElementById('pu-tbody-pagos');
            const usuarioSesion = JSON.parse(localStorage.getItem('usuario') || '{}');
            const puedeEliminarGastosTodos = Number(usuarioSesion.id_rol) === 1 || (usuarioSesion.permisos || []).includes('gastos.eliminar_todos');
            const puedeEliminarPagosTodos = Number(usuarioSesion.id_rol) === 1 || (usuarioSesion.permisos || []).includes('pagos.eliminar_todos');
            const puedeEliminarGastosPropios = (usuarioSesion.permisos || []).includes('gastos.eliminar_propios');
            const puedeEliminarPagosPropios = (usuarioSesion.permisos || []).includes('pagos.eliminar_propios');
            const filtroAnioPerfilUsuario = document.getElementById('pu-anio-filtro');
            const filtroDesdePerfilUsuario = document.getElementById('pu-desde-filtro');
            const filtroHastaPerfilUsuario = document.getElementById('pu-hasta-filtro');
            const fechaISO = fecha => {
                const valor = String(fecha ?? '').trim();
                const coincidencia = valor.match(/^(\d{4}-\d{2}-\d{2})/);
                if (coincidencia) return coincidencia[1];
                const fechaConvertida = new Date(valor);
                if (Number.isNaN(fechaConvertida.getTime())) return '';
                return [fechaConvertida.getFullYear(), String(fechaConvertida.getMonth()+1).padStart(2,'0'), String(fechaConvertida.getDate()).padStart(2,'0')].join('-');
            };
            const anioDe = fecha => { const valor=fechaISO(fecha); return valor?Number(valor.slice(0,4)):null; };
            const anios = [...new Set([...(data.gastos || []).map(g=>anioDe(g.fecha)),...(data.pagos || []).map(p=>anioDe(p.fecha_pago))].filter(Number.isInteger))].sort((a,b)=>b-a);
            const anioActual = new Date().getFullYear();
            filtroAnioPerfilUsuario.innerHTML = [...new Set([anioActual,...anios])].map(a=>'<option value="'+a+'">'+a+'</option>').join('') + '<option value="personalizado">Personalizado</option>';
            const establecerRangoAnual = anio => { filtroDesdePerfilUsuario.value=anio+'-01-01'; filtroHastaPerfilUsuario.value=anio+'-12-31'; };
            filtroAnioPerfilUsuario.value=String(anioActual);
            establecerRangoAnual(anioActual);
            const renderizarHistorialUsuario = () => {
                const desde=filtroDesdePerfilUsuario.value, hasta=filtroHastaPerfilUsuario.value;
                const dentroDelRango = fecha => { const valor=fechaISO(fecha); return !!valor&&(!desde||valor>=desde)&&(!hasta||valor<=hasta); };
                const gastos=(data.gastos || []).filter(g=>dentroDelRango(g.fecha));
                const pagos=(data.pagos || []).filter(p=>dentroDelRango(p.fecha_pago));
                document.getElementById('pu-total-gastos').textContent='L '+gastos.reduce((s,g)=>s+Number(g.monto||0),0).toFixed(2);
                document.getElementById('pu-total-pagos').textContent='L '+pagos.reduce((s,p)=>s+Number(p.monto_pagado||0),0).toFixed(2);
                tGastos.innerHTML=gastos.length?'':'<tr><td colspan="4" class="text-center py-2 text-on-surface-variant">No hay gastos en el período seleccionado.</td></tr>';
                gastos.forEach(g=>{ const puedeEliminar=puedeEliminarGastosTodos||(puedeEliminarGastosPropios&&Number(g.id_usuario)===Number(usuarioSesion.id_usuario)); tGastos.insertAdjacentHTML('beforeend',`<tr class="border-b border-outline-variant/30"><td class="py-2 px-3 whitespace-nowrap">${fechaISO(g.fecha) ? new Date(fechaISO(g.fecha)+'T12:00:00').toLocaleDateString('es-HN') : '—'}</td><td class="py-2 px-3 truncate max-w-[200px]">${g.titular||g.descripcion||'—'}</td><td class="py-2 px-3 text-right text-error">L ${Number(g.monto||0).toFixed(2)}</td><td class="py-2 px-3 text-right">${puedeEliminar?'<button class="text-error hover:underline" data-user-delete="gasto" data-id="'+g.id_gasto+'">Eliminar</button>':'—'}</td></tr>`); });
                tPagos.innerHTML=pagos.length?'':'<tr><td colspan="4" class="text-center py-2 text-on-surface-variant">No hay pagos en el período seleccionado.</td></tr>';
                pagos.forEach(p=>{ const puedeEliminar=puedeEliminarPagosTodos||(puedeEliminarPagosPropios&&Number(p.id_usuario)===Number(usuarioSesion.id_usuario)); tPagos.insertAdjacentHTML('beforeend',`<tr class="border-b border-outline-variant/30"><td class="py-2 px-3 whitespace-nowrap">${fechaISO(p.fecha_pago) ? new Date(fechaISO(p.fecha_pago)+'T12:00:00').toLocaleDateString('es-HN') : '—'}</td><td class="py-2 px-3">${p.numero_recibo||'—'}</td><td class="py-2 px-3 text-right text-secondary">L ${Number(p.monto_pagado||0).toFixed(2)}</td><td class="py-2 px-3 text-right">${puedeEliminar?'<button class="text-error hover:underline" data-user-delete="pago" data-id="'+p.id_pago+'">Eliminar</button>':'—'}</td></tr>`); });
            };
            filtroAnioPerfilUsuario.addEventListener('change',()=>{ if(filtroAnioPerfilUsuario.value!=='personalizado') establecerRangoAnual(filtroAnioPerfilUsuario.value); renderizarHistorialUsuario(); });
            [filtroDesdePerfilUsuario,filtroHastaPerfilUsuario].forEach(input=>input.addEventListener('change',()=>{ filtroAnioPerfilUsuario.value='personalizado'; renderizarHistorialUsuario(); }));
            renderizarHistorialUsuario();
            [tGastos,tPagos].forEach(tabla=>tabla.addEventListener('click',async e=>{
                const boton=e.target.closest('[data-user-delete]'); if(!boton)return;
                const tipo=boton.dataset.userDelete,id=boton.dataset.id;
                if(!confirm(`¿Eliminar este ${tipo}? Esta acción no se puede deshacer.`))return;
                try{
                    const respuesta=await fetch(`http://localhost:4000/api/${tipo==='pago'?'pagos':'gastos'}/${id}`,{method:'DELETE',headers:{'Authorization':`Bearer ${token}`}});
                    const resultado=await respuesta.json(); if(!respuesta.ok)throw new Error(resultado.error||'No se pudo eliminar el registro');
                    window.abrirPerfilUsuario(id_usuario);
                }catch(error){alert(error.message);}
            }));
        })
        .catch(err => console.error(err));
};
document.addEventListener('DOMContentLoaded', () => {
    const usuarioExportGastos = JSON.parse(localStorage.getItem('usuario') || '{}');
    const puedeExportarPerfilUsuario = Number(usuarioExportGastos.id_rol) === 1 || (usuarioExportGastos.permisos || []).includes('reportes.exportar');
    const abrir = document.getElementById('btn-exportar-perfil-usuario');
    abrir?.classList.toggle('hidden', !puedeExportarPerfilUsuario);
    const cerrar = () => toggleModalGasto('exportar-perfil-usuario-modal', false);
    abrir?.addEventListener('click', () => toggleModalGasto('exportar-perfil-usuario-modal', true));
    document.getElementById('cerrar-exportar-perfil-usuario')?.addEventListener('click', cerrar);
    document.getElementById('cancelar-exportar-perfil-usuario')?.addEventListener('click', cerrar);
    document.getElementById('confirmar-exportar-perfil-usuario')?.addEventListener('click', () => {
        const data = window.datosPerfilUsuarioExportacion;
        if (!data?.usuario) return alert('Primero abre el perfil de un usuario.');
        const desde = document.getElementById('usuario-export-desde').value;
        const hasta = document.getElementById('usuario-export-hasta').value;
        const incluirInfo = document.getElementById('usuario-export-info').checked;
        const incluirGastos = document.getElementById('usuario-export-gastos').checked;
        const incluirPagos = document.getElementById('usuario-export-pagos').checked;
        if (!incluirInfo && !incluirGastos && !incluirPagos) return alert('Selecciona al menos una sección.');
        const dentro = f => {const fecha=String(f||'').slice(0,10);return (!desde||fecha>=desde)&&(!hasta||fecha<=hasta);};
        const gastos = (data.gastos||[]).filter(g=>dentro(g.fecha));
        const pagos = (data.pagos||[]).filter(p=>dentro(p.fecha_pago));
        const esc = v => String(v ?? '—').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
        const money = v => `L ${Number(v||0).toLocaleString('es-HN',{minimumFractionDigits:2,maximumFractionDigits:2})}`;
        const fmt = v => v ? new Date(`${String(v).slice(0,10)}T12:00:00`).toLocaleDateString('es-HN') : '—';
        const info = incluirInfo ? `<section><h2>Datos del usuario</h2><p><b>Nombre:</b> ${esc(data.usuario.nombre)} ${esc(data.usuario.apellido)}</p><p><b>Usuario:</b> @${esc(data.usuario.username)}</p><p><b>Gastos registrados en el rango:</b> ${money(gastos.reduce((s,g)=>s+Number(g.monto||0),0))}</p><p><b>Pagos recibidos en el rango:</b> ${money(pagos.reduce((s,p)=>s+Number(p.monto_pagado||0),0))}</p></section>` : '';
        const gastosHtml = incluirGastos ? `<section><h2>Gastos registrados</h2><table><thead><tr><th>Fecha</th><th>Concepto</th><th>Descripción</th><th>Categoría</th><th>Monto</th></tr></thead><tbody>${gastos.map(g=>`<tr><td>${fmt(g.fecha)}</td><td>${esc(g.titular)}</td><td>${esc(g.descripcion)}</td><td>${esc(g.nombre_categoria)}</td><td>${money(g.monto)}</td></tr>`).join('')}</tbody></table></section>` : '';
        const pagosHtml = incluirPagos ? `<section><h2>Pagos recibidos</h2><table><thead><tr><th>Fecha</th><th>Recibo</th><th>Residente / Cuenta</th><th>Período</th><th>Monto</th></tr></thead><tbody>${pagos.map(p=>`<tr><td>${fmt(p.fecha_pago)}</td><td>${esc(p.numero_recibo)}</td><td>${esc(p.nombre_abonado)} · ${esc(p.numero_cuenta)}</td><td>${p.periodo_mes}/${p.periodo_anio}</td><td>${money(p.monto_pagado)}</td></tr>`).join('')}</tbody></table></section>` : '';
        const ventana = window.open('', '_blank');
        if (!ventana) return alert('Permite las ventanas emergentes para generar el PDF.');
        ventana.document.write(`<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Actividad del usuario</title><style>body{font-family:Arial,sans-serif;color:#1f2937;padding:28px}h1{margin-bottom:4px}h2{font-size:16px;margin-top:24px;border-bottom:1px solid #cbd5e1;padding-bottom:6px}p{font-size:13px;margin:6px 0}table{width:100%;border-collapse:collapse;margin-top:10px;font-size:11px}th,td{padding:8px;border-bottom:1px solid #e5e7eb;text-align:left}th{background:#f1f5f9}@media print{body{padding:0}}</style></head><body><h1>Actividad del usuario</h1><p>Sistema Integral de Gestión Puerto Escondido · Generado: ${new Date().toLocaleDateString('es-HN')}</p><p>Rango: ${desde||'Inicio'} — ${hasta||'Actualidad'}</p>${info}${gastosHtml}${pagosHtml}</body></html>`);
        ventana.document.close(); cerrar(); ventana.focus(); ventana.print();
    });
    document.getElementById('confirmar-exportar-perfil-usuario-excel')?.addEventListener('click', () => {
        const data = window.datosPerfilUsuarioExportacion;
        if (!data?.usuario) return alert('Primero abre el perfil de un usuario.');
        if (!window.XLSX) return alert('No se pudo cargar el módulo de Excel.');
        const desde=document.getElementById('usuario-export-desde').value, hasta=document.getElementById('usuario-export-hasta').value;
        const incluirInfo=document.getElementById('usuario-export-info').checked, incluirGastos=document.getElementById('usuario-export-gastos').checked, incluirPagos=document.getElementById('usuario-export-pagos').checked;
        if(!incluirInfo&&!incluirGastos&&!incluirPagos)return alert('Selecciona al menos una sección.');
        const dentro=f=>{const fecha=String(f||'').slice(0,10);return (!desde||fecha>=desde)&&(!hasta||fecha<=hasta);};
        const gastos=(data.gastos||[]).filter(g=>dentro(g.fecha)), pagos=(data.pagos||[]).filter(p=>dentro(p.fecha_pago));
        const libro=XLSX.utils.book_new();
        if(incluirInfo)XLSX.utils.book_append_sheet(libro,XLSX.utils.json_to_sheet([{
            'Usuario':`${data.usuario.nombre} ${data.usuario.apellido}`,'Nombre de usuario':data.usuario.username,
            'Total gastos (L)':gastos.reduce((s,g)=>s+Number(g.monto||0),0),'Total pagos cobrados (L)':pagos.reduce((s,p)=>s+Number(p.monto_pagado||0),0)
        }]),'Resumen');
        if(incluirGastos)XLSX.utils.book_append_sheet(libro,XLSX.utils.json_to_sheet(gastos.map(g=>({'Fecha':String(g.fecha||'').slice(0,10),'Concepto':g.titular||'','Descripción':g.descripcion||'','Categoría':g.nombre_categoria||'','Monto (L)':Number(g.monto||0)}))),'Gastos');
        if(incluirPagos)XLSX.utils.book_append_sheet(libro,XLSX.utils.json_to_sheet(pagos.map(p=>({'Fecha':String(p.fecha_pago||'').slice(0,10),'Recibo':p.numero_recibo||'','Residente':p.nombre_abonado||'','Cuenta':p.numero_cuenta||'','Período':`${p.periodo_mes}/${p.periodo_anio}`,'Monto (L)':Number(p.monto_pagado||0)}))),'Pagos');
        XLSX.writeFile(libro,`SIGPE_Actividad_Usuario_${data.usuario.username||'usuario'}_${new Date().toISOString().slice(0,10)}.xlsx`);
        cerrar();
    });
});
