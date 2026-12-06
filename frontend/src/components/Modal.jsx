import { useEffect } from 'react';
import { X } from 'lucide-react';

export default function Modal({
    titulo,
    children,
    onClose,
    ocupado = false
}) {

    useEffect(() => {

        function cerrarConEscape(event) {
            if (event.key === 'Escape' && !ocupado) {
                onClose();
            }
        }

        document.addEventListener('keydown', cerrarConEscape);

        return () => {
            document.removeEventListener(
                'keydown',
                cerrarConEscape
            );
        };

    }, [onClose, ocupado]);

    return (
        <div className="modal-overlay">

            <section
                className="modal"
                role="dialog"
                aria-modal="true"
                aria-label={titulo}
            >

                <div className="modal-header">

                    <h2>{titulo}</h2>

                    <button
                        className="icon-button"
                        onClick={onClose}
                        disabled={ocupado}
                        aria-label="Cerrar"
                    >
                        <X size={22} />
                    </button>

                </div>

                {children}

            </section>

        </div>
    );
}