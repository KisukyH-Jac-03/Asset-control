import { useEffect, useState } from 'react';

import {
    Building2,
    ShieldCheck,
    Save,
    RefreshCw,
    CheckCircle2,
    AlertCircle,
    Database,
    Lock,
    Server
} from 'lucide-react';

import { useAuth } from '../context/AuthContext';

const roles = {
    owner: 'Propietario',
    admin: 'Administrador',
    operador: 'Operador',
    lector: 'Lector'
};

export default function Configuracion() {

    const { request, organizacionActiva } = useAuth();

    const puedeEditar = organizacionActiva?.rol === 'owner';

    const [organizacion, setOrganizacion] = useState(null);

    const [form, setForm] = useState({
        nombre: '',
        slug: ''
    });

    const [cargando, setCargando] = useState(true);
    const [guardando, setGuardando] = useState(false);

    const [error, setError] = useState('');
    const [mensaje, setMensaje] = useState('');

    // CONSULTAR ORGANIZACIÓN ACTUAL

    async function cargar() {

        setCargando(true);
        setError('');

        try {

            const datos = await request('/organizaciones');

            const actual = datos.organizaciones.find(
                o => o.id === organizacionActiva?.id
            );

            if (!actual) {
                throw new Error(
                    'No se encontró la organización activa.'
                );
            }

            setOrganizacion(actual);

            setForm({
                nombre: actual.nombre,
                slug: actual.slug
            });

        } catch (error) {

            setOrganizacion(null);
            setError(error.message);

        } finally {

            setCargando(false);
        }
    }

    useEffect(() => {

        setOrganizacion(null);
        setMensaje('');

        if (organizacionActiva?.id) {
            cargar();
        }

    }, [organizacionActiva?.id]);

    // ACTUALIZAR ORGANIZACIÓN

    async function guardar(event) {

        event.preventDefault();

        if (!puedeEditar) return;

        setGuardando(true);
        setError('');
        setMensaje('');

        try {

            const datos = await request('/organizaciones', {
                method: 'PUT',
                body: {
                    nombre: form.nombre.trim(),
                    slug: form.slug.trim().toLowerCase()
                }
            });

            setOrganizacion(anterior => ({
                ...anterior,
                ...datos.organizacion
            }));

            setForm({
                nombre: datos.organizacion.nombre,
                slug: datos.organizacion.slug
            });

            setMensaje(
                'Organización actualizada correctamente.'
            );

        } catch (error) {

            setError(error.message);

        } finally {

            setGuardando(false);
        }
    }

    function cambiarCampo(event) {

        const { name, value } = event.target;

        setForm(anterior => ({
            ...anterior,
            [name]: value
        }));
    }

    const hayCambios = organizacion && (
        form.nombre !== organizacion.nombre ||
        form.slug !== organizacion.slug
    );

    return (
        <div>

            <div className="page-heading">

                <div>
                    <h1>Configuración</h1>
                    <p>
                        Administra la información de tu organización.
                    </p>
                </div>

                <button
                    className="secondary-button"
                    onClick={cargar}
                    disabled={cargando || guardando}
                >
                    <RefreshCw size={17} />
                    Actualizar
                </button>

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

            {cargando ? (

                <div className="content-card empty-state">
                    Cargando configuración...
                </div>

            ) : organizacion && (

                <>

                    <section className="organization-banner">

                        <div className="organization-banner-icon">
                            <Building2 size={32} />
                        </div>

                        <div className="organization-banner-info">

                            <h2>{organizacion.nombre}</h2>

                            <p>
                                Organización activa ·
                                AssetControl Industrial
                            </p>

                        </div>

                        <span className="organization-plan">
                            {organizacion.plan.toUpperCase()}
                        </span>

                    </section>

                    <div className="settings-grid">

                        <section className="content-card settings-card">

                            <div className="settings-heading">

                                <Building2 size={21} />

                                <div>
                                    <h2>Información general</h2>
                                    <p>
                                        Datos de identificación empresarial.
                                    </p>
                                </div>

                            </div>

                            {!puedeEditar && (

                                <div className="info-message">
                                    <Lock size={17} />
                                    Solo el propietario puede
                                    modificar estos datos.
                                </div>

                            )}

                            <form
                                className="auth-form"
                                onSubmit={guardar}
                            >

                                <label>
                                    Nombre de la organización

                                    <input
                                        className="form-input"
                                        name="nombre"
                                        value={form.nombre}
                                        onChange={cambiarCampo}
                                        maxLength={120}
                                        disabled={
                                            !puedeEditar || guardando
                                        }
                                        required
                                    />

                                </label>

                                <label>
                                    Identificador (slug)

                                    <input
                                        className="form-input"
                                        name="slug"
                                        value={form.slug}
                                        onChange={cambiarCampo}
                                        pattern="[a-z0-9]+(-[a-z0-9]+)*"
                                        maxLength={120}
                                        disabled={
                                            !puedeEditar || guardando
                                        }
                                        required
                                    />

                                    <small className="settings-help">
                                        Utiliza letras minúsculas,
                                        números y guiones.
                                    </small>

                                </label>

                                <label>
                                    ID de la organización

                                    <input
                                        className="form-input"
                                        value={organizacion.id}
                                        readOnly
                                    />

                                </label>

                                {puedeEditar && (

                                    <div className="form-actions">

                                        <button
                                            type="button"
                                            className="secondary-button"
                                            disabled={guardando || !hayCambios}
                                            onClick={() => setForm({
                                                nombre: organizacion.nombre,
                                                slug: organizacion.slug
                                            })}
                                        >
                                            Cancelar cambios
                                        </button>

                                        <button
                                            type="submit"
                                            className="primary-button"
                                            disabled={guardando || !hayCambios}
                                        >
                                            <Save size={17} />

                                            {guardando
                                                ? 'Guardando...'
                                                : 'Guardar cambios'}
                                        </button>

                                    </div>

                                )}

                            </form>

                        </section>

                        <section className="content-card settings-card">

                            <div className="settings-heading">

                                <ShieldCheck size={21} />

                                <div>
                                    <h2>Información del servicio</h2>
                                    <p>Estado y permisos actuales.</p>
                                </div>

                            </div>

                            <div className="settings-details">

                                <div>
                                    <span>Plan actual</span>
                                    <strong>
                                        {organizacion.plan.toUpperCase()}
                                    </strong>
                                </div>

                                <div>
                                    <span>Rol asignado</span>
                                    <strong>
                                        {roles[organizacionActiva.rol]}
                                    </strong>
                                </div>

                                <div>
                                    <span>Estado</span>
                                    <span className={`status ${
                                        organizacion.activa
                                            ? 'activo'
                                            : 'inactivo'
                                    }`}>
                                        {organizacion.activa
                                            ? 'Activo'
                                            : 'Inactivo'}
                                    </span>
                                </div>

                                <div>
                                    <span>Fecha de creación</span>
                                    <strong>
                                        {new Date(
                                            organizacion.creado_en
                                        ).toLocaleDateString('es-CO')}
                                    </strong>
                                </div>

                                <div>
                                    <span>Arquitectura</span>
                                    <strong>Multitenant</strong>
                                </div>

                                <div>
                                    <span>Versión</span>
                                    <strong>1.0.0</strong>
                                </div>

                            </div>

                        </section>

                    </div>

                    <section className="content-card settings-card">

                        <div className="settings-heading">

                            <Server size={21} />

                            <div>
                                <h2>Seguridad e infraestructura</h2>
                                <p>
                                    Características de la arquitectura
                                    de AssetControl.
                                </p>
                            </div>

                        </div>

                        <div className="security-features">

                            <article>

                                <Database size={24} />

                                <strong>Aislamiento de datos</strong>

                                <p>
                                    Políticas Row Level Security
                                    en PostgreSQL.
                                </p>

                            </article>

                            <article>

                                <Lock size={24} />

                                <strong>Autenticación segura</strong>

                                <p>
                                    Tokens JWT y contraseñas
                                    protegidas mediante bcrypt.
                                </p>

                            </article>

                            <article>

                                <ShieldCheck size={24} />

                                <strong>Auditoría automática</strong>

                                <p>
                                    Trazabilidad de operaciones
                                    mediante triggers SQL.
                                </p>

                            </article>

                        </div>

                    </section>

                </>

            )}

        </div>
    );
}