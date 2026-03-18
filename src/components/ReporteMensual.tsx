// src/components/ReporteMensual.tsx
import { useEffect, useState } from 'react';
import { collection, getDocs, query, where, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase';
import type { PartItem } from '../types';

export default function ReporteMensual() {
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  
  // NUEVO: Estado para el cuadro de confirmación
  const [showConfirmModal, setShowConfirmModal] = useState(false);

  // Agregamos 'descuentos' al estado inicial
  const [metricas, setMetricas] = useState({ totalTickets: 0, ingresoBruto: 0, manoObra: 0, ventasTiendita: 0, inversionExterna: 0, gananciaLogistica: 0, descuentos: 0 });

  const loadMesActual = async () => {
    setIsLoading(true);
    setSuccessMsg(null);
    try {
      const hoy = new Date();
      const mesString = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}`; 
      const q = query(collection(db, 'work_orders'), where('dateString', '>=', `${mesString}-01`), where('dateString', '<=', `${mesString}-31`));
      const querySnapshot = await getDocs(q);

      // Agregamos nuestra variable para acumular los descuentos del mes
      let tTickets = 0, tBruto = 0, tManoObra = 0, tTiendita = 0, tInversionExterna = 0, tDescuentosMes = 0;
      
      querySnapshot.forEach((doc) => {
        tTickets++;
        const data = doc.data();
        tBruto += data.totals.grandTotal || 0;
        tManoObra += data.totals.labor || 0;
        tDescuentosMes += data.totals.discount || 0; // Acumulamos el descuento

        if (data.partsUsed) {
          data.partsUsed.forEach((p: PartItem) => {
            if (p.isFromStore) { tTiendita += p.price; } else { tInversionExterna += p.price; }
          });
        }
      });
      
      // Aplicamos el mismo parche que en el corte diario: sumar descuentos al bruto temporalmente
      const tGananciaLogistica = (tBruto + tDescuentosMes) - tManoObra - tTiendita - tInversionExterna;
      
      setMetricas({
        totalTickets: tTickets, ingresoBruto: tBruto, manoObra: tManoObra, ventasTiendita: tTiendita,
        inversionExterna: tInversionExterna, gananciaLogistica: tGananciaLogistica > 0 ? tGananciaLogistica : 0,
        descuentos: tDescuentosMes // Lo guardamos en el estado
      });
    } catch (error) { console.error("Error al consolidar el mes:", error); }
    setIsLoading(false);
  };

  useEffect(() => { loadMesActual(); }, []);

  // Función que se ejecuta SOLO si confirma el modal
  const executeCierreMes = async () => {
    setShowConfirmModal(false);
    setIsSaving(true);
    try {
      const hoy = new Date();
      const reporteMes = {
        mes: `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}`,
        fechaCierre: serverTimestamp(),
        ...metricas
      };
      await addDoc(collection(db, 'monthly_reports'), reporteMes);
      setSuccessMsg("¡Listo! Los números de este mes ya quedaron guardados de forma permanente.");
    } catch (error) {
      console.error("Error al guardar el reporte:", error);
      alert("Hubo un error al guardar los números.");
    }
    setIsSaving(false);
  };

  // NUEVA LÓGICA DE TIEMPO
  const hoy = new Date();
  const diaMes = hoy.getDate();
  const esCierrePrematuro = diaMes < 25; // Si es antes del día 25, es sospechoso

  return (
    <div className="bg-white dark:bg-slate-800 rounded-b-xl rounded-tr-xl shadow-lg p-6 border border-slate-200 dark:border-slate-700 transition-colors relative">
      
      {/* MODAL INTELIGENTE DE CIERRE DE MES */}
      {showConfirmModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-sm animate-fade-in">
          <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl max-w-sm w-full p-6 border border-slate-200 dark:border-slate-700">
            <div className="flex items-center gap-3 mb-4">
              <span className="text-3xl">⚠️</span>
              <h3 className="text-xl font-black text-slate-800 dark:text-white">Confirmar Cierre</h3>
            </div>
            
            {esCierrePrematuro ? (
              <div className="bg-red-50 dark:bg-red-900/20 p-4 rounded-lg border border-red-200 dark:border-red-800/50 mb-6">
                <p className="text-red-700 dark:text-red-400 font-bold text-sm">¡Alto ahí patrón!</p>
                <p className="text-red-600 dark:text-red-300 text-sm mt-1">Apenas es día <strong>{diaMes}</strong> del mes. Los reportes mensuales normalmente se guardan el día 30 o 31. ¿Tal vez te equivocaste de fecha?</p>
              </div>
            ) : (
              <p className="text-slate-600 dark:text-slate-300 text-sm mb-6 font-medium">
                Estás a punto de sellar los números de este mes. Esta acción se hace para guardar el historial. ¿Confirmas el guardado?
              </p>
            )}

            <div className="flex gap-3">
              <button onClick={() => setShowConfirmModal(false)} className="flex-1 py-3 bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 text-slate-800 dark:text-white rounded-xl font-bold transition-colors">
                {esCierrePrematuro ? 'Entendido' : 'Mejor me espero'}
              </button>
              
              {/* MAGIA AQUÍ: El botón de guardar SOLO existe si NO es un cierre prematuro */}
              {!esCierrePrematuro && (
                <button onClick={executeCierreMes} className="flex-1 py-3 bg-slate-800 hover:bg-slate-900 dark:bg-blue-600 dark:hover:bg-blue-700 text-white rounded-xl font-bold transition-colors shadow-md">
                  Sí, guardar
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* RESTO DE LA INTERFAZ ORIGINAL... */}
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-bold text-slate-800 dark:text-white">Cuentas Claras del Mes</h2>
        <button onClick={loadMesActual} className="text-sm bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-300 py-1 px-3 rounded transition-colors shadow-sm">↻ Actualizar</button>
      </div>

      {isLoading ? ( <div className="text-center py-10 text-slate-500 dark:text-slate-400 animate-pulse font-medium">Haciendo cuentas...</div>
      ) : metricas.totalTickets === 0 ? ( <div className="text-center py-10 text-slate-500 dark:text-slate-400 font-medium bg-slate-50 dark:bg-slate-900/50 rounded-lg">Todavía no hay trabajos registrados en este mes.</div>
      ) : (
        <div className="space-y-6">
          {successMsg && ( <div className="bg-emerald-50 dark:bg-emerald-900/30 border-l-4 border-emerald-500 p-4 rounded shadow-sm text-emerald-700 dark:text-emerald-400 font-bold text-sm">{successMsg}</div> )}
          
          <div className="bg-slate-800 dark:bg-slate-900 p-5 rounded-lg border border-slate-700 shadow-md">
            <p className="text-sm font-bold text-slate-300 uppercase tracking-wide">Todo el dinero que entró</p>
            <p className="text-4xl font-black text-white py-1">${metricas.ingresoBruto.toFixed(2)}</p>
            <p className="text-xs text-slate-400 mt-1">La suma de todos los tickets. De aquí todavía hay que separar para piezas y sueldos.</p>
          </div>

          <div className="bg-emerald-50 dark:bg-emerald-900/20 p-5 rounded-lg border border-emerald-200 dark:border-emerald-800/50 space-y-3">
            <h3 className="text-sm font-bold text-emerald-700 dark:text-emerald-400 uppercase tracking-wide border-b border-emerald-200 dark:border-emerald-800/50 pb-2">Puro Trabajo (Mano de Obra)</h3>
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center text-sm gap-1 mt-2">
              <span className="text-slate-600 dark:text-slate-400">Total cobrado por el esfuerzo:</span><span className="font-bold text-lg text-slate-800 dark:text-white">${metricas.manoObra.toFixed(2)}</span>
            </div>
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center text-sm gap-1">
              <span className="text-slate-600 dark:text-slate-400">Raya del chalán (4 semanas de $1,500 ya pagadas):</span><span className="font-bold text-lg text-red-500 dark:text-red-400">-$6000.00</span>
            </div>
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center pt-3 border-t border-emerald-200 dark:border-emerald-800/50 mt-2">
              <span className="font-bold text-slate-800 dark:text-slate-200">Tu ganancia libre (Para ti):</span><span className="font-black text-2xl text-emerald-600 dark:text-emerald-400">${(metricas.manoObra - 6000) > 0 ? (metricas.manoObra - 6000).toFixed(2) : '0.00'}</span>
            </div>
            {metricas.manoObra < 6000 && ( <p className="text-xs text-red-600 dark:text-red-400 mt-2 font-bold animate-pulse">⚠️ Cuidado: Este mes la mano de obra no alcanzó para cubrir la raya completa del chalán.</p> )}
          </div>

          <div className="bg-slate-50 dark:bg-slate-900/50 p-5 rounded-lg border border-slate-200 dark:border-slate-700 space-y-4">
            <h3 className="text-sm font-bold text-slate-700 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700 pb-2">El movimiento de las piezas</h3>
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center text-sm gap-1"><span className="text-slate-600 dark:text-slate-400">Lo que vendiste de tu <strong className="text-blue-600 dark:text-blue-400">Tiendita</strong>:</span><span className="font-bold text-lg text-slate-800 dark:text-white">${metricas.ventasTiendita.toFixed(2)}</span></div>
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center text-sm gap-1"><span className="text-slate-600 dark:text-slate-400">Dinero que le dejaste a otras refaccionarias:</span><span className="font-bold text-lg text-red-600 dark:text-red-400">-${metricas.inversionExterna.toFixed(2)}</span></div>
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center text-sm gap-1 pt-2 border-t border-slate-200 dark:border-slate-700"><span className="text-slate-600 dark:text-slate-400">Tu ganancia por dar las vueltas (El mandado):</span><span className="font-bold text-lg text-emerald-600 dark:text-emerald-400">+${metricas.gananciaLogistica.toFixed(2)}</span></div>
          </div>

          {/* NUEVO: IMPACTO PSICOLÓGICO MENSUAL DE LOS DESCUENTOS */}
          {metricas.descuentos > 0 && (
            <div className="mt-4 p-4 bg-red-50 dark:bg-red-900/10 border border-red-200 dark:border-red-800/40 rounded-xl animate-fade-in shadow-sm">
              <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center mb-2 gap-2">
                <span className="text-sm font-black text-red-700 dark:text-red-400 uppercase tracking-wide flex items-center gap-2">
                  <span className="text-xl">⚠️</span> Dinero perdonado este mes:
                </span>
                <span className="text-3xl font-black text-red-600 dark:text-red-500">
                  -${metricas.descuentos.toFixed(2)}
                </span>
              </div>
              <p className="text-xs text-red-700 dark:text-red-300 font-medium bg-red-100 dark:bg-red-900/30 p-2 rounded">
                Este dinero salió directamente de tu ganancia libre por hacer descuentos. ¡Con esto ya te alcanzaba para herramienta nueva!
              </p>
            </div>
          )}

          <div className="text-xs text-center text-slate-500 dark:text-slate-400">
            Han terminado <span className="font-bold">{metricas.totalTickets}</span> trabajos en lo que va del mes.
          </div>

          <button 
            onClick={() => setShowConfirmModal(true)} 
            disabled={isSaving || !!successMsg}
            className={`w-full font-bold py-4 px-4 rounded-lg flex items-center justify-center gap-2 transition-colors shadow-sm text-lg
              ${successMsg ? 'bg-slate-300 dark:bg-slate-700 text-slate-500 cursor-not-allowed' 
              : 'bg-slate-800 hover:bg-slate-900 dark:bg-blue-600 dark:hover:bg-blue-700 text-white'}`}
          >
            <span>📝</span> {isSaving ? 'Guardando números...' : 'Guardar el Resumen del Mes'}
          </button>
        </div>
      )}
    </div>
  );
}