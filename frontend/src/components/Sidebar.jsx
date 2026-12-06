import { NavLink, useNavigate } from 'react-router-dom';

import {
    HardHat,
    LayoutDashboard,
    Package,
    Layers,
    MapPin,
    ClipboardList,
    ArrowLeftRight,
    ShieldCheck,
    Users,
    Settings,
    Building2,
    LogOut,
    ChevronsUpDown
} from 'lucide-react';

import { useAuth } from '../context/AuthContext';

const roles = {
    owner: 'Propietario',
    admin: 'Administrador',
    operador: 'Operador',
    lector: 'Lector'
};

const menu = [
    {
        nombre: 'Panel de control',
        ruta: '/dashboard',
        icono: LayoutDashboard
    },
    {
        nombre: 'Inventario',
        ruta: '/inventario',
        icono: Package
    },
    {
        nombre: 'Categorías',
        ruta: '/categorias',
        icono: Layers
    },
    {
        nombre: 'Ubicaciones',
        ruta: '/ubicaciones',
        icono: MapPin
    },
    {
        nombre: 'Préstamos',
        ruta: '/prestamos',
        icono: ClipboardList
    },
    {
        nombre: 'Movimientos',
        ruta: '/movimientos',
        icono: ArrowLeftRight
    },
    {
        nombre: 'Auditoría',
        ruta: '/auditoria',
        icono: ShieldCheck,
        roles: ['owner', 'admin']
    },
    {
        nombre: 'Personal',
        ruta: '/usuarios',
        icono: Users,
        roles: ['owner', 'admin']
    },
    {
        nombre: 'Configuración',
        ruta: '/configuracion',
        icono: Settings,
        roles: ['owner']
    }
];

export default function Sidebar() {

    const {
        usuario,
        organizacionActiva,
        logout
    } = useAuth();

    const navigate = useNavigate();

    const iniciales = usuario?.nombre_completo
        ?.split(' ')
        .slice(0, 2)
        .map(p => p[0])
        .join('')
        .toUpperCase();

    const opciones = menu.filter(item =>
        !item.roles ||
        item.roles.includes(organizacionActiva?.rol)
    );

    return (
        <aside className="sidebar">

            <div className="sidebar-brand brand-logo">

                <HardHat size={32} />

                <div>
                    <h2>ASSET<span>CONTROL</span></h2>
                    <small>INDUSTRIAL MANAGEMENT</small>
                </div>

            </div>

            <button
                className="sidebar-organization"
                onClick={() => navigate('/organizaciones')}
            >

                <Building2 size={20} />

                <div>
                    <small>ORGANIZACIÓN ACTIVA</small>
                    <strong>{organizacionActiva?.nombre}</strong>
                </div>

                <ChevronsUpDown size={16} />

            </button>

            <div className="sidebar-label">
                OPERACIONES
            </div>

            <nav className="sidebar-nav">

                {opciones.map(item => {

                    const Icono = item.icono;

                    return (
                        <NavLink
                            key={item.ruta}
                            to={item.ruta}
                            className={({ isActive }) =>
                                `sidebar-link ${isActive ? 'active' : ''}`
                            }
                        >
                            <Icono size={19} />
                            <span>{item.nombre}</span>
                        </NavLink>
                    );
                })}

            </nav>

            <div className="sidebar-footer">

                <div className="avatar">
                    {iniciales}
                </div>

                <div className="sidebar-user">
                    <strong>{usuario?.nombre_completo}</strong>
                    <small>
                        {roles[organizacionActiva?.rol]}
                    </small>
                </div>

                <button
                    className="sidebar-logout"
                    title="Cerrar sesión"
                    aria-label="Cerrar sesión"
                    onClick={() => {
                        logout();
                        navigate('/login');
                    }}
                >
                    <LogOut size={19} />
                </button>

            </div>

        </aside>
    );
}