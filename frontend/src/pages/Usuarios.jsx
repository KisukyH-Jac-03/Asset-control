import { useEffect, useState } from 'react';

import {
    Users,
    UserCheck,
    UserX,
    UserPlus,
    Search,
    RefreshCw,
    Pencil,
    ShieldCheck,
    AlertCircle,
    CheckCircle2
} from 'lucide-react';

import { useAuth } from '../context/AuthContext';
import Modal from '../components/Modal';

const roles = {
    owner: 'Propietario',
    admin: 'Administrador',
    operador: 'Operador',
    lector: 'Lector'
};

const formularioInicial = {
    nombreCompleto: '',
    email: '',
    password: '',
    rol: 'lector',
    activa: true
};

export default function Usuarios() {

    const {
        request,
        usuario,
        organizacionActiva
    } = useAuth();

    const rolActual = organizacionActiva?.rol;

    const autorizado = ['owner', 'admin'].includes(
        rolActual
    );

    const rolesPermitidos = rolActual === 'owner'
        ? ['admin', 'operador', 'lector']
        : ['operador', 'lector'];

    const [usuarios, setUsuarios] = useState([]);

    const [busqueda, setBusqueda] = useState('');
    const [filtroRol, setFiltroRol] = useState('');
    const [filtroEstado, setFiltroEstado] = useState('');

    const [cargando, setCargando] = useState(true);
    const [guardando, setGuardando] = useState(false);

    const [error, setError] = useState('');
    const [errorModal, setErrorModal] = useState('');
    const [mensaje, setMensaje] = useState('');

    const [modal, setModal] = useState(false);
    const [editando, setEditando] = useState(null);
    const [form, setForm] = useState(formularioInicial);

    // CONSULTAR USUARIOS

    async function cargar() {

        setCargando(true);
        setError('');

        try {

            const datos = await request('/usuarios');

            setUsuarios(datos.usuarios);

        } catch (error) {

            setUsuarios([]);
            setError(error.message);

        } finally {

            setCargando(false);
        }
    }

    useEffect(() => {

        setUsuarios([]);
        setModal(false);

        if (autorizado) {
            cargar();
        }

    }, [organizacionActiva?.id, autorizado]);

    // VALIDAR PERMISOS DE EDICIÓN

    function puedeEditar(persona) {

        if (!autorizado) return false;

        if (persona.id === usuario?.id) {
            return false;
        }

        if (persona.rol === 'owner') {
            return false;
        }

        if (
            rolActual === 'admin' &&
            persona.rol === 'admin'
        ) {
            return false;
        }

        return true;
    }

    // ABRIR FORMULARIO

    function abrirFormulario(persona = null) {

        setEditando(persona);
        setErrorModal('');
        setMensaje('');

        if (persona) {

            setForm({
                nombreCompleto: persona.nombre_completo,
                email: persona.email,
                password: '',
                rol: persona.rol,
                activa: persona.membresia_activa
            });

        } else {

            setForm(formularioInicial);
        }

        setModal(true);
    }

    function cambiarCampo(event) {

        const { name, value, type, checked } = event.target;

        setForm(anterior => ({
            ...anterior,
            [name]: type === 'checkbox'
                ? checked
                : value
        }));
    }

    // CREAR USUARIO O MODIFICAR MEMBRESÍA

    async function guardar(event) {

        event.preventDefault();

        setGuardando(true);
        setErrorModal('');

        try {

            let datos;

            if (editando) {

                datos = await request(
                    `/usuarios/membresias/${editando.membresia_id}`,
                    {
                        method: 'PATCH',
                        body: {
                            rol: form.rol,
                            activa: form.activa
                        }
                    }
                );

            } else {

                datos = await request('/usuarios', {
                    method: 'POST',
                    body: {
                        nombreCompleto: form.nombreCompleto.trim(),
                        email: form.email.trim(),
                        password: form.password,
                        rol: form.rol
                    }
                });
            }

            setMensaje(datos.mensaje);
            setModal(false);
            setForm(formularioInicial);

            await cargar();

        } catch (error) {

            setErrorModal(error.message);

        } finally {

            setGuardando(false);
        }
    }

    // INICIALES DEL USUARIO

    function obtenerIniciales(nombre) {

        return nombre
            .trim()
            .split(/\s+/)
            .slice(0, 2)
            .map(palabra => palabra[0])
            .join('')
            .toUpperCase();
    }

    // INDICADORES

    const activos = usuarios.filter(
        u => u.activo && u.membresia_activa
    ).length;

    const indicadores = [
        {
            titulo: 'Personal registrado',
            valor: usuarios.length,
            icono: Users
        },
        {
            titulo: 'Accesos activos',
            valor: activos,
            icono: UserCheck
        },
        {
            titulo: 'Accesos inactivos',
            valor: usuarios.length - activos,
            icono: UserX,
            alerta: true
        }
    ];

    // FILTROS

    const filtrados = usuarios.filter(persona => {

        const texto = `
            ${persona.nombre_completo}
            ${persona.email}
            ${roles[persona.rol]}
        `.toLowerCase();

        const activo =
            persona.activo && persona.membresia_activa;

        return (
            texto.includes(busqueda.toLowerCase()) &&
            (!filtroRol || persona.rol === filtroRol) &&
            (
                !filtroEstado ||
                (filtroEstado === 'activo' && activo) ||
                (filtroEstado === 'inactivo' && !activo)
            )
        );
    });

    // CONTROL DE ACCESO

    if (!autorizado) {

        return (
            <div className="content-card access-denied">

                <ShieldCheck size={48} />

                <h2>Acceso restringido</h2>

                <p>
                    Solo los propietarios y administradores
                    pueden gestionar el personal.
                </p>

            </div>
        );
    }

    return (
        <div>

            <div className="page-heading">

                <div>
                    <h1>Usuarios y permisos</h1>

                    <p>
                        Administra el personal y sus
                        niveles de acceso a la organización.
                    </p>
                </div>

                <button
                    className="primary-button"
                    disabled={cargando || guardando}
                    onClick={() => abrirFormulario()}
                >
                    <UserPlus size={18} />
                    Nuevo usuario
                </button>

            </div>

            <div className="stats-grid three-columns">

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
                            placeholder="Buscar nombre o correo..."
                            value={busqueda}
                            onChange={e =>
                                setBusqueda(e.target.value)
                            }
                        />

                    </div>

                    <select
                        className="filter-select"
                        value={filtroRol}
                        onChange={e => setFiltroRol(e.target.value)}
                    >

                        <option value="">Todos los roles</option>

                        {Object.entries(roles).map(([valor, nombre]) => (
                            <option key={valor} value={valor}>
                                {nombre}
                            </option>
                        ))}

                    </select>

                    <select
                        className="filter-select"
                        value={filtroEstado}
                        onChange={e =>
                            setFiltroEstado(e.target.value)
                        }
                    >
                        <option value="">Todos los estados</option>
                        <option value="activo">Activo</option>
                        <option value="inactivo">Inactivo</option>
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
                                <th>Usuario</th>
                                <th>Rol</th>
                                <th>Estado</th>
                                <th>Fecha de vinculación</th>
                                <th>Acciones</th>
                            </tr>
                        </thead>

                        <tbody>

                            {cargando || filtrados.length === 0 ? (

                                <tr>
                                    <td
                                        colSpan={5}
                                        className="empty-state"
                                    >
                                        {cargando
                                            ? 'Cargando usuarios...'
                                            : error
                                                ? 'Error al cargar usuarios.'
                                                : 'No se encontraron usuarios.'}
                                    </td>
                                </tr>

                            ) : filtrados.map(persona => (

                                <tr key={persona.membresia_id}>

                                    <td>

                                        <div className="user-cell">

                                            <div className="user-avatar">
                                                {obtenerIniciales(
                                                    persona.nombre_completo
                                                )}
                                            </div>

                                            <div>

                                                <strong>
                                                    {persona.nombre_completo}

                                                    {persona.id === usuario?.id && (
                                                        <span className="current-user-label">
                                                            Tú
                                                        </span>
                                                    )}
                                                </strong>

                                                <small className="cell-detail">
                                                    {persona.email}
                                                </small>

                                            </div>

                                        </div>

                                    </td>

                                    <td>

                                        <span className={`status role-${persona.rol}`}>
                                            {roles[persona.rol]}
                                        </span>

                                    </td>

                                    <td>

                                        <span className={`status ${
                                            persona.activo &&
                                            persona.membresia_activa
                                                ? 'activo'
                                                : 'inactivo'
                                        }`}>
                                            {persona.activo &&
                                            persona.membresia_activa
                                                ? 'Activo'
                                                : 'Inactivo'}
                                        </span>

                                    </td>

                                    <td>

                                        {new Date(
                                            persona.creado_en
                                        ).toLocaleDateString('es-CO')}

                                    </td>

                                    <td>

                                        {puedeEditar(persona) ? (

                                            <button
                                                className="compact-button"
                                                disabled={guardando}
                                                onClick={() =>
                                                    abrirFormulario(persona)
                                                }
                                            >
                                                <Pencil size={14} />
                                                Editar acceso
                                            </button>

                                        ) : (

                                            <span className="protected-label">
                                                <ShieldCheck size={15} />
                                                Protegido
                                            </span>

                                        )}

                                    </td>

                                </tr>

                            ))}

                        </tbody>

                    </table>

                </div>

                <div className="table-footer">
                    Mostrando {filtrados.length} de {usuarios.length} usuarios
                </div>

            </section>

            {modal && (

                <Modal
                    titulo={editando
                        ? 'Editar acceso del usuario'
                        : 'Registrar nuevo usuario'}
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
                            Nombre completo

                            <input
                                className="form-input"
                                name="nombreCompleto"
                                value={form.nombreCompleto}
                                onChange={cambiarCampo}
                                disabled={Boolean(editando)}
                                required
                            />
                        </label>

                        <label>
                            Correo electrónico

                            <input
                                className="form-input"
                                type="email"
                                name="email"
                                value={form.email}
                                onChange={cambiarCampo}
                                disabled={Boolean(editando)}
                                required
                            />
                        </label>

                        {!editando && (

                            <label>
                                Contraseña inicial

                                <input
                                    className="form-input"
                                    type="password"
                                    name="password"
                                    value={form.password}
                                    onChange={cambiarCampo}
                                    minLength={12}
                                    autoComplete="new-password"
                                    placeholder="Mínimo 12 caracteres"
                                    required
                                />
                            </label>

                        )}

                        <label>
                            Rol dentro de la organización

                            <select
                                className="form-input"
                                name="rol"
                                value={form.rol}
                                onChange={cambiarCampo}
                                required
                            >

                                {rolesPermitidos.map(rol => (
                                    <option key={rol} value={rol}>
                                        {roles[rol]}
                                    </option>
                                ))}

                            </select>
                        </label>

                        <div className="role-description">

                            <ShieldCheck size={20} />

                            <div>

                                <strong>{roles[form.rol]}</strong>

                                <p>
                                    {form.rol === 'admin'
                                        ? 'Administra el inventario, personal operativo y auditoría.'
                                        : form.rol === 'operador'
                                            ? 'Registra activos, préstamos, devoluciones y movimientos.'
                                            : 'Consulta información sin modificar los registros.'}
                                </p>

                            </div>

                        </div>

                        {editando && (

                            <div className="membership-control">

                                <div>
                                    <strong>Acceso a la organización</strong>

                                    <p>
                                        Desactivar el acceso conserva
                                        el historial del usuario.
                                    </p>
                                </div>

                                <input
                                    type="checkbox"
                                    name="activa"
                                    checked={form.activa}
                                    onChange={cambiarCampo}
                                    aria-label="Membresía activa"
                                />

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
                                type="submit"
                                className="primary-button"
                                disabled={guardando}
                            >
                                {guardando
                                    ? 'Guardando...'
                                    : editando
                                        ? 'Guardar cambios'
                                        : 'Registrar usuario'}
                            </button>

                        </div>

                    </form>

                </Modal>

            )}

        </div>
    );
}