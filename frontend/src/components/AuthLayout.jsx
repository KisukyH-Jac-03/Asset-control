import {
    HardHat,
    ShieldCheck,
    PackageCheck,
    Building2
} from 'lucide-react';

export default function AuthLayout({ children }) {

    return (
        <div className="auth-layout">

            <section className="auth-brand">

                <div className="brand-logo">
                    <HardHat size={38} />

                    <div>
                        <h2>
                            ASSET<span>CONTROL</span>
                        </h2>

                        <small>INDUSTRIAL MANAGEMENT</small>
                    </div>
                </div>

                <div className="brand-content">

                    <span className="brand-tag">
                        TECNOLOGÍA PARA LA CONSTRUCCIÓN
                    </span>

                    <h1>
                        El control comienza
                        <span> en la obra.</span>
                    </h1>

                    <p>
                        Gestiona tus equipos, herramientas
                        y materiales desde una sola plataforma.
                    </p>

                    <div className="brand-features">

                        <div>
                            <PackageCheck />
                            Control de inventario
                        </div>

                        <div>
                            <Building2 />
                            Gestión multiorganización
                        </div>

                        <div>
                            <ShieldCheck />
                            Seguridad y trazabilidad
                        </div>

                    </div>

                </div>

                <footer className="brand-footer">
                    ASSETCONTROL © 2026
                </footer>

            </section>

            <section className="auth-panel">
                {children}
            </section>

        </div>
    );
}