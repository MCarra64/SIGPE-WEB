// js/presupuesto.js

const toggleModalPresupuesto = (modalId, show) => {
    const modal = document.getElementById(modalId);
    if (!modal) return;
    if (show) { modal.classList.remove('hidden'); modal.classList.add('flex'); }
    else { modal.classList.add('hidden'); modal.classList.remove('flex'); }
};

document.addEventListener('DOMContentLoaded', async () => {
    const token = localStorage.getItem('token');
    const tablaBody = document.getElementById('tabla-presupuestos-body');
    
    let categoriasGlobales = [];
    let filaCount = 0;

    // --- 1. CARGAR DATOS ---
    const cargarPresupuestos = async () => {
        try {
            tablaBody.innerHTML = '<tr><td colspan="6" class="text-center py-8 text-on-surface-variant"><span class="material-symbols-outlined animate-spin">refresh</span> Cargando presupuestos...</td></tr>';
            
            const res = await fetch('http://localhost:4000/api/presupuestos', {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const data = await res.json();

            tablaBody.innerHTML = '';
            if (data.length === 0) {
                tablaBody.innerHTML = '<tr><td colspan="6" class="text-center py-8 text-on-surface-variant">No hay presupuestos registrados.</td></tr>';
                return;
            }

            data.forEach(p => {
                const gastado = Number(p.total_gastado);
                const total = Number(p.monto_total);
                const porcentaje = total > 0 ? (gastado / total) * 100 : 0;
                
                // Color de la barra según el gasto
                let colorBarra = 'bg-secondary'; // Verde (Bajo presupuesto)
                if (porcentaje > 80) colorBarra = 'bg-amber-500'; // Ámbar (Cerca del límite)
                if (porcentaje > 100) colorBarra = 'bg-error'; // Rojo (Sobregirado)

                const fila = `
                    <tr class="hover:bg-surface-container-low/50 transition-colors">
                        <td class="py-4 px-6 font-bold text-lg text-on-surface">${p.anio}</td>
                        <td class="py-4 px-6 text-on-surface-variant">${p.descripcion || 'Sin descripción'}</td>
                        <td class="py-4 px-6 text-right font-medium">L ${total.toFixed(2)}</td>
                        <td class="py-4 px-6 text-right font-medium text-primary">L ${Number(p.total_asignado).toFixed(2)}</td>
                        <td class="py-4 px-6 text-right">
                            <div class="flex flex-col items-end gap-1">
                                <span class="font-bold ${gastado > total ? 'text-error' : 'text-on-surface'}">L ${gastado.toFixed(2)}</span>
                                <div class="w-24 bg-surface-container-high rounded-full h-1.5">
                                    <div class="${colorBarra} h-1.5 rounded-full" style="width: ${Math.min(porcentaje, 100)}%"></div>
                                </div>
                            </div>
                        </td>
                        <td class="py-4 px-6 text-center">
                            <button class="p-2 text-on-surface-variant hover:text-primary hover:bg-surface-container rounded-lg transition-colors" title="Ver Detalles">
                                <span class="material-symbols-outlined text-[20px]">visibility</span>
                            </button>
                        </td>
                    </tr>
                `;
                tablaBody.insertAdjacentHTML('beforeend', fila);
            });

        } catch (error) {
            console.error(error);
            tablaBody.innerHTML = `<tr><td colspan="6" class="text-center py-4 text-error">Error al cargar datos</td></tr>`;
        }
    };

    // --- 2. LÓGICA DEL MODAL (NUEVO PRESUPUESTO) ---
    const btnOpen = document.getElementById('btn-open-presupuesto');
    const formPres = document.getElementById('presupuesto-form');
    const listaAsignaciones = document.getElementById('lista-asignaciones');
    const inputMontoTotal = document.getElementById('pres-monto-total');
    const inputAnio = document.getElementById('pres-anio');

    const cargarCategorias = async () => {
        try {
            const res = await fetch('http://localhost:4000/api/gastos/categorias', { headers: { 'Authorization': `Bearer ${token}` } });
            if(res.ok) categoriasGlobales = await res.json();
        } catch (error) { console.error("Error cargando categorías", error); }
    };

    const recalcularTotal = () => {
        const inputs = listaAsignaciones.querySelectorAll('.input-monto-cat');
        let total = 0;
        inputs.forEach(input => total += Number(input.value) || 0);
        inputMontoTotal.value = total.toFixed(2);
    };

    const agregarFilaAsignacion = () => {
        filaCount++;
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

        // Eventos de la fila
        row.querySelector('.input-monto-cat').addEventListener('input', recalcularTotal);
        row.querySelector('.btn-remove-cat').addEventListener('click', () => {
            row.remove();
            recalcularTotal();
        });
    };

    if (btnOpen) {
        btnOpen.addEventListener('click', async () => {
            await cargarCategorias();
            listaAsignaciones.innerHTML = '';
            filaCount = 0;
            formPres.reset();
            document.getElementById('presupuesto-error').classList.add('hidden');
            inputAnio.value = new Date().getFullYear();
            inputMontoTotal.value = '0.00';
            toggleModalPresupuesto('presupuesto-modal', true);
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
            const rows = listaAsignaciones.querySelectorAll('.flex');
            
            for (let row of rows) {
                const cat = row.querySelector('.select-categoria').value;
                const monto = row.querySelector('.input-monto-cat').value;
                if (!cat || !monto || monto <= 0) {
                    errorDiv.textContent = 'Debe seleccionar una categoría y un monto válido para cada fila.';
                    errorDiv.classList.remove('hidden');
                    return;
                }
                detalles.push({ id_categoria_gasto: cat, monto_asignado: Number(monto) });
            }

            if (detalles.length === 0) {
                errorDiv.textContent = 'Debe agregar al menos una categoría al presupuesto.';
                errorDiv.classList.remove('hidden');
                return;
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
                    cargarPresupuestos();
                } else {
                    throw new Error(data.error || 'Error al guardar');
                }
            } catch (error) {
                errorDiv.textContent = error.message;
                errorDiv.classList.remove('hidden');
            }
        });
    }

    // Inicializar
    cargarPresupuestos();
});