import {
    Outlet,
    useLocation,
    useNavigate
} from 'react-router-dom';

import {
    Building2,
    ChevronRight
} from 'lucide-react';

import Sidebar from './Sidebar';
import { useAuth } from '../context/AuthContext';

const titulos = {
    '/dashboard': 'Panel de control',
    '/inventario': 'Inventario',
    '/categorias': 'Categorías',
    '/ubicaciones': 'Ubicaciones',
    '/prestamos': 'Préstamos',
    '/movimientos': 'Movimientos',
    '/auditoria': 'Auditoría',
    '/usuarios': 'Personal',
    '/configuracion': 'Configuración'
};

export default function Layout() {

    const { organizacionActiva } = useAuth();

    const location = useLocation();
    const navigate = useNavigate();

    return (
        <div className="app-layout">

            <Sidebar />

            <div className="app-main">

                <header className="app-header">

                    <div className="breadcrumb">

                        <span>AssetControl</span>

                        <ChevronRight size={15} />

                        <strong>
                            {titulos[location.pathname] || 'Operaciones'}
                        </strong>

                    </div>

                    <button
                        className="header-organization"
                        onClick={() => navigate('/organizaciones')}
                    >
                        <Building2 size={18} />

                        {organizacionActiva?.nombre}
                    </button>

                </header>

                <main
                    className="app-content"
                    key={organizacionActiva?.id}
                >
                    <Outlet />
                </main>

            </div>

        </div>
    );
}