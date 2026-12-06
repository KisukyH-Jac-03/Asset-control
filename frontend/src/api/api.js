const API_URL = import.meta.env.VITE_API_URL
    || 'http://localhost:3000/api';

export async function api(
    endpoint,
    {
        method = 'GET',
        body,
        token,
        organizacionId
    } = {}
) {
    const headers = {
        'Content-Type': 'application/json'
    };

    if (token) {
        headers.Authorization = `Bearer ${token}`;
    }

    if (organizacionId) {
        headers['x-organizacion-id'] = organizacionId;
    }

    const respuesta = await fetch(`${API_URL}${endpoint}`, {
        method,
        headers,
        body: body !== undefined
            ? JSON.stringify(body)
            : undefined
    });

    const datos = await respuesta.json();

    if (!respuesta.ok) {
        const error = new Error(
            datos.mensaje || 'Error de comunicación con el servidor'
        );

        error.status = respuesta.status;
        throw error;
    }

    return datos;
}