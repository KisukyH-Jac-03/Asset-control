import { useEffect, useState } from 'react';

import {
    Plus,
    Search,
    RefreshCw,
    ArrowDownToLine,
    ArrowUpFromLine,
    ArrowLeftRight,
    AlertCircle,
    CheckCircle2
} from 'lucide-react';

import { useAuth } from '../context/AuthContext';
import Modal from '../components/Modal';

const formularioInicial = {
    itemId: '',
    tipoMovimiento: 'entrada',
    cantidad: 1,
    motivo: ''
};

const tipos = {
    entrada: 'Entrada',
    salida: 'Salida',
    ajuste: 'Ajuste',
    prestamo: 'Préstamo',
    devolucion: 'Devolución'
};

export default function Movimientos() {

    const { request, organizacionActiva } = useAuth();

    const puedeOperar = [
        'owner', 'admin', 'operador'
    ].includes(organizacionActiva?.rol);

    const [movimientos, setMovimientos] = useState([]);
    const [items, setItems] = useState([]);

    const [busqueda, setBusqueda] = useState('');
    const [filtro, setFiltro] = useState('');

    const [cargando, setCargando] = useState(true);
    const [guardando, setGuardando] = useState(false);

    const [error, setError] = useState('');
    const [errorModal, setErrorModal] = useState('');
    const [mensaje, setMensaje] = useState('');

    const [modal, setModal] = useState(false);
    const [form, setForm] = useState(formularioInicial);

    // CONSULTAR INFORMACIÓN

    async function cargar() {

        setCargando(true);
        setError('');

        try {

            const [datos, inventario] = await Promise.all([
                request('/movimientos'),
                request('/items')
            ]);

            setMovimientos(datos.movimientos);
            setItems(inventario.items);

        } catch (error) {

            setError(error.message);

        } finally {

            setCargando(false);
        }
    }

    useEffect(() => {
        cargar();
    }, [organizacionActiva?.id]);

    const disponibles = items.filter(item =>
        !['baja', 'mantenimiento'].includes(item.estado)
    );

    const itemSeleccionado = disponibles.find(
        item => item.id === form.itemId
    );

    function abrirFormulario() {

        setForm(formularioInicial);
        setErrorModal('');
        setMensaje('');
        setModal(true);
    }

    function cambiarCampo(event) {

        setForm(anterior => ({
            ...anterior,
            [event.target.name]: event.target.value
        }));
    }

    // REGISTRAR MOVIMIENTO

    async function guardar(event) {

        event.preventDefault();

        setGuardando(true);
        setErrorModal('');

        try {

            const datos = await request('/movimientos', {
                method: 'POST',
                body: {
                    itemId: form.itemId,
                    tipoMovimiento: form.tipoMovimiento,
                    cantidad: Number(form.cantidad),
                    motivo: form.motivo.trim()
                }
            });

            setMensaje(datos.mensaje);
            setModal(false);

            await cargar();

        } catch (error) {

            setErrorModal(error.message);

        } finally {

            setGuardando(false);
        }
    }

    // PREVISUALIZACIÓN DEL STOCK

    function calcularStock() {

        if (!itemSeleccionado || form.cantidad === '') {
            return null;
        }

        const total = Number(itemSeleccionado.stock_total);
        const disponible = Number(itemSeleccionado.stock_disponible);
        const cantidad = Number(form.cantidad);

        if (!Number.isInteger(cantidad) || cantidad < 0) {
            return null;
        }

        switch (form.tipoMovimiento) {

            case 'entrada':
                return {
                    total: total + cantidad,
                    disponible: disponible + cantidad
                };

            case 'salida':
                return {
                    total: total - cantidad,
                    disponible: disponible - cantidad
                };

            case 'ajuste':
                return {
                    total: cantidad,
                    disponible: cantidad - (total - disponible)
                };

            default:
                return null;
        }
    }

    const stockProyectado = calcularStock();

    const stockInvalido = stockProyectado && (
        stockProyectado.total < 0 ||
        stockProyectado.disponible < 0
    );

    // INDICADORES

    const entradas = movimientos.filter(
        m => m.tipo_movimiento === 'entrada'
    ).length;

    const salidas = movimientos.filter(
        m => m.tipo_movimiento === 'salida'
    ).length;

    const indicadores = [
        {
            titulo: 'Movimientos registrados',
            valor: movimientos.length,
            icono: ArrowLeftRight
        },
        {
            titulo: 'Entradas registradas',
            valor: entradas,
            icono: ArrowDownToLine
        },
        {
            titulo: 'Salidas registradas',
            valor: salidas,
            icono: ArrowUpFromLine
        }
    ];

    // BÚSQUEDA Y FILTROS

    const filtrados = movimientos.filter(movimiento => {

        const texto = `
            ${movimiento.item}
            ${movimiento.codigo_sku}
            ${movimiento.usuario || ''}
            ${movimiento.motivo || ''}
        `.toLowerCase();

        return (
            texto.includes(busqueda.toLowerCase()) &&
            (!filtro || movimiento.tipo_movimiento === filtro)
        );
    });

    return (
        <div>

            <div className="page-heading">

                <div>
                    <h1>Movimientos de stock</h1>
                    <p>
                        Registra y consulta las operaciones
                        realizadas sobre el inventario.
                    </p>
                </div>

                {puedeOperar && (
                    <button
                        className="primary-button"
                        disabled={cargando || guardando}
                        onClick={abrirFormulario}
                    >
                        <Plus size={18} />
                        Nuevo movimiento
                    </button>
                )}

            </div>

            <div className="stats-grid three-columns">

                {indicadores.map(indicador => {

                    const Icono = indicador.icono;

                    return (
                        <article
                            className="stat-card"
                            key={indicador.titulo}
                        >
                            <div className="stat-icon">
                                <Icono size={22} />
                            </div>

                            <strong>
                                {cargando || error
                                    ? '—'
                                    : indicador.valor}
                            </strong>

                            <span>{indicador.titulo}</span>

                        </article>
                    );
                })}

            </div>

            {error && (
                <div className="error-message">
                    <AlertCircle size={18} />
                    {error}
                </div>
            )}

            {mensaje && (
                <div className="success-message">
                    <CheckCircle2 size={18} />
                    {mensaje}
                </div>
            )}

            <section className="content-card">

                <div className="module-toolbar">

                    <div className="search-box">

                        <Search size={18} />

                        <input
                            placeholder="Buscar ítem, usuario o motivo..."
                            value={busqueda}
                            onChange={e => setBusqueda(e.target.value)}
                        />

                    </div>

                    <select
                        className="filter-select"
                        value={filtro}
                        onChange={e => setFiltro(e.target.value)}
                    >
                        <option value="">Todos los movimientos</option>

                        {Object.entries(tipos).map(([valor, nombre]) => (
                            <option key={valor} value={valor}>
                                {nombre}
                            </option>
                        ))}

                    </select>

                    <button
                        className="secondary-button"
                        disabled={cargando || guardando}
                        onClick={cargar}
                    >
                        <RefreshCw size={16} />
                        Actualizar
                    </button>

                </div>

                <div className="table-wrapper">

                    <table className="data-table">

                        <thead>
                            <tr>
                                <th>Fecha y hora</th>
                                <th>Ítem</th>
                                <th>Movimiento</th>
                                <th>Cantidad</th>
                                <th>Usuario</th>
                                <th>Motivo</th>
                            </tr>
                        </thead>

                        <tbody>

                            {cargando || filtrados.length === 0 ? (

                                <tr>
                                    <td
                                        colSpan={6}
                                        className="empty-state"
                                    >
                                        {cargando
                                            ? 'Cargando movimientos...'
                                            : error
                                                ? 'Error al cargar movimientos.'
                                                : 'No se encontraron movimientos.'}
                                    </td>
                                </tr>

                            ) : filtrados.map(movimiento => (

                                <tr key={movimiento.id}>

                                    <td className="date-cell">
                                        {new Date(
                                            movimiento.creado_en
                                        ).toLocaleString('es-CO')}
                                    </td>

                                    <td>
                                        <strong>{movimiento.item}</strong>

                                        <small className="cell-detail">
                                            {movimiento.codigo_sku}
                                        </small>
                                    </td>

                                    <td>
                                        <span className={`status ${
                                            movimiento.tipo_movimiento
                                        }`}>
                                            {tipos[movimiento.tipo_movimiento]}
                                        </span>
                                    </td>

                                    <td>
                                        <strong>{movimiento.cantidad}</strong>
                                    </td>

                                    <td>{movimiento.usuario || 'Sistema'}</td>

                                    <td>{movimiento.motivo || '—'}</td>

                                </tr>

                            ))}

                        </tbody>

                    </table>

                </div>

                <div className="table-footer">
                    Mostrando {filtrados.length} de {movimientos.length} movimientos
                </div>

            </section>

            {modal && (

                <Modal
                    titulo="Registrar movimiento"
                    onClose={() => setModal(false)}
                    ocupado={guardando}
                >

                    {errorModal && (
                        <div className="error-message">
                            <AlertCircle size={18} />
                            {errorModal}
                        </div>
                    )}

                    <form className="auth-form" onSubmit={guardar}>

                        <label>
                            Ítem

                            <select
                                className="form-input"
                                name="itemId"
                                value={form.itemId}
                                onChange={cambiarCampo}
                                required
                            >
                                <option value="">
                                    Seleccionar ítem
                                </option>

                                {disponibles.map(item => (
                                    <option key={item.id} value={item.id}>
                                        {item.nombre} — {item.codigo_sku}
                                    </option>
                                ))}

                            </select>
                        </label>

                        <label>
                            Tipo de movimiento

                            <select
                                className="form-input"
                                name="tipoMovimiento"
                                value={form.tipoMovimiento}
                                onChange={cambiarCampo}
                                required
                            >
                                <option value="entrada">Entrada</option>
                                <option value="salida">Salida</option>
                                <option value="ajuste">Ajuste de inventario</option>
                            </select>
                        </label>

                        <label>

                            {form.tipoMovimiento === 'ajuste'
                                ? 'Nuevo stock total'
                                : 'Cantidad de unidades'}

                            <input
                                className="form-input"
                                type="number"
                                name="cantidad"
                                min={form.tipoMovimiento === 'ajuste' ? 0 : 1}
                                max={
                                    form.tipoMovimiento === 'salida'
                                        ? itemSeleccionado?.stock_disponible
                                        : undefined
                                }
                                step="1"
                                value={form.cantidad}
                                onChange={cambiarCampo}
                                required
                            />

                        </label>

                        {form.tipoMovimiento === 'ajuste' && (
                            <div className="info-message">
                                El ajuste establece el nuevo stock total.
                                Las unidades prestadas no se eliminan.
                            </div>
                        )}

                        {itemSeleccionado && stockProyectado && (

                            <div className="stock-preview">

                                <h4>Previsualización del inventario</h4>

                                <div className="stock-preview-grid">

                                    <div>
                                        <small>Stock total</small>
                                        <strong>
                                            {itemSeleccionado.stock_total}
                                            {' → '}
                                            {stockProyectado.total}
                                        </strong>
                                    </div>

                                    <div>
                                        <small>Disponible</small>
                                        <strong>
                                            {itemSeleccionado.stock_disponible}
                                            {' → '}
                                            {stockProyectado.disponible}
                                        </strong>
                                    </div>

                                </div>

                            </div>

                        )}

                        {stockInvalido && (
                            <div className="error-message">
                                <AlertCircle size={18} />
                                La operación supera el stock permitido.
                            </div>
                        )}

                        <label>
                            Motivo del movimiento

                            <textarea
                                className="form-input"
                                name="motivo"
                                value={form.motivo}
                                onChange={cambiarCampo}
                                placeholder="Compra, consumo, conteo físico..."
                                rows={3}
                                required
                            />
                        </label>

                        <div className="form-actions">

                            <button
                                type="button"
                                className="secondary-button"
                                disabled={guardando}
                                onClick={() => setModal(false)}
                            >
                                Cancelar
                            </button>

                            <button
                                type="submit"
                                className="primary-button"
                                disabled={
                                    guardando ||
                                    Boolean(stockInvalido) ||
                                    !itemSeleccionado
                                }
                            >
                                {guardando
                                    ? 'Registrando...'
                                    : 'Registrar movimiento'}
                            </button>

                        </div>

                    </form>

                </Modal>

            )}

        </div>
    );
}