import { MapPin } from 'lucide-react';
import Catalogo from '../components/Catalogo';

export default function Ubicaciones() {

    return (
        <Catalogo
            titulo="Ubicaciones"
            singular="ubicación"
            descripcion="Administra bodegas, almacenes y frentes de trabajo."
            endpoint="/ubicaciones"
            clave="ubicaciones"
            tieneCodigo={true}
            icono={MapPin}
        />
    );
}