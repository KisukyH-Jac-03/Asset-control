const jwt = require('jsonwebtoken');

function autenticar(req, res, next) {

    const authorization = req.headers.authorization;

    // Verificar que exista un token
    if (!authorization || !authorization.startsWith('Bearer ')) {
        return res.status(401).json({
            ok: false,
            mensaje: 'Token de autenticación requerido'
        });
    }

    const token = authorization.split(' ')[1];

    try {

        // Verificar firma y vigencia del token
        const payload = jwt.verify(
            token,
            process.env.JWT_SECRET,
            {
                algorithms: ['HS256']
            }
        );

        // Validar la identidad incluida en el token
        if (typeof payload.sub !== 'string' || !payload.sub) {
            return res.status(401).json({
                ok: false,
                mensaje: 'Token inválido'
            });
        }

        // Incorporar la identidad a la solicitud
        req.usuario = {
            id: payload.sub
        };

        // Continuar hacia la siguiente función
        next();

    } catch (error) {

        return res.status(401).json({
            ok: false,
            mensaje: 'Token inválido o expirado'
        });

    }
}

module.exports = { autenticar };