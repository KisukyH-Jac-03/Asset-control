import { useEffect, useState } from 'react';

import {
    Plus,
    Search,
    Pencil,
    Trash2,
    Package,
    Boxes,
    PackageCheck,
    RefreshCw,
    AlertCircle,
    CheckCircle2
} from 'lucide-react';

import { useAuth } from '../context/AuthContext';
import Modal from '../components/Modal';

const formularioInicial = {
    categoriaId: '',
    ubicacionId: '',
    codigoSku: '',
    nombre: '',
    tipoItem: 'activo',
    stockTotal: 1,
    stockMinimo: 0
};

export default function Inventario() {

    const { request, organizacionActiva } = useAuth();

    const puedeEditar = [
        'owner', 'admin', 'operador'
    ].includes(organizacionActiva?.rol);

    const puedeEliminar = [
        'owner', 'admin'
    ].includes(organizacionActiva?.rol);

    const [items, setItems] = useState([]);
    const [categorias, setCategorias] = useState([]);
    const [ubicaciones, setUbicaciones] = useState([]);

    const [busqueda, setBusqueda] = useState('');
    const [tipo, setTipo] = useState('');
    const [estado, setEstado] = useState('');

    const [cargando, setCargando] = useState(true);
    const [guardando, setGuardando] = useState(false);

    const [error, setError] = useState('');
    const [errorModal, setErrorModal] = useState('');
    const [mensaje, setMensaje] = useState('');

    const [modal, setModal] = useState(false);
    const [editando, setEditando] = useState(null);
    const [form, setForm] = useState(formularioInicial);

    // CARGAR INFORMACIÓN

    async function cargar() {

        setCargando(true);
        setError('');

        try {

            const [a, b, c] = await Promise.all([
                request('/items'),
                request('/categorias'),
                request('/ubicaciones')
            ]);

            setItems(a.items);
            setCategorias(b.categorias);
            setUbicaciones(c.ubicaciones);

        } catch (error) {

            setError(error.message);

        } finally {

            setCargando(false);
        }
    }

    useEffect(() => {
        cargar();
    }, [organizacionActiva?.id]);

    // ABRIR FORMULARIO

    function abrirFormulario(item = null) {

        setEditando(item);
        setErrorModal('');
        setMensaje('');

        if (item) {

            setForm({
                categoriaId: item.categoria_id,
                ubicacionId: item.ubicacion_id,
                codigoSku: item.codigo_sku,
                nombre: item.nombre,
                tipoItem: item.tipo_item,
                stockTotal: item.stock_total,
                stockMinimo: item.stock_minimo
            });

        } else {

            setForm({
                ...formularioInicial,
                categoriaId: categorias[0]?.id || '',
                ubicacionId: ubicaciones[0]?.id || ''
            });
        }

        setModal(true);
    }

    function cambiarCampo(event) {

        setForm(anterior => ({
            ...anterior,
            [event.target.name]: event.target.value
        }));
    }

    // GUARDAR ITEM

    async function guardar(event) {

        event.preventDefault();

        setGuardando(true);
        setErrorModal('');

        const body = {
            categoriaId: form.categoriaId,
            ubicacionId: form.ubicacionId,
            codigoSku: form.codigoSku.trim(),
            nombre: form.nombre.trim(),
            stockMinimo: Number(form.stockMinimo)
        };

        if (!editando) {

            body.tipoItem = form.tipoItem;
            body.stockTotal = Number(form.stockTotal);
        }

        try {

            const datos = await request(
                editando ? `/items/${editando.id}` : '/items',
                {
                    method: editando ? 'PUT' : 'POST',
                    body
                }
            );

            setMensaje(datos.mensaje);
            setModal(false);

            await cargar();

        } catch (error) {

            setErrorModal(error.message);

        } finally {

            setGuardando(false);
        }
    }

    // DAR DE BAJA

    async function darDeBaja(item) {

        const confirmar = window.confirm(
            `¿Deseas dar de baja "${item.nombre}"? Se conservará su historial.`
        );

        if (!confirmar) return;

        setGuardando(true);
        setError('');
        setMensaje('');

        try {

            const datos = await request(
                `/items/${item.id}`,
                { method: 'DELETE' }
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

    const activos = items.filter(i => i.estado !== 'baja');

    const stockTotal = activos.reduce(
        (total, i) => total + Number(i.stock_total), 0
    );

    const stockDisponible = activos
        .filter(i => i.estado !== 'mantenimiento')
        .reduce(
            (total, i) => total + Number(i.stock_disponible), 0
        );

    const indicadores = [
        {
            titulo: 'Referencias activas',
            valor: activos.length,
            icono: Package
        },
        {
            titulo: 'Stock total',
            valor: stockTotal,
            icono: Boxes
        },
        {
            titulo: 'Unidades disponibles',
            valor: stockDisponible,
            icono: PackageCheck
        }
    ];

    // BÚSQUEDA Y FILTROS

    const filtrados = items.filter(item => {

        const texto = `
            ${item.nombre}
            ${item.codigo_sku}
            ${item.categoria}
            ${item.ubicacion}
        `.toLowerCase();

        return (
            texto.includes(busqueda.toLowerCase()) &&
            (!tipo || item.tipo_item === tipo) &&
            (!estado || item.estado === estado)
        );
    });

    return (
        <div>

            <div className="page-heading">

                <div>
                    <h1>Inventario</h1>
                    <p>
                        Administra los activos y materiales
                        de tu organización.
                    </p>
                </div>

                {puedeEditar && (

                    <button
                        className="primary-button"
                        disabled={cargando || guardando}
                        onClick={() => abrirFormulario()}
                    >
                        <Plus size={18} />
                        Registrar ítem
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
                            placeholder="Buscar nombre o SKU..."
                            value={busqueda}
                            onChange={e => setBusqueda(e.target.value)}
                        />

                    </div>

                    <select
                        className="filter-select"
                        value={tipo}
                        onChange={e => setTipo(e.target.value)}
                    >
                        <option value="">Todos los tipos</option>
                        <option value="activo">Activo</option>
                        <option value="consumible">Consumible</option>
                    </select>

                    <select
                        className="filter-select"
                        value={estado}
                        onChange={e => setEstado(e.target.value)}
                    >
                        <option value="">Todos los estados</option>
                        <option value="disponible">Disponible</option>
                        <option value="prestado">Prestado</option>
                        <option value="mantenimiento">Mantenimiento</option>
                        <option value="baja">Baja</option>
                    </select>

                    <button
                        className="secondary-button"
                        onClick={cargar}
                        disabled={cargando || guardando}
                    >
                        <RefreshCw size={16} />
                    </button>

                </div>

                <div className="table-wrapper">

                    <table className="data-table">

                        <thead>
                            <tr>
                                <th>SKU</th>
                                <th>Nombre</th>
                                <th>Categoría</th>
                                <th>Ubicación</th>
                                <th>Tipo</th>
                                <th>Total</th>
                                <th>Disponible</th>
                                <th>Mínimo</th>
                                <th>Estado</th>
                                {puedeEditar && <th>Acciones</th>}
                            </tr>
                        </thead>

                        <tbody>

                            {cargando || filtrados.length === 0 ? (

                                <tr>
                                    <td
                                        colSpan={puedeEditar ? 10 : 9}
                                        className="empty-state"
                                    >
                                        {cargando
                                            ? 'Cargando inventario...'
                                            : error
                                                ? 'No se pudo cargar el inventario.'
                                                : 'No se encontraron ítems.'}
                                    </td>
                                </tr>

                            ) : filtrados.map(item => (

                                <tr key={item.id}>

                                    <td className="sku">
                                        {item.codigo_sku}
                                    </td>

                                    <td><strong>{item.nombre}</strong></td>

                                    <td>{item.categoria}</td>
                                    <td>{item.ubicacion}</td>
                                    <td>{item.tipo_item}</td>
                                    <td>{item.stock_total}</td>

                                    <td>
                                        <strong className={
                                            Number(item.stock_disponible) <=
                                            Number(item.stock_minimo)
                                                ? 'stock-alert'
                                                : ''
                                        }>
                                            {item.stock_disponible}
                                        </strong>
                                    </td>

                                    <td>{item.stock_minimo}</td>

                                    <td>
                                        <span className={`status ${item.estado}`}>
                                            {item.estado}
                                        </span>
                                    </td>

                                    {puedeEditar && (

                                        <td>
                                            <div className="table-actions">

                                                <button
                                                    className="action-button"
                                                    title="Editar"
                                                    aria-label="Editar"
                                                    disabled={
                                                        guardando ||
                                                        item.estado === 'baja'
                                                    }
                                                    onClick={() =>
                                                        abrirFormulario(item)
                                                    }
                                                >
                                                    <Pencil size={16} />
                                                </button>

                                                {puedeEliminar &&
                                                    item.estado !== 'baja' && (

                                                    <button
                                                        className="action-button danger"
                                                        title="Dar de baja"
                                                        aria-label="Dar de baja"
                                                        disabled={guardando}
                                                        onClick={() =>
                                                            darDeBaja(item)
                                                        }
                                                    >
                                                        <Trash2 size={16} />
                                                    </button>

                                                )}

                                            </div>
                                        </td>

                                    )}

                                </tr>

                            ))}

                        </tbody>

                    </table>

                </div>

                <div className="table-footer">
                    Mostrando {filtrados.length} de {items.length} registros
                </div>

            </section>

            {modal && (

                <Modal
                    titulo={editando ? 'Editar ítem' : 'Registrar ítem'}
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
                            Nombre del ítem

                            <input
                                className="form-input"
                                name="nombre"
                                value={form.nombre}
                                onChange={cambiarCampo}
                                placeholder="Taladro industrial Bosch"
                                required
                            />
                        </label>

                        <label>
                            Código SKU

                            <input
                                className="form-input"
                                name="codigoSku"
                                value={form.codigoSku}
                                onChange={cambiarCampo}
                                placeholder="TAL-BOS-001"
                                required
                            />
                        </label>

                        <label>
                            Categoría

                            <select
                                className="form-input"
                                name="categoriaId"
                                value={form.categoriaId}
                                onChange={cambiarCampo}
                                required
                            >
                                <option value="">
                                    Seleccionar categoría
                                </option>

                                {categorias.map(c => (
                                    <option key={c.id} value={c.id}>
                                        {c.nombre}
                                    </option>
                                ))}
                            </select>
                        </label>

                        <label>
                            Ubicación

                            <select
                                className="form-input"
                                name="ubicacionId"
                                value={form.ubicacionId}
                                onChange={cambiarCampo}
                                required
                            >
                                <option value="">
                                    Seleccionar ubicación
                                </option>

                                {ubicaciones.map(u => (
                                    <option key={u.id} value={u.id}>
                                        {u.nombre}
                                    </option>
                                ))}
                            </select>
                        </label>

                        <label>
                            Tipo de ítem

                            <select
                                className="form-input"
                                name="tipoItem"
                                value={form.tipoItem}
                                onChange={cambiarCampo}
                                disabled={Boolean(editando)}
                            >
                                <option value="activo">Activo</option>
                                <option value="consumible">Consumible</option>
                            </select>
                        </label>

                        <div className="form-grid">

                            <label>
                                Stock total

                                <input
                                    className="form-input"
                                    type="number"
                                    name="stockTotal"
                                    min="0"
                                    step="1"
                                    value={form.stockTotal}
                                    onChange={cambiarCampo}
                                    disabled={Boolean(editando)}
                                    required
                                />
                            </label>

                            <label>
                                Stock mínimo

                                <input
                                    className="form-input"
                                    type="number"
                                    name="stockMinimo"
                                    min="0"
                                    step="1"
                                    value={form.stockMinimo}
                                    onChange={cambiarCampo}
                                    required
                                />
                            </label>

                        </div>

                        {editando && (

                            <div className="info-message">
                                Las cantidades se modifican desde
                                el módulo de movimientos de stock.
                            </div>

                        )}

                        {(!categorias.length || !ubicaciones.length) && (

                            <div className="info-message">
                                Debes registrar al menos una categoría
                                y una ubicación antes de crear un ítem.
                            </div>

                        )}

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
                                className="primary-button"
                                type="submit"
                                disabled={
                                    guardando ||
                                    !categorias.length ||
                                    !ubicaciones.length
                                }
                            >
                                {guardando
                                    ? 'Guardando...'
                                    : 'Guardar ítem'}
                            </button>

                        </div>

                    </form>

                </Modal>

            )}

        </div>
    );
}