import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
    Mail,
    LockKeyhole,
    Eye,
    EyeOff,
    ArrowRight,
    AlertCircle
} from 'lucide-react';

import { useAuth } from '../context/AuthContext';
import AuthLayout from '../components/AuthLayout';

export default function Login() {

    const { login } = useAuth();
    const navigate = useNavigate();

    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [mostrarPassword, setMostrarPassword] = useState(false);
    const [error, setError] = useState('');
    const [cargando, setCargando] = useState(false);

    async function handleSubmit(event) {

        event.preventDefault();

        setError('');
        setCargando(true);

        try {

            await login(email, password);

            navigate('/organizaciones');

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
                    PORTAL DE ACCESO
                </span>

                <h1>Bienvenido</h1>

                <p className="auth-description">
                    Ingresa a tu espacio de trabajo.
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
                        Correo electrónico

                        <div className="input-group">
                            <Mail size={18} />

                            <input
                                type="email"
                                placeholder="usuario@empresa.com"
                                value={email}
                                onChange={e => setEmail(e.target.value)}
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
                                type={mostrarPassword ? 'text' : 'password'}
                                placeholder="Tu contraseña"
                                value={password}
                                onChange={e => setPassword(e.target.value)}
                                autoComplete="current-password"
                                required
                            />

                            <button
                                type="button"
                                className="icon-button"
                                aria-label={mostrarPassword
                                    ? 'Ocultar contraseña'
                                    : 'Mostrar contraseña'}
                                onClick={() => setMostrarPassword(!mostrarPassword)}
                            >
                                {mostrarPassword
                                    ? <EyeOff size={18} />
                                    : <Eye size={18} />}
                            </button>

                        </div>
                    </label>

                    <button
                        className="primary-button"
                        disabled={cargando}
                        type="submit"
                    >
                        {cargando
                            ? 'Iniciando sesión...'
                            : 'Iniciar sesión'}

                        <ArrowRight size={18} />
                    </button>

                </form>

                <p className="auth-switch">
                    ¿No tienes una cuenta?
                    {' '}
                    <Link to="/register">
                        Regístrate
                    </Link>
                </p>

            </div>

        </AuthLayout>
    );
}