import { createContext, useContext, useState } from 'react';
import { api } from '../api/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {

    const [usuario, setUsuario] = useState(null);
    const [token, setToken] = useState(null);
    const [organizaciones, setOrganizaciones] = useState([]);
    const [organizacionActiva, setOrganizacionActiva] = useState(null);

    // INICIAR SESIÓN
    async function login(email, password) {

        const datos = await api('/auth/login', {
            method: 'POST',
            body: { email, password }
        });

        const lista = datos.organizaciones.map(org => ({
            ...org,
            id: org.organizacion_id
        }));

        setUsuario(datos.usuario);
        setToken(datos.token);
        setOrganizaciones(lista);
        setOrganizacionActiva(null);

        return datos;
    }

    // REGISTRAR USUARIO
    async function register(nombreCompleto, email, password) {

        return await api('/auth/register', {
            method: 'POST',
            body: {
                nombreCompleto,
                email,
                password
            }
        });
    }

    // ACTUALIZAR ORGANIZACIONES
    async function cargarOrganizaciones() {

        const datos = await api('/organizaciones', {
            token
        });

        setOrganizaciones(datos.organizaciones);

        return datos.organizaciones;
    }

    // SELECCIONAR ORGANIZACIÓN
    function seleccionarOrganizacion(id) {

        const organizacion = organizaciones.find(
            org => org.id === id
        );

        setOrganizacionActiva(organizacion || null);
    }

    // CERRAR SESIÓN
    function logout() {

        setUsuario(null);
        setToken(null);
        setOrganizaciones([]);
        setOrganizacionActiva(null);
    }

    // SOLICITUDES AUTENTICADAS
    async function request(endpoint, options = {}) {

        try {
            return await api(endpoint, {
                ...options,
                token,
                organizacionId: organizacionActiva?.id
            });
        } catch (error) {

            if (error.status === 401) {
                logout();
            }

            throw error;
        }
    }

    return (
        <AuthContext.Provider value={{
            usuario,
            token,
            organizaciones,
            organizacionActiva,
            autenticado: Boolean(token),
            login,
            register,
            logout,
            cargarOrganizaciones,
            seleccionarOrganizacion,
            request
        }}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    return useContext(AuthContext);
}