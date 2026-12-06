import { useEffect, useState } from 'react';

const API_BASE = 'http://localhost:3000';

const ORGANIZACIONES = [
  {
    id: '11111111-1111-4111-8111-111111111111',
    nombre: 'Laboratorio Norte S.A.',
  },
  {
    id: '22222222-2222-4222-8222-222222222222',
    nombre: 'Taller Central Ltda.',
  },
];

export default function App() {
  const [orgId, setOrgId] = useState(ORGANIZACIONES[0].id);
  const [items, setItems] = useState([]);
  const [cargando, setCargando] = useState(false);
  const [mensaje, setMensaje] = useState('');

  const [codigoSku, setCodigoSku] = useState('');
  const [nombre, setNombre] = useState('');
  const [tipoItem, setTipoItem] = useState('activo');
  const [stockTotal, setStockTotal] = useState(1);
  const [stockDisponible, setStockDisponible] = useState(1);

  async function cargarItems(organizacionActual = orgId) {
    setCargando(true);
    setMensaje('');
    try {
      const res = await fetch(
        `${API_BASE}/api/items?organizacionId=${encodeURIComponent(organizacionActual)}` ); const data = await res.json(); 
        if (!res.ok \vert{}\vert{} !data.ok) { throw new Error(data.error \vert{}\vert{} 'No se pudieron cargar los ítems'); } setItems(data.items); setMensaje(`Mostrando ${data.items.length} ítem(s) de la organización seleccionada.`);
    } catch (err) {
      setItems([]);
      setMensaje(`Error: ${err.message}`);
    } finally {
      setCargando(false);
    }
  }

  useEffect(() => {
    cargarItems(orgId);
  }, [orgId]);

  async function manejarCrearItem(e) {
    e.preventDefault();
    setMensaje('');

    try {
      const res = await fetch(`${API_BASE}/api/items`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ organizacionId: orgId, codigoSku: codigoSku.trim(), nombre: nombre.trim(), tipoItem, stockTotal: Number(stockTotal), stockDisponible: Number(stockDisponible), }), }); const data = await res.json();  if (!res.ok \vert{}\vert{} !data.ok) { throw new Error(data.error \vert{}\vert{} 'No se pudo crear el ítem'); }  setCodigoSku(''); setNombre(''); setTipoItem('activo'); setStockTotal(1); setStockDisponible(1); await cargarItems(orgId); setMensaje(`Ítem "${data.item.nombre}" creado y auditado en PostgreSQL.`);
    } catch (err) {
      setMensaje(`Error al crear: ${err.message}`);
    }
  }

  return (
    <main style={{ maxWidth: 920, margin: '2rem auto', padding: '0 1rem', fontFamily: 'system-ui, sans-serif' }}>
      <h1>AssetControl</h1>
      <p>Inventario multi-tenant en React conectado a Express y PostgreSQL 18.</p>

      <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '1.25rem', flexWrap: 'wrap' }}>
        <select value={orgId} onChange={(e) => setOrgId(e.target.value)} style={{ padding: '0.55rem' }}>
          {ORGANIZACIONES.map((org) => (
            <option key={org.id} value={org.id}>
              {org.nombre}
            </option>
          ))}
        </select>
        <button type="button" onClick={() => cargarItems(orgId)} style={{ padding: '0.55rem 0.9rem' }}>
          Recargar
        </button>
      </div>

      <form
        onSubmit={manejarCrearItem}
        style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '0.6rem', marginBottom: '1.5rem' }}
      >
        <input
          type="text"
          placeholder="SKU (ej. SEN-01)"
          value={codigoSku}
          onChange={(e) => setCodigoSku(e.target.value)}
          required
          style={{ padding: '0.5rem' }}
        />
        <input
          type="text"
          placeholder="Nombre del ítem"
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
          required
          style={{ padding: '0.5rem' }}
        />
        <select value={tipoItem} onChange={(e) => setTipoItem(e.target.value)} style={{ padding: '0.5rem' }}>
          <option value="activo">activo</option>
          <option value="consumible">consumible</option>
        </select>
        <input
          type="number"
          min="1"
          placeholder="Stock total"
          value={stockTotal}
          onChange={(e) => setStockTotal(e.target.value)}
          required
          style={{ padding: '0.5rem' }}
        />
        <input
          type="number"
          min="0"
          placeholder="Disponible"
          value={stockDisponible}
          onChange={(e) => setStockDisponible(e.target.value)}
          required
          style={{ padding: '0.5rem' }}
        />
        <button type="submit" style={{ padding: '0.5rem 0.8rem', fontWeight: 600 }}>
          Crear ítem
        </button>
      </form>

      <table width="100%" cellPadding="10" style={{ borderCollapse: 'collapse' }}>
        <thead>
          <tr style={{ borderBottom: '2px solid #cbd5e1', textAlign: 'left' }}>
            <th>SKU</th>
            <th>Nombre</th>
            <th>Tipo</th>
            <th>Estado</th>
            <th>Disponible / Total</th>
          </tr>
        </thead>
        <tbody>
          {cargando ? (
            <tr><td colSpan="5">Cargando ítems...</td></tr>
          ) : items.length === 0 ? (
            <tr><td colSpan="5">No hay ítems para esta organización.</td></tr>
          ) : (
            items.map((item) => (
              <tr key={item.id} style={{ borderBottom: '1px solid #e2e8f0' }}>
                <td>{item.codigo_sku}</td>
                <td>{item.nombre}</td>
                <td>{item.tipo_item}</td>
                <td>{item.estado}</td>
                <td>{item.stock_disponible} / {item.stock_total}</td>
              </tr>
            ))
          )}
        </tbody>
      </table>

      {mensaje && <p style={{ marginTop: '1rem' }}>{mensaje}</p>}
    </main>
  );
}