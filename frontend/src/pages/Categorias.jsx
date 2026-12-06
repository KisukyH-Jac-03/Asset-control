import { Layers } from 'lucide-react';
import Catalogo from '../components/Catalogo';

export default function Categorias() {

    return (
        <Catalogo
            titulo="Categorías"
            singular="categoría"
            descripcion="Clasifica los equipos, herramientas y materiales de tu organización."
            endpoint="/categorias"
            clave="categorias"
            icono={Layers}
        />
    );
}