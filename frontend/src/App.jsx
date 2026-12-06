import {
    BrowserRouter,
    Routes,
    Route,
    Navigate
} from 'react-router-dom';

import {
    AuthProvider,
    useAuth
} from './context/AuthContext';

import Login from './pages/Login';
import Register from './pages/Register';
import Organizaciones from './pages/Organizaciones';
import Dashboard from './pages/Dashboard';
import Layout from './components/Layout';
import Categorias from './pages/Categorias';
import Ubicaciones from './pages/Ubicaciones';
import Inventario from './pages/Inventario';
import Prestamos from './pages/Prestamos';
import Movimientos from './pages/Movimientos';
import Auditoria from './pages/Auditoria';
import Usuarios from './pages/Usuarios';
import Configuracion from './pages/Configuracion';

import './App.css';

// PROTEGER EL ESPACIO DE TRABAJO

function RutaProtegida() {

    const {
        autenticado,
        organizacionActiva
    } = useAuth();

    if (!autenticado) {
        return <Navigate to="/login" replace />;
    }

    if (!organizacionActiva) {
        return <Navigate to="/organizaciones" replace />;
    }

    return <Layout />;
}

// PROTEGER RUTAS SEGÚN EL ROL

function RutaRol({ roles, children }) {

    const { organizacionActiva } = useAuth();

    if (!roles.includes(organizacionActiva?.rol)) {
        return <Navigate to="/dashboard" replace />;
    }

    return children;
}

// PÁGINA PROVISIONAL

function ModuloTemporal({ titulo }) {

    return (
        <div>

            <div className="page-heading">
                <div>
                    <h1>{titulo}</h1>
                    <p>Gestión operativa de AssetControl.</p>
                </div>
            </div>

            <section className="content-card">
                <div className="empty-state">
                    Módulo en desarrollo.
                </div>
            </section>

        </div>
    );
}

function AppRoutes() {

    const { autenticado } = useAuth();

    return (
        <Routes>

            <Route
                path="/"
                element={<Navigate to="/login" replace />}
            />

            <Route
                path="/login"
                element={autenticado
                    ? <Navigate to="/organizaciones" replace />
                    : <Login />}
            />

            <Route
                path="/register"
                element={autenticado
                    ? <Navigate to="/organizaciones" replace />
                    : <Register />}
            />

            <Route
                path="/organizaciones"
                element={autenticado
                    ? <Organizaciones />
                    : <Navigate to="/login" replace />}
            />

            <Route element={<RutaProtegida />}>

                <Route
                    path="/dashboard"
                    element={<Dashboard />}
                />

                <Route
                    path="/inventario"
                    element={<Inventario />}
                />

                <Route
                    path="/categorias"
                    element={<Categorias />}
                />

                <Route
                    path="/ubicaciones"
                    element={<Ubicaciones />}
                />

                <Route
                    path="/prestamos"
                    element={<Prestamos />}
                />

                <Route
                    path="/movimientos"
                    element={<Movimientos />}
                />

                <Route
                    path="/auditoria"
                    element={<Auditoria />}
                />

                <Route
                    path="/usuarios"
                    element={<Usuarios />}
                />

                <Route
                    path="/configuracion"
                    element={<Configuracion />}
                />

            </Route>

            <Route
                path="*"
                element={<Navigate to="/login" replace />}
            />

        </Routes>
    );
}

export default function App() {

    return (
        <BrowserRouter>
            <AuthProvider>
                <AppRoutes />
            </AuthProvider>
        </BrowserRouter>
    );
}