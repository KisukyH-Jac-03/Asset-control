import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
    UserRound,
    Mail,
    LockKeyhole,
    ArrowRight,
    AlertCircle
} from 'lucide-react';

import { useAuth } from '../context/AuthContext';
import AuthLayout from '../components/AuthLayout';

export default function Register() {

    const { register } = useAuth();
    const navigate = useNavigate();

    const [form, setForm] = useState({
        nombreCompleto: '',
        email: '',
        password: '',
        confirmarPassword: ''
    });

    const [error, setError] = useState('');
    const [cargando, setCargando] = useState(false);

    function handleChange(event) {

        setForm({
            ...form,
            [event.target.name]: event.target.value
        });
    }

    async function handleSubmit(event) {

        event.preventDefault();
        setError('');

        if (form.password !== form.confirmarPassword) {
            setError('Las contraseñas no coinciden');
            return;
        }

        setCargando(true);

        try {

            await register(
                form.nombreCompleto,
                form.email,
                form.password
            );

            navigate('/login');

        } catch (error) {

            setError(error.message);

        } finally {

            setCargando(false);
        }
    }

    return (
        <AuthLayout>

            <div className="auth-form-container">

                <span className="eyebrow">
                    COMIENZA A CONSTRUIR
                </span>

                <h1>Crea tu cuenta</h1>

                <p className="auth-description">
                    Tu próximo proyecto comienza aquí.
                </p>

                {error && (
                    <div className="error-message" role="alert">
                        <AlertCircle size={18} />
                        {error}
                    </div>
                )}

                <form
                    className="auth-form"
                    onSubmit={handleSubmit}
                >

                    <label>
                        Nombre completo

                        <div className="input-group">
                            <UserRound size={18} />

                            <input
                                name="nombreCompleto"
                                placeholder="Tu nombre"
                                value={form.nombreCompleto}
                                onChange={handleChange}
                                minLength={3}
                                autoComplete="name"
                                required
                            />
                        </div>
                    </label>

                    <label>
                        Correo electrónico

                        <div className="input-group">
                            <Mail size={18} />

                            <input
                                type="email"
                                name="email"
                                placeholder="usuario@empresa.com"
                                value={form.email}
                                onChange={handleChange}
                                autoComplete="email"
                                required
                            />
                        </div>
                    </label>

                    <label>
                        Contraseña

                        <div className="input-group">
                            <LockKeyhole size={18} />

                            <input
                                type="password"
                                name="password"
                                placeholder="Mínimo 12 caracteres"
                                value={form.password}
                                onChange={handleChange}
                                minLength={12}
                                autoComplete="new-password"
                                required
                            />
                        </div>
                    </label>

                    <label>
                        Confirmar contraseña

                        <div className="input-group">
                            <LockKeyhole size={18} />

                            <input
                                type="password"
                                name="confirmarPassword"
                                placeholder="Repite tu contraseña"
                                value={form.confirmarPassword}
                                onChange={handleChange}
                                autoComplete="new-password"
                                required
                            />
                        </div>
                    </label>

                    <button
                        className="primary-button"
                        disabled={cargando}
                        type="submit"
                    >
                        {cargando
                            ? 'Creando cuenta...'
                            : 'Crear cuenta'}

                        <ArrowRight size={18} />
                    </button>

                </form>

                <p className="auth-switch">
                    ¿Ya tienes una cuenta?
                    {' '}
                    <Link to="/login">
                        Inicia sesión
                    </Link>
                </p>

            </div>

        </AuthLayout>
    );
}