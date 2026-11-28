// js/pagos.js

window.origenPago = null;
window.idCuentaPerfilAbierto = null;

function cerrarModalPago() {
    const modal = document.getElementById('pago-modal');
    if (modal) {
        modal.classList.add('hidden');
        modal.classList.remove('flex');
    }

    if (window.origenPago === 'perfil' && window.idCuentaPerfilAbierto) {
        const perfilModal = document.getElementById('perfil-modal');
        if (perfilModal) {
            perfilModal.classList.remove('hidden');
            perfilModal.classList.add('flex');
        }
        if (typeof window.abrirPerfil === 'function') {
            window.abrirPerfil(window.idCuentaPerfilAbierto);
        }
    }
}

window.abrirModalPago = async (idCuentaPreseleccionada = null) => {
    console.log("🟢 Abriendo modal de pago. ID recibido:", idCuentaPreseleccionada);

    const form = document.getElementById('pago-form');
    if (!form) {
        console.error("❌ Error: No se encontró el formulario 'pago-form' en el HTML.");
        return;
    }

    // Limpiar formulario
    form.reset();
    document.getElementById('pago-error').classList.add('hidden');
    
    // 👇 SOLUCIÓN: Buscar cualquiera de los dos IDs posibles 👇
    const listaCheck = document.getElementById('pago-lista-periodos-check') || document.getElementById('lista-periodos-check');
    if (listaCheck) listaCheck.innerHTML = '';

    document.getElementById('div-periodos-pendientes').classList.add('hidden');
    document.getElementById('pago-monto').value = '';
    document.getElementById('pago-monto').dataset.total = '0';
    document.getElementById('pago-recibo').value = 'REC-' + Math.floor(Math.random() * 10000);

    const inputIdCuenta = document.getElementById('pago-id-cuenta');
    if (inputIdCuenta) inputIdCuenta.value = idCuentaPreseleccionada || '';

    const inputBuscar = document.getElementById('pago-buscar-residente');
    const datalistResidentes = document.getElementById('lista-residentes-deudores');
    const divSelect = document.getElementById('div-select-residente');

    if (idCuentaPreseleccionada) {
        divSelect.classList.add('hidden');
        cargarPeriodosPendientes(idCuentaPreseleccionada);
    } else {
        divSelect.classList.remove('hidden');
        inputBuscar.value = '';
        datalistResidentes.innerHTML = '<option value="">Cargando...</option>';

        try {
            const token = localStorage.getItem('token');
            const res = await fetch('http://localhost:4000/api/abonados/tabla', {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const residentes = await res.json();

            const deudores = residentes.filter(r => Number(r.deuda_total) > 0);

            if (deudores.length === 0) {
                datalistResidentes.innerHTML = '<option value="No hay residentes con deuda"></option>';
                return;
            }

            datalistResidentes.innerHTML = deudores.map(r =>
                `<option value="${r.nombre_completo} (${r.numero_cuenta})" data-id="${r.id_cuenta}"></option>`
            ).join('');

        } catch (error) {
            console.error("Error cargando residentes", error);
            datalistResidentes.innerHTML = '<option value="Error al cargar"></option>';
        }
    }
};

async function cargarPeriodosPendientes(idCuenta) {
    const divPeriodos = document.getElementById('div-periodos-pendientes');
    
    // 👇 SOLUCIÓN: Buscar cualquiera de los dos IDs posibles 👇
    const lista = document.getElementById('pago-lista-periodos-check') || document.getElementById('lista-periodos-check');
    
    const inputMonto = document.getElementById('pago-monto');
    const token = localStorage.getItem('token');

    if (!lista || !divPeriodos) {
        console.error("❌ Error: No se encontró el contenedor de periodos en el HTML.");
        return;
    }

    // Forzamos la visualización del contenedor
    divPeriodos.classList.remove('hidden');
    divPeriodos.style.display = 'block';

    lista.innerHTML = '<p class="text-sm text-center text-on-surface-variant"><span class="material-symbols-outlined animate-spin text-sm align-middle mr-1">refresh</span> Cargando periodos...</p>';
    inputMonto.value = '';
    inputMonto.dataset.total = '0';

    try {
        const res = await fetch(`http://localhost:4000/api/reportes/estado-cuenta/${idCuenta}`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });

        const data = await res.json();

        if (!res.ok || !data.historial || !Array.isArray(data.historial)) {
            throw new Error(data.error || 'Error al obtener el estado de cuenta');
        }

        const pendientes = data.historial.filter(h => Number(h.monto_esperado) > Number(h.monto_pagado));

        if (pendientes.length === 0) {
            lista.innerHTML = '<p class="text-sm text-center text-secondary font-medium">Este residente no tiene deudas pendientes.</p>';
            return;
        }

        const htmlGenerado = pendientes.map(p => {
            const deudaPeriodo = Number(p.monto_esperado) - Number(p.monto_pagado);
            const badge = Number(p.monto_pagado) > 0 ? '<span class="text-amber-600 text-xs font-medium ml-1">(Parcial)</span>' : '';

            return `
                <label class="flex items-center gap-3 p-3 hover:bg-surface-container-low rounded cursor-pointer border border-outline-variant/50 hover:border-primary transition-colors mb-2">
                    <input type="checkbox" class="chk-periodo w-5 h-5 text-primary rounded" 
                           data-id="${p.id_periodo}" data-deuda="${deudaPeriodo}">
                    <div class="flex-1 flex justify-between items-center">
                        <span class="text-sm font-medium text-on-surface">${p.mes}/${p.anio} ${badge}</span>
                        <span class="text-sm font-bold text-error">L ${deudaPeriodo.toFixed(2)}</span>
                    </div>
                </label>
            `;
        }).join('');

        lista.innerHTML = htmlGenerado;

        const checkboxes = lista.querySelectorAll('.chk-periodo');
        checkboxes.forEach(chk => {
            chk.addEventListener('change', () => {
                let total = 0;
                const seleccionados = lista.querySelectorAll('.chk-periodo:checked');
                seleccionados.forEach(sel => {
                    total += Number(sel.dataset.deuda);
                });

                inputMonto.dataset.total = total;
                inputMonto.value = total.toFixed(2);
                inputMonto.readOnly = (total === 0);
            });
        });

        inputMonto.readOnly = true;

    } catch (error) {
        console.error("❌ Error capturado:", error);
        lista.innerHTML = `<p class="text-sm text-center text-error font-medium p-2 bg-error-container rounded">⚠️ Error: ${error.message}</p>`;
    }
}

document.addEventListener('DOMContentLoaded', () => {
    const inputBuscar = document.getElementById('pago-buscar-residente');
    if (inputBuscar) {
        inputBuscar.addEventListener('change', (e) => {
            const datalist = document.getElementById('lista-residentes-deudores');
            const selectedOption = datalist.querySelector(`option[value="${e.target.value}"]`);

            if (selectedOption) {
                const idCuenta = selectedOption.getAttribute('data-id');
                document.getElementById('pago-id-cuenta').value = idCuenta;
                cargarPeriodosPendientes(idCuenta);
            } else {
                document.getElementById('div-periodos-pendientes').classList.add('hidden');
                document.getElementById('pago-monto').value = '';
            }
        });
    }

    const btnClose = document.getElementById('close-pago-modal');
    const btnCancel = document.getElementById('cancel-pago-btn');
    if (btnClose) btnClose.addEventListener('click', cerrarModalPago);
    if (btnCancel) btnCancel.addEventListener('click', cerrarModalPago);

    const inputMonto = document.getElementById('pago-monto');
    if (inputMonto) {
        inputMonto.addEventListener('input', () => {
            const totalSeleccionado = Number(inputMonto.dataset.total);
            const montoIngresado = Number(inputMonto.value);
            if (montoIngresado < totalSeleccionado && montoIngresado > 0) {
                inputMonto.classList.add('text-error');
                inputMonto.classList.remove('text-primary');
            } else {
                inputMonto.classList.remove('text-error');
                inputMonto.classList.add('text-primary');
            }
        });
    }
});

document.addEventListener('DOMContentLoaded', () => {
    const formPago = document.getElementById('pago-form');
    if (!formPago) return;

    formPago.addEventListener('submit', async (e) => {
        e.preventDefault();

        const errorDiv = document.getElementById('pago-error');
        errorDiv.classList.add('hidden');

        const idCuenta = document.getElementById('pago-id-cuenta').value;
        const checkboxes = document.querySelectorAll('.chk-periodo:checked');
        const inputMonto = document.getElementById('pago-monto');

        if (!idCuenta) {
            errorDiv.textContent = 'Debe seleccionar un residente válido.';
            errorDiv.classList.remove('hidden');
            return;
        }

        if (checkboxes.length === 0) {
            errorDiv.textContent = 'Debe seleccionar al menos un periodo.';
            errorDiv.classList.remove('hidden');
            return;
        }

        const montoTotalAPagar = Number(inputMonto.value);
        const totalSeleccionado = Number(inputMonto.dataset.total);

        if (montoTotalAPagar <= 0) {
            errorDiv.textContent = 'El monto debe ser mayor a 0.';
            errorDiv.classList.remove('hidden');
            return;
        }

        const periodosSeleccionados = Array.from(checkboxes).map(c => ({
            id_periodo: c.dataset.id,
            deuda: Number(c.dataset.deuda)
        })).sort((a, b) => a.id_periodo - b.id_periodo);

        let montoRestante = montoTotalAPagar;
        const pagosARealizar = [];

        for (const periodo of periodosSeleccionados) {
            if (montoRestante <= 0) break;
            const pagoParaEstePeriodo = Math.min(montoRestante, periodo.deuda);
            pagosARealizar.push({
                id_periodo: periodo.id_periodo,
                monto: pagoParaEstePeriodo
            });
            montoRestante -= pagoParaEstePeriodo;
        }

        if (montoRestante > 0 && pagosARealizar.length > 0) {
            pagosARealizar[pagosARealizar.length - 1].monto += montoRestante;
        }

        try {
            const token = localStorage.getItem('token');
            const recibo = document.getElementById('pago-recibo').value;
            const botonSubmit = formPago.querySelector('button[type="submit"]');

            botonSubmit.disabled = true;
            botonSubmit.textContent = 'Procesando...';

            for (const pago of pagosARealizar) {
                const bodyData = {
                    id_cuenta: idCuenta,
                    id_periodo: pago.id_periodo,
                    monto_pagado: pago.monto,
                    numero_recibo: recibo + '-' + pago.id_periodo,
                    observacion: montoTotalAPagar < totalSeleccionado ? 'Pago parcial' : 'Pago completo'
                };

                const response = await fetch('http://localhost:4000/api/pagos', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                    body: JSON.stringify(bodyData)
                });

                if (!response.ok) {
                    const data = await response.json();
                    throw new Error(data.error || 'Error al registrar pago');
                }
            }

            alert('Pago registrado con éxito');

            const idPerfil = window.idCuentaPerfilAbierto;

            cerrarModalPago();

            if (idPerfil) {
                window.location.href = `residentes.html?perfil=${idPerfil}`;
            } else {
                window.location.reload();
            }

        } catch (error) {
            errorDiv.textContent = error.message;
            errorDiv.classList.remove('hidden');

            const botonSubmit = formPago.querySelector('button[type="submit"]');
            botonSubmit.disabled = false;
            botonSubmit.textContent = 'Registrar Pago';
        }
    });
});