// src/components/HistorialGarantias.tsx
import { useEffect, useState } from 'react';
import { collection, query, orderBy, limit, getDocs, doc, deleteDoc } from 'firebase/firestore';
import { db } from '../firebase';
import type { PartItem } from '../types';

interface TicketHistorial {
  id: string;
  serviceName: string;
  dateString: string;
  createdAt: any;
  hoursApplied: { owner: number, assistant: number };
  partsUsed: PartItem[];
  totals: { 
    grandTotal: number;
    labor: number;       // <-- Le decimos a TypeScript que esto existe
    partsBilled: number; // <-- Le decimos a TypeScript que esto también existe
  };
}

export default function HistorialGarantias() {
  const [tickets, setTickets] = useState<TicketHistorial[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // Fecha de hoy para la regla de negocio (Solo se anulan tickets de hoy)
  const hoyDate = new Date();
  const todayStr = `${hoyDate.getFullYear()}-${String(hoyDate.getMonth() + 1).padStart(2, '0')}-${String(hoyDate.getDate()).padStart(2, '0')}`;

  const cargarHistorial = async () => {
    setIsLoading(true);
    try {
      const q = query(collection(db, 'work_orders'), orderBy('createdAt', 'desc'), limit(50));
      const querySnapshot = await getDocs(q);
      
      const lista: TicketHistorial[] = [];
      querySnapshot.forEach((doc) => {
        lista.push({ id: doc.id, ...doc.data() } as TicketHistorial);
      });
      setTickets(lista);
    } catch (error) {
      console.error("Error al cargar historial:", error);
    }
    setIsLoading(false);
  };

  useEffect(() => {
    cargarHistorial();
  }, []);

  // Función para anular un ticket por error de dedo
  const anularTicket = async (id: string, nombreServicio: string) => {
    const confirmar = window.confirm(`⚠️ ¡ALERTA!\n\n¿Estás seguro de anular el trabajo de "${nombreServicio}"?\n\nEsta acción borrará el registro de la base de datos y el dinero se descontará del Corte de Hoy. No se puede deshacer.`);
    
    if (!confirmar) return;

    try {
      await deleteDoc(doc(db, 'work_orders', id));
      // Lo quitamos de la pantalla instantáneamente
      setTickets(tickets.filter(t => t.id !== id));
      alert("✅ El ticket ha sido anulado y borrado del corte del día.");
    } catch (error) {
      console.error("Error al borrar:", error);
      alert("Hubo un error al intentar anular el ticket.");
    }
  };

  const ticketsFiltrados = tickets.filter(t => 
    t.serviceName.toLowerCase().includes(searchTerm.toLowerCase()) || 
    t.dateString.includes(searchTerm)
  );

  const formatFecha = (firebaseTimestamp: any) => {
    if (!firebaseTimestamp) return 'Fecha desconocida';
    const date = firebaseTimestamp.toDate ? firebaseTimestamp.toDate() : new Date();
    return date.toLocaleString('es-MX', { dateStyle: 'medium', timeStyle: 'short', hour12: true });
  };

  return (
    <div className="bg-white dark:bg-slate-800 rounded-b-xl rounded-tr-xl shadow-lg p-6 border border-slate-200 dark:border-slate-700 transition-colors">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-xl font-bold text-slate-800 dark:text-white">Garantías y Búsqueda</h2>
        <button onClick={cargarHistorial} className="text-sm bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 py-1 px-3 rounded shadow-sm">
          ↻ Refrescar
        </button>
      </div>

      <p className="text-xs text-slate-500 dark:text-slate-400 mb-4 font-medium">
        Mostrando los últimos 50 trabajos realizados para revisión de garantías.
      </p>

      <input 
        type="text" 
        placeholder="🔍 Buscar trabajo (Ej. balatas, afinación...)" 
        className="w-full p-3 mb-6 border border-slate-300 dark:border-slate-600 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500 bg-slate-50 dark:bg-slate-900 dark:text-white transition-colors"
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
      />

      {isLoading ? (
        <div className="text-center py-10 text-slate-500 animate-pulse">Buscando en los archivos...</div>
      ) : ticketsFiltrados.length === 0 ? (
        <div className="text-center py-10 text-slate-500 bg-slate-50 dark:bg-slate-900/50 rounded-lg">No se encontraron trabajos con ese nombre.</div>
      ) : (
        <div className="space-y-3 max-h-96 overflow-y-auto pr-2 scrollbar-thin">
          {ticketsFiltrados.map((ticket) => (
            <div key={ticket.id} className="border border-slate-200 dark:border-slate-700 rounded-lg overflow-hidden bg-slate-50 dark:bg-slate-900 transition-colors">
              
              <div 
                className="p-4 flex justify-between items-center cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                onClick={() => setExpandedId(expandedId === ticket.id ? null : ticket.id)}
              >
                <div>
                  <h4 className="font-bold text-slate-800 dark:text-white">{ticket.serviceName}</h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{formatFecha(ticket.createdAt)}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-black text-blue-600 dark:text-blue-400">${ticket.totals?.grandTotal?.toFixed(2)}</span>
                  <span className="text-slate-400">{expandedId === ticket.id ? '▲' : '▼'}</span>
                </div>
              </div>

              {expandedId === ticket.id && (
                <div className="p-4 border-t border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/50 text-sm">
                  
                  <div className="grid grid-cols-2 gap-4 mb-4">
                    <div className="bg-emerald-50 dark:bg-emerald-900/20 p-2 rounded border border-emerald-100 dark:border-emerald-800/50">
                      <p className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold uppercase">Horas Maestro</p>
                      <p className="font-black text-slate-800 dark:text-slate-200">{ticket.hoursApplied?.owner || 0} hrs</p>
                    </div>
                    <div className="bg-orange-50 dark:bg-orange-900/20 p-2 rounded border border-orange-100 dark:border-orange-800/50">
                      <p className="text-[10px] text-orange-600 dark:text-orange-400 font-bold uppercase">Horas Chalán</p>
                      <p className="font-black text-slate-800 dark:text-slate-200">{ticket.hoursApplied?.assistant || 0} hrs</p>
                    </div>
                  </div>

                  {/* NUEVO: DESGLOSE DE MANO DE OBRA EN DINERO */}
                  <div className="mt-2 mb-4 p-2 bg-slate-100 dark:bg-slate-700/50 rounded flex justify-between items-center border border-slate-200 dark:border-slate-600">
                    <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide">Total cobrado por Mano de Obra:</span>
                    <span className="text-sm font-black text-slate-800 dark:text-white">${ticket.totals?.labor?.toFixed(2) || "0.00"}</span>
                  </div>

                  <h5 className="font-bold text-slate-700 dark:text-slate-300 text-xs uppercase mb-2">Piezas Instaladas:</h5>
                  {ticket.partsUsed && ticket.partsUsed.length > 0 ? (
                    <ul className="space-y-1">
                      {ticket.partsUsed.map((part, i) => (
                        <li key={i} className="flex justify-between text-slate-600 dark:text-slate-400 text-xs border-b border-slate-100 dark:border-slate-700/50 pb-1 last:border-0">
                          <span>{part.isFromStore ? '📦 ' : '🛒 '} {part.name}</span>
                          <span className="font-mono">${part.price?.toFixed(2)}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-xs text-slate-400 italic mb-4">No se usaron refacciones, pura mano de obra.</p>
                  )}

                  {/* NUEVO: DESGLOSE DE REFACCIONES EN DINERO */}
                  <div className="mt-2 mb-4 p-2 bg-slate-100 dark:bg-slate-700/50 rounded flex justify-between items-center border border-slate-200 dark:border-slate-600">
                    <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide">Subtotal Refacciones (+ margen):</span>
                    <span className="text-sm font-black text-slate-800 dark:text-white">${ticket.totals?.partsBilled?.toFixed(2) || "0.00"}</span>
                  </div>

                  {/* EL BOTÓN DE PÁNICO (Solo visible si el ticket es de hoy) */}
                  {ticket.dateString === todayStr && (
                    <div className="mt-4 pt-4 border-t border-red-200 dark:border-red-900/30">
                      <button 
                        onClick={() => anularTicket(ticket.id, ticket.serviceName)} 
                        className="w-full flex justify-center items-center gap-2 bg-red-100 hover:bg-red-200 text-red-700 dark:bg-red-900/30 dark:hover:bg-red-900/60 dark:text-red-400 font-bold py-3 rounded-lg text-xs transition-colors"
                      >
                        <span>🗑️</span> Anular este trabajo (Borrar de hoy)
                      </button>
                    </div>
                  )}

                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}