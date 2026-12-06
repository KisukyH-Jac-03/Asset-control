import { useEffect, useState } from 'react';

import {
    ShieldCheck,
    FilePlus,
    FilePenLine,
    Trash2,
    Search,
    RefreshCw,
    Eye,
    AlertCircle
} from 'lucide-react';

import { useAuth } from '../context/AuthContext';
import Modal from '../components/Modal';

const nombresTablas = {
    items: 'Inventario',
    categorias: 'Categorías',
    ubicaciones: 'Ubicaciones',
    prestamos: 'Préstamos',
    movimientos_stock: 'Movimientos de stock',
    membresias_organizacion: 'Membresías'
};

const operaciones = {
    INSERT: 'Creación',
    UPDATE: 'Modificación',
    DELETE: 'Eliminación'
};

export default function Auditoria() {

    const { request, organizacionActiva } = useAuth();

    const autorizado = ['owner', 'admin'].includes(
        organizacionActiva?.rol
    );

    const [registros, setRegistros] = useState([]);
    const [busqueda, setBusqueda] = useState('');
    const [tabla, setTabla] = useState('');
    const [operacion, setOperacion] = useState('');

    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState('');

    const [seleccionado, setSeleccionado] = useState(null);

    // CONSULTAR AUDITORÍA

    async function cargar() {

        setCargando(true);
        setError('');

        try {

            const datos = await request('/auditoria');

            setRegistros(datos.registros);

        } catch (error) {

            setRegistros([]);
            setError(error.message);

        } finally {

            setCargando(false);
        }
    }

    useEffect(() => {

        setRegistros([]);
        setSeleccionado(null);

        if (autorizado) {
            cargar();
        }

    }, [organizacionActiva?.id, autorizado]);

    // INDICADORES

    const indicadores = [
        {
            titulo: 'Registros recientes',
            valor: registros.length,
            icono: ShieldCheck
        },
        {
            titulo: 'Creaciones',
            valor: registros.filter(
                r => r.operacion === 'INSERT'
            ).length,
            icono: FilePlus
        },
        {
            titulo: 'Modificaciones',
            valor: registros.filter(
                r => r.operacion === 'UPDATE'
            ).length,
            icono: FilePenLine
        },
        {
            titulo: 'Eliminaciones',
            valor: registros.filter(
                r => r.operacion === 'DELETE'
            ).length,
            icono: Trash2,
            alerta: true
        }
    ];

    // FILTROS

    const filtrados = registros.filter(registro => {

        const texto = `
            ${registro.usuario || 'Sistema'}
            ${registro.tabla_afectada}
            ${nombresTablas[registro.tabla_afectada] || ''}
            ${registro.registro_id}
            ${registro.operacion}
        `.toLowerCase();

        return (
            texto.includes(busqueda.toLowerCase()) &&
            (!tabla || registro.tabla_afectada === tabla) &&
            (!operacion || registro.operacion === operacion)
        );
    });

    // IDENTIFICAR CAMPOS MODIFICADOS

    function obtenerCambios(registro) {

        if (registro.operacion !== 'UPDATE') {
            return [];
        }

        const anteriores = registro.datos_anteriores || {};
        const nuevos = registro.datos_nuevos || {};

        const campos = new Set([
            ...Object.keys(anteriores),
            ...Object.keys(nuevos)
        ]);

        return [...campos]
            .filter(campo =>
                JSON.stringify(anteriores[campo]) !==
                JSON.stringify(nuevos[campo])
            )
            .map(campo => ({
                campo,
                anterior: anteriores[campo],
                nuevo: nuevos[campo]
            }));
    }

    function mostrarValor(valor) {

        if (valor === null || valor === undefined) {
            return '—';
        }

        if (typeof valor === 'object') {
            return JSON.stringify(valor);
        }

        return String(valor);
    }

    // CONTROL DE ACCESO

    if (!autorizado) {

        return (
            <div className="content-card access-denied">

                <ShieldCheck size={48} />

                <h2>Acceso restringido</h2>

                <p>
                    Solo los propietarios y administradores
                    pueden consultar la auditoría.
                </p>

            </div>
        );
    }

    return (
        <div>

            <div className="page-heading">

                <div>
                    <h1>Auditoría</h1>
                    <p>
                        Trazabilidad y control de las
                        operaciones del sistema.
                    </p>
                </div>

                <button
                    className="secondary-button"
                    onClick={cargar}
                    disabled={cargando}
                >
                    <RefreshCw size={17} />
                    Actualizar
                </button>

            </div>

            <div className="stats-grid">

                {indicadores.map(indicador => {

                    const Icono = indicador.icono;

                    return (
                        <article
                            key={indicador.titulo}
                            className={`stat-card ${
                                indicador.alerta
                                    ? 'stat-warning'
                                    : ''
                            }`}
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

            <div className="audit-banner">

                <ShieldCheck size={25} />

                <div>
                    <strong>Auditoría automática activa</strong>

                    <p>
                        Los registros son generados por
                        triggers de PostgreSQL y no pueden
                        modificarse desde la aplicación.
                    </p>
                </div>

            </div>

            {error && (

                <div className="error-message">
                    <AlertCircle size={18} />
                    {error}
                </div>

            )}

            <section className="content-card">

                <div className="module-toolbar">

                    <div className="search-box">

                        <Search size={18} />

                        <input
                            placeholder="Buscar usuario o registro..."
                            value={busqueda}
                            onChange={e =>
                                setBusqueda(e.target.value)
                            }
                        />

                    </div>

                    <select
                        className="filter-select"
                        value={tabla}
                        onChange={e => setTabla(e.target.value)}
                    >

                        <option value="">Todas las tablas</option>

                        {Object.entries(nombresTablas).map(
                            ([valor, nombre]) => (
                                <option key={valor} value={valor}>
                                    {nombre}
                                </option>
                            )
                        )}

                    </select>

                    <select
                        className="filter-select"
                        value={operacion}
                        onChange={e => setOperacion(e.target.value)}
                    >

                        <option value="">
                            Todas las operaciones
                        </option>

                        <option value="INSERT">Creaciones</option>
                        <option value="UPDATE">Modificaciones</option>
                        <option value="DELETE">Eliminaciones</option>

                    </select>

                </div>

                <div className="table-wrapper">

                    <table className="data-table">

                        <thead>
                            <tr>
                                <th>ID</th>
                                <th>Fecha y hora</th>
                                <th>Usuario</th>
                                <th>Tabla afectada</th>
                                <th>Operación</th>
                                <th>Detalle</th>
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
                                            ? 'Cargando auditoría...'
                                            : error
                                                ? 'Error al cargar registros.'
                                                : 'No se encontraron registros.'}
                                    </td>
                                </tr>

                            ) : filtrados.map(registro => (

                                <tr key={registro.id}>

                                    <td className="sku">
                                        #{registro.id}
                                    </td>

                                    <td className="date-cell">
                                        {new Date(
                                            registro.creado_en
                                        ).toLocaleString('es-CO')}
                                    </td>

                                    <td>
                                        {registro.usuario ||
                                            'Sistema / BD'}
                                    </td>

                                    <td>
                                        <strong>
                                            {nombresTablas[
                                                registro.tabla_afectada
                                            ] || registro.tabla_afectada}
                                        </strong>

                                        <small className="cell-detail">
                                            {registro.tabla_afectada}
                                        </small>
                                    </td>

                                    <td>

                                        <span className={`status audit-${
                                            registro.operacion.toLowerCase()
                                        }`}>
                                            {registro.operacion}
                                        </span>

                                    </td>

                                    <td>

                                        <button
                                            className="compact-button"
                                            onClick={() =>
                                                setSeleccionado(registro)
                                            }
                                        >
                                            <Eye size={15} />
                                            Ver detalle
                                        </button>

                                    </td>

                                </tr>

                            ))}

                        </tbody>

                    </table>

                </div>

                <div className="table-footer">
                    Mostrando {filtrados.length} de {registros.length}
                    {' '}registros recientes. Máximo 200.
                </div>

            </section>

            {seleccionado && (

                <Modal
                    titulo={`Registro de auditoría #${seleccionado.id}`}
                    onClose={() => setSeleccionado(null)}
                >

                    <div className="audit-detail">

                        <div className="audit-metadata">

                            <div>
                                <small>Usuario</small>
                                <strong>
                                    {seleccionado.usuario ||
                                        'Sistema / BD'}
                                </strong>
                            </div>

                            <div>
                                <small>Operación</small>
                                <strong>
                                    {operaciones[seleccionado.operacion]}
                                </strong>
                            </div>

                            <div>
                                <small>Tabla afectada</small>
                                <strong>
                                    {seleccionado.tabla_afectada}
                                </strong>
                            </div>

                            <div>
                                <small>Fecha y hora</small>
                                <strong>
                                    {new Date(
                                        seleccionado.creado_en
                                    ).toLocaleString('es-CO')}
                                </strong>
                            </div>

                        </div>

                        <div className="audit-record-id">
                            <small>Identificador del registro</small>
                            <code>{seleccionado.registro_id}</code>
                        </div>

                        {seleccionado.operacion === 'UPDATE' && (

                            <section className="audit-changes">

                                <h3>Campos modificados</h3>

                                <div className="table-wrapper">

                                    <table className="data-table">

                                        <thead>
                                            <tr>
                                                <th>Campo</th>
                                                <th>Antes</th>
                                                <th>Después</th>
                                            </tr>
                                        </thead>

                                        <tbody>

                                            {obtenerCambios(
                                                seleccionado
                                            ).map(cambio => (

                                                <tr key={cambio.campo}>

                                                    <td>
                                                        {cambio.campo}
                                                    </td>

                                                    <td className="old-value">
                                                        {mostrarValor(
                                                            cambio.anterior
                                                        )}
                                                    </td>

                                                    <td className="new-value">
                                                        {mostrarValor(
                                                            cambio.nuevo
                                                        )}
                                                    </td>

                                                </tr>

                                            ))}

                                        </tbody>

                                    </table>

                                </div>

                            </section>

                        )}

                        <section className="audit-json-section">

                            <h3>Datos anteriores</h3>

                            <pre className="audit-json">
                                {seleccionado.datos_anteriores
                                    ? JSON.stringify(
                                        seleccionado.datos_anteriores,
                                        null,
                                        2
                                    )
                                    : 'No existen datos anteriores.'}
                            </pre>

                        </section>

                        <section className="audit-json-section">

                            <h3>Datos nuevos</h3>

                            <pre className="audit-json">
                                {seleccionado.datos_nuevos
                                    ? JSON.stringify(
                                        seleccionado.datos_nuevos,
                                        null,
                                        2
                                    )
                                    : 'No existen datos nuevos.'}
                            </pre>

                        </section>

                        <div className="form-actions">

                            <button
                                className="secondary-button"
                                onClick={() => setSeleccionado(null)}
                            >
                                Cerrar
                            </button>

                        </div>

                    </div>

                </Modal>

            )}

        </div>
    );
}