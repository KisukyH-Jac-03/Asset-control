import { useEffect, useState } from 'react';

import {
    Plus,
    Search,
    RefreshCw,
    ClipboardList,
    CheckCircle2,
    AlertTriangle,
    AlertCircle,
    Undo2
} from 'lucide-react';

import { useAuth } from '../context/AuthContext';
import Modal from '../components/Modal';

const formularioInicial = {
    itemId: '',
    responsableId: '',
    cantidad: 1,
    fechaDevolucionEstimada: '',
    observaciones: ''
};

function formatearFecha(fecha) {
    return fecha
        ? new Date(fecha).toLocaleDateString('es-CO')
        : '—';
}

function obtenerEstado(prestamo) {

    if (
        prestamo.estado === 'activo' &&
        new Date(prestamo.fecha_devolucion_estimada) < new Date()
    ) {
        return 'atrasado';
    }

    return prestamo.estado;
}

export default function Prestamos() {

    const { request, organizacionActiva } = useAuth();

    const puedeOperar = [
        'owner', 'admin', 'operador'
    ].includes(organizacionActiva?.rol);

    const [prestamos, setPrestamos] = useState([]);
    const [items, setItems] = useState([]);
    const [usuarios, setUsuarios] = useState([]);

    const [busqueda, setBusqueda] = useState('');
    const [filtro, setFiltro] = useState('');

    const [cargando, setCargando] = useState(true);
    const [guardando, setGuardando] = useState(false);

    const [error, setError] = useState('');
    const [errorModal, setErrorModal] = useState('');
    const [mensaje, setMensaje] = useState('');

    const [modal, setModal] = useState(false);
    const [form, setForm] = useState(formularioInicial);

    // CARGAR INFORMACIÓN

    async function cargar() {

        setCargando(true);
        setError('');

        try {

            const datos = await request('/prestamos');

            setPrestamos(datos.prestamos);

            if (puedeOperar) {

                const [inventario, personal] =
                    await Promise.all([
                        request('/items'),
                        request('/usuarios')
                    ]);

                setItems(inventario.items);
                setUsuarios(personal.usuarios);
            }

        } catch (error) {

            setError(error.message);

        } finally {

            setCargando(false);
        }
    }

    useEffect(() => {
        cargar();
    }, [organizacionActiva?.id]);

    // ACTIVOS DISPONIBLES PARA PRÉSTAMO

    const disponibles = items.filter(item =>
        item.tipo_item === 'activo' &&
        !['baja', 'mantenimiento'].includes(item.estado) &&
        Number(item.stock_disponible) > 0
    );

    const responsables = usuarios.filter(usuario =>
        usuario.activo && usuario.membresia_activa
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

    // REGISTRAR PRÉSTAMO

    async function crearPrestamo(event) {

        event.preventDefault();

        setGuardando(true);
        setErrorModal('');

        try {

            const fecha = new Date(
                form.fechaDevolucionEstimada
            );

            if (
                Number.isNaN(fecha.getTime()) ||
                fecha <= new Date()
            ) {
                throw new Error(
                    'La devolución debe ser posterior al momento actual.'
                );
            }

            const datos = await request('/prestamos', {
                method: 'POST',
                body: {
                    itemId: form.itemId,
                    responsableId: form.responsableId,
                    cantidad: Number(form.cantidad),
                    fechaDevolucionEstimada: fecha.toISOString(),
                    observaciones: form.observaciones.trim()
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

    // REGISTRAR DEVOLUCIÓN

    async function devolver(prestamo) {

        const confirmar = window.confirm(
            `¿Confirmas la devolución de ${prestamo.cantidad} unidad(es) de "${prestamo.item}"?`
        );

        if (!confirmar) return;

        setGuardando(true);
        setError('');
        setMensaje('');

        try {

            const datos = await request(
                `/prestamos/${prestamo.id}/devolver`,
                { method: 'PATCH' }
            );

            setMensaje(datos.mensaje);

            await cargar();

        } catch (error) {

            setError(error.message);

        } finally {

            setGuardando(false);
        }
    }

    // INDICADORES

    const activos = prestamos.filter(p =>
        ['activo', 'atrasado'].includes(p.estado)
    ).length;

    const devueltos = prestamos.filter(
        p => p.estado === 'devuelto'
    ).length;

    const atrasados = prestamos.filter(
        p => obtenerEstado(p) === 'atrasado'
    ).length;

    const indicadores = [
        {
            titulo: 'Préstamos activos',
            valor: activos,
            icono: ClipboardList
        },
        {
            titulo: 'Devueltos',
            valor: devueltos,
            icono: CheckCircle2
        },
        {
            titulo: 'Vencidos',
            valor: atrasados,
            icono: AlertTriangle,
            alerta: true
        }
    ];

    // BÚSQUEDA Y FILTROS

    const filtrados = prestamos.filter(prestamo => {

        const texto = `
            ${prestamo.item}
            ${prestamo.codigo_sku}
            ${prestamo.responsable}
        `.toLowerCase();

        return (
            texto.includes(busqueda.toLowerCase()) &&
            (!filtro || obtenerEstado(prestamo) === filtro)
        );
    });

    return (
        <div>

            <div className="page-heading">

                <div>
                    <h1>Préstamos</h1>
                    <p>
                        Controla la entrega y devolución
                        de herramientas y equipos.
                    </p>
                </div>

                {puedeOperar && (
                    <button
                        className="primary-button"
                        disabled={cargando || guardando}
                        onClick={abrirFormulario}
                    >
                        <Plus size={18} />
                        Nuevo préstamo
                    </button>
                )}

            </div>

            <div className="stats-grid three-columns">

                {indicadores.map(indicador => {

                    const Icono = indicador.icono;

                    return (
                        <article
                            className={`stat-card ${
                                indicador.alerta ? 'stat-warning' : ''
                            }`}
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
                            placeholder="Buscar herramienta o responsable..."
                            value={busqueda}
                            onChange={e => setBusqueda(e.target.value)}
                        />

                    </div>

                    <select
                        className="filter-select"
                        value={filtro}
                        onChange={e => setFiltro(e.target.value)}
                    >
                        <option value="">Todos los estados</option>
                        <option value="activo">Activo</option>
                        <option value="devuelto">Devuelto</option>
                        <option value="atrasado">Atrasado</option>
                        <option value="cancelado">Cancelado</option>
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
                                <th>Herramienta</th>
                                <th>Responsable</th>
                                <th>Cantidad</th>
                                <th>Fecha préstamo</th>
                                <th>Devolución estimada</th>
                                <th>Devolución real</th>
                                <th>Estado</th>
                                {puedeOperar && <th>Acciones</th>}
                            </tr>
                        </thead>

                        <tbody>

                            {cargando || filtrados.length === 0 ? (

                                <tr>
                                    <td
                                        colSpan={puedeOperar ? 8 : 7}
                                        className="empty-state"
                                    >
                                        {cargando
                                            ? 'Cargando préstamos...'
                                            : error
                                                ? 'Error al cargar préstamos.'
                                                : 'No se encontraron préstamos.'}
                                    </td>
                                </tr>

                            ) : filtrados.map(prestamo => (

                                <tr key={prestamo.id}>

                                    <td>
                                        <strong>{prestamo.item}</strong>
                                        <small className="cell-detail">
                                            {prestamo.codigo_sku}
                                        </small>
                                    </td>

                                    <td>{prestamo.responsable}</td>

                                    <td>{prestamo.cantidad}</td>

                                    <td>
                                        {formatearFecha(
                                            prestamo.fecha_prestamo
                                        )}
                                    </td>

                                    <td>
                                        {formatearFecha(
                                            prestamo.fecha_devolucion_estimada
                                        )}
                                    </td>

                                    <td>
                                        {formatearFecha(
                                            prestamo.fecha_devolucion_real
                                        )}
                                    </td>

                                    <td>
                                        <span className={`status ${
                                            obtenerEstado(prestamo)
                                        }`}>
                                            {obtenerEstado(prestamo)}
                                        </span>
                                    </td>

                                    {puedeOperar && (

                                        <td>

                                            {['activo', 'atrasado']
                                                .includes(prestamo.estado) ? (

                                                <button
                                                    className="compact-button"
                                                    disabled={guardando}
                                                    onClick={() =>
                                                        devolver(prestamo)
                                                    }
                                                >
                                                    <Undo2 size={15} />
                                                    Devolver
                                                </button>

                                            ) : '—'}

                                        </td>

                                    )}

                                </tr>

                            ))}

                        </tbody>

                    </table>

                </div>

                <div className="table-footer">
                    Mostrando {filtrados.length} de {prestamos.length} préstamos
                </div>

            </section>

            {modal && (

                <Modal
                    titulo="Registrar préstamo"
                    onClose={() => setModal(false)}
                    ocupado={guardando}
                >

                    {errorModal && (
                        <div className="error-message">
                            <AlertCircle size={18} />
                            {errorModal}
                        </div>
                    )}

                    <form className="auth-form" onSubmit={crearPrestamo}>

                        <label>
                            Herramienta o equipo

                            <select
                                className="form-input"
                                name="itemId"
                                value={form.itemId}
                                onChange={cambiarCampo}
                                required
                            >
                                <option value="">
                                    Seleccionar activo
                                </option>

                                {disponibles.map(item => (
                                    <option key={item.id} value={item.id}>
                                        {item.nombre} ({item.stock_disponible} disponibles)
                                    </option>
                                ))}
                            </select>
                        </label>

                        {itemSeleccionado && (
                            <div className="info-message">
                                Stock disponible: {' '}
                                <strong>
                                    {itemSeleccionado.stock_disponible} unidades
                                </strong>
                            </div>
                        )}

                        <label>
                            Responsable

                            <select
                                className="form-input"
                                name="responsableId"
                                value={form.responsableId}
                                onChange={cambiarCampo}
                                required
                            >
                                <option value="">
                                    Seleccionar responsable
                                </option>

                                {responsables.map(usuario => (
                                    <option
                                        key={usuario.id}
                                        value={usuario.id}
                                    >
                                        {usuario.nombre_completo}
                                    </option>
                                ))}
                            </select>
                        </label>

                        <label>
                            Cantidad

                            <input
                                className="form-input"
                                type="number"
                                name="cantidad"
                                min="1"
                                max={itemSeleccionado?.stock_disponible}
                                step="1"
                                value={form.cantidad}
                                onChange={cambiarCampo}
                                required
                            />
                        </label>

                        <label>
                            Fecha y hora estimada de devolución

                            <input
                                className="form-input"
                                type="datetime-local"
                                name="fechaDevolucionEstimada"
                                value={form.fechaDevolucionEstimada}
                                onChange={cambiarCampo}
                                required
                            />
                        </label>

                        <label>
                            Observaciones

                            <textarea
                                className="form-input"
                                name="observaciones"
                                value={form.observaciones}
                                onChange={cambiarCampo}
                                placeholder="Trabajo o proyecto asignado..."
                                rows={3}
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
                                    !disponibles.length ||
                                    !responsables.length
                                }
                            >
                                {guardando
                                    ? 'Registrando...'
                                    : 'Registrar préstamo'}
                            </button>

                        </div>

                    </form>

                </Modal>

            )}

        </div>
    );
}