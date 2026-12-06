import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import {
    Package,
    PackageCheck,
    ClipboardList,
    AlertTriangle,
    ArrowRight,
    HardHat,
    RefreshCw
} from 'lucide-react';

import { useAuth } from '../context/AuthContext';

export default function Dashboard() {

    const { request, organizacionActiva } = useAuth();

    const [items, setItems] = useState([]);
    const [prestamos, setPrestamos] = useState([]);
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState('');
    const [revision, setRevision] = useState(0);

    useEffect(() => {

        let vigente = true;

        async function cargarDatos() {

            setCargando(true);
            setError('');

            try {

                const [inventario, datosPrestamos] =
                    await Promise.all([
                        request('/items'),
                        request('/prestamos')
                    ]);

                if (vigente) {
                    setItems(inventario.items);
                    setPrestamos(datosPrestamos.prestamos);
                }

            } catch (error) {

                if (vigente) {
                    setError(error.message);
                }

            } finally {

                if (vigente) {
                    setCargando(false);
                }
            }
        }

        cargarDatos();

        return () => {
            vigente = false;
        };

    }, [organizacionActiva?.id, revision]);

    // INDICADORES DEL INVENTARIO

    const activos = items.filter(
        item => item.estado !== 'baja'
    );

    const disponibles = activos
        .filter(item => item.estado !== 'mantenimiento')
        .reduce(
            (total, item) =>
                total + Number(item.stock_disponible),
            0
        );

    const prestamosActivos = prestamos.filter(
        p => ['activo', 'atrasado'].includes(p.estado)
    ).length;

    const stockBajo = activos.filter(
        item =>
            Number(item.stock_disponible) <=
            Number(item.stock_minimo)
    ).length;

    const indicadores = [
        {
            titulo: 'Referencias activas',
            valor: activos.length,
            icono: Package
        },
        {
            titulo: 'Unidades disponibles',
            valor: disponibles,
            icono: PackageCheck
        },
        {
            titulo: 'Préstamos activos',
            valor: prestamosActivos,
            icono: ClipboardList,
            alerta: true
        },
        {
            titulo: 'Stock bajo',
            valor: stockBajo,
            icono: AlertTriangle,
            alerta: true
        }
    ];

    return (
        <div className="dashboard">

            <div className="page-heading">

                <div>
                    <h1>Control de activos</h1>

                    <p>
                        Resumen operativo de {organizacionActiva?.nombre}.
                    </p>
                </div>

                <button
                    className="secondary-button"
                    disabled={cargando}
                    onClick={() => setRevision(r => r + 1)}
                >
                    <RefreshCw size={17} />
                    Actualizar
                </button>

            </div>

            {error && (
                <div className="error-message" role="alert">
                    <AlertTriangle size={18} />
                    {error}
                </div>
            )}

            <div className="stats-grid">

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
                                    : indicador.valor.toLocaleString('es-CO')}
                            </strong>

                            <span>{indicador.titulo}</span>

                        </article>
                    );
                })}

            </div>

            <section className="industrial-banner">

                <div>
                    <span>GESTIÓN DE OBRA</span>

                    <h2>Cada herramienta bajo control.</h2>

                    <p>
                        Trazabilidad desde la bodega hasta
                        el frente de trabajo.
                    </p>
                </div>

                <HardHat size={100} />

            </section>

            <section className="content-card">

                <div className="content-card-header">

                    <div>
                        <h2>Resumen de inventario</h2>

                        <p>Activos y materiales registrados.</p>
                    </div>

                    <Link
                        className="primary-button"
                        to="/inventario"
                    >
                        Ver inventario
                        <ArrowRight size={17} />
                    </Link>

                </div>

                <div className="table-wrapper">

                    <table className="data-table">

                        <thead>
                            <tr>
                                <th>Código SKU</th>
                                <th>Nombre</th>
                                <th>Stock total</th>
                                <th>Disponible</th>
                                <th>Estado</th>
                            </tr>
                        </thead>

                        <tbody>

                            {cargando ? (

                                <tr>
                                    <td colSpan={5} className="empty-state">
                                        Cargando inventario...
                                    </td>
                                </tr>

                            ) : error ? (

                                <tr>
                                    <td colSpan={5} className="empty-state">
                                        No se pudieron cargar los datos.
                                    </td>
                                </tr>

                            ) : items.length === 0 ? (

                                <tr>
                                    <td colSpan={5} className="empty-state">
                                        Todavía no hay activos registrados.
                                    </td>
                                </tr>

                            ) : items.slice(0, 6).map(item => (

                                <tr key={item.id}>

                                    <td className="sku">
                                        {item.codigo_sku}
                                    </td>

                                    <td>{item.nombre}</td>

                                    <td>{item.stock_total}</td>

                                    <td>{item.stock_disponible}</td>

                                    <td>
                                        <span className={`status ${item.estado}`}>
                                            {item.estado}
                                        </span>
                                    </td>

                                </tr>

                            ))}

                        </tbody>

                    </table>

                </div>

            </section>

        </div>
    );
}