import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

import {
    HardHat,
    Building2,
    Plus,
    ArrowRight,
    LogOut,
    X,
    AlertCircle
} from 'lucide-react';

import { useAuth } from '../context/AuthContext';

const roles = {
    owner: 'Propietario',
    admin: 'Administrador',
    operador: 'Operador',
    lector: 'Lector'
};

export default function Organizaciones() {

    const {
        usuario,
        organizaciones,
        seleccionarOrganizacion,
        cargarOrganizaciones,
        request,
        logout
    } = useAuth();

    const navigate = useNavigate();

    const [modal, setModal] = useState(false);
    const [nombre, setNombre] = useState('');
    const [slug, setSlug] = useState('');
    const [error, setError] = useState('');
    const [cargando, setCargando] = useState(false);

    // GENERAR IDENTIFICADOR DE LA EMPRESA
    function generarSlug(texto) {

        return texto
            .toLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-+|-+$/g, '');
    }

    function cambiarNombre(event) {

        const valor = event.target.value;

        setNombre(valor);
        setSlug(generarSlug(valor));
    }

    // CREAR ORGANIZACIÓN
    async function crearOrganizacion(event) {

        event.preventDefault();

        setError('');
        setCargando(true);

        try {

            await request('/organizaciones', {
                method: 'POST',
                body: { nombre, slug }
            });

            await cargarOrganizaciones();

            setModal(false);
            setNombre('');
            setSlug('');

        } catch (error) {

            setError(error.message);

        } finally {

            setCargando(false);
        }
    }

    // ACCEDER A UNA ORGANIZACIÓN
    function acceder(id) {

        seleccionarOrganizacion(id);

        navigate('/dashboard');
    }

    function cerrarSesion() {

        logout();
        navigate('/login');
    }

    const iniciales = usuario?.nombre_completo
        ?.split(' ')
        .slice(0, 2)
        .map(palabra => palabra[0])
        .join('')
        .toUpperCase();

    return (
        <div className="workspace-page">

            <header className="workspace-header">

                <div className="brand-logo">

                    <HardHat size={34} />

                    <div>
                        <h2>ASSET<span>CONTROL</span></h2>
                        <small>INDUSTRIAL MANAGEMENT</small>
                    </div>

                </div>

                <div className="workspace-account">

                    <button
                        className="logout-button"
                        onClick={cerrarSesion}
                    >
                        <LogOut size={17} />
                        Cerrar sesión
                    </button>

                    <div className="avatar">
                        {iniciales}
                    </div>

                </div>

            </header>

            <main className="workspace-main">

                <span className="eyebrow">
                    ESPACIOS DE TRABAJO
                </span>

                <h1>
                    Hola, {usuario?.nombre_completo?.split(' ')[0]}
                </h1>

                <p className="workspace-description">
                    Selecciona la organización en la que deseas trabajar.
                </p>

                <div className="workspace-grid">

                    {organizaciones.map(org => (

                        <article
                            className="workspace-card"
                            key={org.id}
                        >

                            <div className="workspace-icon">
                                <Building2 size={25} />
                            </div>

                            <h3>{org.nombre}</h3>

                            <span className="role-label">
                                {roles[org.rol] || org.rol}
                            </span>

                            <button
                                className="dark-button"
                                onClick={() => acceder(org.id)}
                            >
                                Acceder al espacio
                                <ArrowRight size={17} />
                            </button>

                        </article>

                    ))}

                    <button
                        className="workspace-new"
                        onClick={() => {
                            setError('');
                            setModal(true);
                        }}
                    >

                        <div className="workspace-plus">
                            <Plus size={28} />
                        </div>

                        <h3>Nueva organización</h3>

                        <p>Crea tu propio espacio de trabajo.</p>

                    </button>

                </div>

            </main>

            <footer className="workspace-footer">
                ASSETCONTROL · CONTROL INTELIGENTE DE ACTIVOS
            </footer>

            {modal && (

                <div className="modal-overlay">

                    <section
                        className="modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="titulo-organizacion"
                    >

                        <div className="modal-header">

                            <h2 id="titulo-organizacion">
                                Nueva organización
                            </h2>

                            <button
                                className="icon-button"
                                aria-label="Cerrar"
                                disabled={cargando}
                                onClick={() => setModal(false)}
                            >
                                <X size={22} />
                            </button>

                        </div>

                        <p className="auth-description">
                            Crea un espacio para administrar los
                            activos de tu empresa.
                        </p>

                        {error && (

                            <div className="error-message">
                                <AlertCircle size={18} />
                                {error}
                            </div>

                        )}

                        <form
                            className="auth-form"
                            onSubmit={crearOrganizacion}
                        >

                            <label>
                                Nombre de la organización

                                <input
                                    className="form-input"
                                    value={nombre}
                                    onChange={cambiarNombre}
                                    placeholder="Constructora Andina S.A.S."
                                    maxLength={120}
                                    required
                                />
                            </label>

                            <label>
                                Identificador único (slug)

                                <input
                                    className="form-input"
                                    value={slug}
                                    onChange={e => setSlug(e.target.value)}
                                    pattern="[a-z0-9]+(-[a-z0-9]+)*"
                                    maxLength={120}
                                    required
                                />
                            </label>

                            <div className="info-message">
                                Serás el propietario de esta organización.
                            </div>

                            <button
                                className="primary-button"
                                disabled={cargando}
                                type="submit"
                            >
                                <Plus size={18} />

                                {cargando
                                    ? 'Creando organización...'
                                    : 'Crear organización'}
                            </button>

                        </form>

                    </section>

                </div>

            )}

        </div>
    );
}