import { useEffect, useState } from 'react';

import {
    Plus,
    Search,
    Pencil,
    Trash2,
    RefreshCw,
    AlertCircle,
    CheckCircle2
} from 'lucide-react';

import { useAuth } from '../context/AuthContext';
import Modal from './Modal';

export default function Catalogo({
    titulo,
    singular,
    descripcion,
    endpoint,
    clave,
    tieneCodigo = false,
    icono: Icono
}) {

    const { request, organizacionActiva } = useAuth();

    const puedeEditar = ['owner', 'admin'].includes(
        organizacionActiva?.rol
    );

    const [registros, setRegistros] = useState([]);
    const [busqueda, setBusqueda] = useState('');
    const [cargando, setCargando] = useState(true);
    const [guardando, setGuardando] = useState(false);

    const [error, setError] = useState('');
    const [errorModal, setErrorModal] = useState('');
    const [mensaje, setMensaje] = useState('');

    const [modal, setModal] = useState(false);
    const [editando, setEditando] = useState(null);

    const [form, setForm] = useState({
        nombre: '',
        codigo: '',
        descripcion: ''
    });

    // CONSULTAR REGISTROS

    async function cargar() {

        setCargando(true);
        setError('');

        try {

            const datos = await request(endpoint);

            setRegistros(datos[clave]);

        } catch (error) {

            setError(error.message);

        } finally {

            setCargando(false);
        }
    }

    useEffect(() => {
        cargar();
    }, [endpoint, organizacionActiva?.id]);

    // ABRIR FORMULARIO

    function abrirFormulario(registro = null) {

        setEditando(registro);
        setErrorModal('');
        setMensaje('');

        setForm({
            nombre: registro?.nombre || '',
            codigo: registro?.codigo || '',
            descripcion: registro?.descripcion || ''
        });

        setModal(true);
    }

    function cambiarCampo(event) {

        setForm(anterior => ({
            ...anterior,
            [event.target.name]: event.target.value
        }));
    }

    // CREAR O ACTUALIZAR

    async function guardar(event) {

        event.preventDefault();

        setGuardando(true);
        setErrorModal('');

        const body = {
            nombre: form.nombre.trim(),
            descripcion: form.descripcion.trim()
        };

        if (tieneCodigo) {
            body.codigo = form.codigo.trim();
        }

        try {

            const datos = await request(
                editando
                    ? `${endpoint}/${editando.id}`
                    : endpoint,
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

    // ELIMINAR REGISTRO

    async function eliminar(registro) {

        const confirmar = window.confirm(
            `¿Deseas eliminar "${registro.nombre}"?`
        );

        if (!confirmar) return;

        setGuardando(true);
        setError('');
        setMensaje('');

        try {

            const datos = await request(
                `${endpoint}/${registro.id}`,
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

    // FILTRAR RESULTADOS

    const filtrados = registros.filter(registro => {

        const texto = `
            ${registro.nombre}
            ${registro.codigo || ''}
            ${registro.descripcion || ''}
        `.toLowerCase();

        return texto.includes(busqueda.toLowerCase());
    });

    const columnas = 3
        + (tieneCodigo ? 1 : 0)
        + (puedeEditar ? 1 : 0);

    return (
        <div>

            <div className="page-heading">

                <div>
                    <h1>{titulo}</h1>
                    <p>{descripcion}</p>
                </div>

                {puedeEditar && (

                    <button
                        className="primary-button"
                        onClick={() => abrirFormulario()}
                        disabled={guardando}
                    >
                        <Plus size={18} />
                        Crear {singular}
                    </button>

                )}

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
                            placeholder={`Buscar ${titulo.toLowerCase()}...`}
                            value={busqueda}
                            onChange={e => setBusqueda(e.target.value)}
                        />

                    </div>

                    <div className="toolbar-actions">

                        <span className="record-count">
                            {filtrados.length} registros
                        </span>

                        <button
                            className="secondary-button"
                            onClick={cargar}
                            disabled={cargando || guardando}
                        >
                            <RefreshCw size={16} />
                            Actualizar
                        </button>

                    </div>

                </div>

                <div className="table-wrapper">

                    <table className="data-table">

                        <thead>
                            <tr>
                                {tieneCodigo && <th>Código</th>}
                                <th>Nombre</th>
                                <th>Descripción</th>
                                <th>Fecha de creación</th>
                                {puedeEditar && <th>Acciones</th>}
                            </tr>
                        </thead>

                        <tbody>

                            {cargando ? (

                                <tr>
                                    <td
                                        colSpan={columnas}
                                        className="empty-state"
                                    >
                                        Cargando registros...
                                    </td>
                                </tr>

                            ) : filtrados.length === 0 ? (

                                <tr>
                                    <td
                                        colSpan={columnas}
                                        className="empty-state"
                                    >
                                        {error
                                            ? 'No se pudieron cargar los registros.'
                                            : 'No se encontraron registros.'}
                                    </td>
                                </tr>

                            ) : filtrados.map(registro => (

                                <tr key={registro.id}>

                                    {tieneCodigo && (
                                        <td className="sku">
                                            {registro.codigo}
                                        </td>
                                    )}

                                    <td>
                                        <div className="table-name">
                                            <Icono size={18} />
                                            <strong>{registro.nombre}</strong>
                                        </div>
                                    </td>

                                    <td>
                                        {registro.descripcion || '—'}
                                    </td>

                                    <td>
                                        {new Date(
                                            registro.creado_en
                                        ).toLocaleDateString('es-CO')}
                                    </td>

                                    {puedeEditar && (

                                        <td>
                                            <div className="table-actions">

                                                <button
                                                    className="action-button"
                                                    title="Editar"
                                                    aria-label="Editar"
                                                    disabled={guardando}
                                                    onClick={() =>
                                                        abrirFormulario(registro)
                                                    }
                                                >
                                                    <Pencil size={16} />
                                                </button>

                                                <button
                                                    className="action-button danger"
                                                    title="Eliminar"
                                                    aria-label="Eliminar"
                                                    disabled={guardando}
                                                    onClick={() =>
                                                        eliminar(registro)
                                                    }
                                                >
                                                    <Trash2 size={16} />
                                                </button>

                                            </div>
                                        </td>

                                    )}

                                </tr>

                            ))}

                        </tbody>

                    </table>

                </div>

            </section>

            {modal && (

                <Modal
                    titulo={`${editando ? 'Editar' : 'Crear'} ${singular}`}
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
                            Nombre

                            <input
                                className="form-input"
                                name="nombre"
                                value={form.nombre}
                                onChange={cambiarCampo}
                                required
                            />
                        </label>

                        {tieneCodigo && (

                            <label>
                                Código

                                <input
                                    className="form-input"
                                    name="codigo"
                                    value={form.codigo}
                                    onChange={cambiarCampo}
                                    required
                                />
                            </label>

                        )}

                        <label>
                            Descripción

                            <textarea
                                className="form-input"
                                name="descripcion"
                                value={form.descripcion}
                                onChange={cambiarCampo}
                                rows={4}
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
                                disabled={guardando}
                            >
                                {guardando
                                    ? 'Guardando...'
                                    : 'Guardar cambios'}
                            </button>

                        </div>

                    </form>

                </Modal>

            )}

        </div>
    );
}