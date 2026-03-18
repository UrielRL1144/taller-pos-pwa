// src/components/CorteDia.tsx
import { useEffect, useState } from 'react';
import { collection, getDocs, query, where, addDoc, serverTimestamp, doc, deleteDoc } from 'firebase/firestore';
import { db } from '../firebase';
import type { PartItem } from '../types';

export default function CorteDia() {
  const [corteData, setCorteData] = useState<PartItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  
  const [yaSeHizoCorte, setYaSeHizoCorte] = useState(false);
  // NUEVO: Guardamos el ID del documento de cierre para poder borrarlo si es necesario
  const [corteId, setCorteId] = useState<string | null>(null);

  const [gananciaDia, setGananciaDia] = useState({
    manoObraCobrada: 0, logistica: 0, apartadoChalan: 250, totalLibre: 0, mensajeDelDia: "", descuentosDados: 0 // <-- NUEVO
  });

  const frasesBuenas = ["El esfuerzo de hoy valió la pena. ¡A descansar, patrón!", "Buen trabajo. Un negocio sólido se construye un día a la vez.", "Las manos manchadas de grasa son la marca de un trabajo honesto. ¡Felicidades!"];
  const frasesLentas = ["Los fierros no se van a ningún lado, mañana será un mejor día.", "Todo gran taller tiene días tranquilos. Lo importante es no desanimarse.", "Hoy tocó aguantar el barco, mañana toca avanzar con fuerza."];
  const obtenerFraseAlAzar = (arreglo: string[]) => arreglo[Math.floor(Math.random() * arreglo.length)];

  const loadCorteDelDia = async () => {
    setIsLoading(true);
    try {
      const today = new Date();
      const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

      const corteQ = query(collection(db, 'cortes_diarios'), where('dateString', '==', todayStr));
      const corteSnap = await getDocs(corteQ);
      
      if (!corteSnap.empty) {
        setYaSeHizoCorte(true);
        // Guardamos el ID exacto del cierre en la base de datos
        setCorteId(corteSnap.docs[0].id); 
        setIsLoading(false);
        return; 
      }

      const q = query(collection(db, 'work_orders'), where('dateString', '==', todayStr));
      const querySnapshot = await getDocs(q);

      let todayStoreParts: PartItem[] = [];
      let tBruto = 0, tManoObra = 0, tTiendita = 0, tInversionExterna = 0;
      let tDescuentos = 0; // NUEVO: Para llevar el control de los descuentos dados en el día

      querySnapshot.forEach((doc) => {
        const data = doc.data();
        tBruto += data.totals.grandTotal || 0;
        tManoObra += data.totals.labor || 0;
        tDescuentos += data.totals.discount || 0;
        if (data.partsUsed) {
          data.partsUsed.forEach((p: PartItem) => {
            if (p.isFromStore) { todayStoreParts.push(p); tTiendita += p.price; } 
            else { tInversionExterna += p.price; }
          });
        }
      });
      
      // Le sumamos los descuentos al Bruto para que el cálculo del margen de piezas no se vea afectado
      const tGananciaLogistica = (tBruto + tDescuentos) - tManoObra - tTiendita - tInversionExterna;
      const tApartadoChalan = 250; 
      const tLibre = (tManoObra - tApartadoChalan - tDescuentos) + (tGananciaLogistica > 0 ? tGananciaLogistica : 0);
      const mensaje = tLibre > 0 ? obtenerFraseAlAzar(frasesBuenas) : obtenerFraseAlAzar(frasesLentas);

      setCorteData(todayStoreParts);
      setGananciaDia({
        manoObraCobrada: tManoObra, logistica: tGananciaLogistica > 0 ? tGananciaLogistica : 0,
        apartadoChalan: tApartadoChalan, totalLibre: tLibre > 0 ? tLibre : 0, mensajeDelDia: mensaje,
        descuentosDados: tDescuentos // <-- Lo guardamos para mostrarlo
      });
    } catch (error) { console.error("Error obteniendo el corte", error); }
    setIsLoading(false);
  };

  useEffect(() => { loadCorteDelDia(); }, []);

  const executeSendCorte = async () => {
    setShowConfirmModal(false); 
    const exactTotal = corteData.reduce((sum, p) => sum + p.price, 0);
    const partsListText = corteData.map(p => `• ${p.name}: $${p.price.toFixed(2)}`).join('\n');
    const timestamp = new Date().toLocaleString('es-MX', { dateStyle: 'short', timeStyle: 'short', hour12: true });

    try {
      const today = new Date();
      const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
      
      const docRef = await addDoc(collection(db, 'cortes_diarios'), {
        dateString: todayStr,
        cerradoEn: serverTimestamp(),
        totalTiendita: exactTotal,
        gananciaDueno: gananciaDia.totalLibre
      });

      setCorteId(docRef.id); // Guardamos el ID recién creado

      if (corteData.length > 0) {
        const message = `📦 *CORTE DEL DÍA - TIENDITA* 📦\n🕒 _Fecha: ${timestamp}_\n\n*Artículos surtidos hoy:* \n${partsListText}\n\n*Total a entregar en caja:* *$${exactTotal.toFixed(2)} MXN*\n`;
        // Sustituye el enlace por el número fijo si lo deseas
        window.open(`https://wa.me/?text=${encodeURIComponent(message)}`, '_blank');
      } else {
        alert("¡Caja cerrada exitosamente! (Hoy no hubo ventas de la tiendita).");
      }

      setYaSeHizoCorte(true);
      setCorteData([]); 
    } catch (error) {
      console.error("Error al cerrar caja:", error);
      alert("Error al intentar cerrar la caja en la nube.");
    }
  };

  // NUEVA FUNCIÓN: REABRIR LA CAJA
  const reabrirCaja = async () => {
    if (!corteId) return;
    const confirmar = window.confirm("¿Estás seguro de reabrir la caja?\n\nEsto anulará el corte anterior para que el sistema vuelva a calcular las ganancias incluyendo al cliente de última hora.");
    if (!confirmar) return;

    try {
      setIsLoading(true);
      // Borramos el documento de cierre en Firebase
      await deleteDoc(doc(db, 'cortes_diarios', corteId));
      setYaSeHizoCorte(false);
      setCorteId(null);
      // Volvemos a calcular el día
      await loadCorteDelDia(); 
    } catch (error) {
      console.error("Error al reabrir la caja:", error);
      alert("Hubo un error al intentar reabrir la caja.");
      setIsLoading(false);
    }
  };

  const totalTiendita = corteData.reduce((sum, p) => sum + p.price, 0);
  const horaActual = new Date().getHours();
  const esTemprano = horaActual < 20;

  if (yaSeHizoCorte) {
    return (
      <div className="bg-white dark:bg-slate-800 rounded-b-xl rounded-tr-xl shadow-lg p-8 border border-slate-200 dark:border-slate-700 text-center animate-fade-in relative">
        <span className="text-6xl block mb-6">🌙</span>
        <h2 className="text-2xl font-black text-slate-800 dark:text-white mb-3">Caja Cerrada</h2>
        <p className="text-slate-600 dark:text-slate-400 font-medium mb-8">
          El dinero del día ya fue contabilizado y la caja está cerrada. <br/><br/>
          ¡Buen trabajo el de hoy, patrón! Ya es hora de ir a descansar.
        </p>

        {/* EL BOTÓN DE EMERGENCIA */}
        <button 
          onClick={reabrirCaja}
          className="text-xs bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-500 dark:text-slate-300 py-2 px-4 rounded-lg transition-colors font-bold flex items-center justify-center gap-2 mx-auto"
        >
          <span>🔓</span> ¿Cliente de última hora? Reabrir Caja
        </button>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-slate-800 rounded-b-xl rounded-tr-xl shadow-lg p-6 border border-slate-200 dark:border-slate-700 transition-colors relative">
      {/* ... El resto de tu renderizado normal (Modal de confirmación, resumen, etc.) se queda exactamente igual ... */}
      {showConfirmModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-sm animate-fade-in touch-none">
          <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl max-w-sm w-full p-6 border border-slate-200 dark:border-slate-700">
            <div className="flex items-center gap-3 mb-4">
              <span className="text-3xl">🛑</span>
              <h3 className="text-xl font-black text-slate-800 dark:text-white">Cerrar la caja del día</h3>
            </div>
            
            {esTemprano ? (
              <div className="bg-yellow-50 dark:bg-yellow-900/20 p-4 rounded-lg border border-yellow-200 dark:border-yellow-800/50 mb-6">
                <p className="text-yellow-800 dark:text-yellow-500 font-bold text-sm">¡Apenas son las {horaActual > 12 ? horaActual - 12 : horaActual} de la tarde!</p>
                <p className="text-yellow-700 dark:text-yellow-400 text-xs mt-1">El corte se manda normalmente entre las 8:00 PM y las 10:00 PM. ¿Seguro que ya vas a cerrar el taller por hoy?</p>
              </div>
            ) : (
              <p className="text-slate-600 dark:text-slate-300 text-sm mb-6 font-medium">
                Al mandar el corte, los números de hoy desaparecerán de la pantalla y la caja quedará sellada. ¿Confirmas?
              </p>
            )}

            <div className="flex gap-3">
              <button onClick={() => setShowConfirmModal(false)} className="flex-1 py-3 bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 text-slate-800 dark:text-white rounded-xl font-bold transition-colors">
                Mejor espero
              </button>
              <button onClick={executeSendCorte} className="flex-1 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold transition-colors shadow-md">
                Sí, cerrar caja
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-bold text-slate-800 dark:text-white">Resumen de tu Día</h2>
        <button onClick={loadCorteDelDia} className="text-sm bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-300 py-1 px-3 rounded transition-colors shadow-sm">↻ Actualizar</button>
      </div>

      {isLoading ? ( <div className="text-center py-10 text-slate-500 dark:text-slate-400 animate-pulse font-medium">Calculando el trabajo de hoy...</div>
      ) : (gananciaDia.totalLibre === 0 && corteData.length === 0 && gananciaDia.manoObraCobrada === 0) ? (
        <div className="text-center py-10 text-slate-500 dark:text-slate-400 font-medium bg-slate-50 dark:bg-slate-900/50 rounded-lg">Aún no hay trabajos registrados el día de hoy.</div>
      ) : (
        <div className="space-y-6">
          <div className="bg-emerald-600 dark:bg-emerald-700 p-5 rounded-xl shadow-md text-white">
            <p className="text-sm font-bold uppercase tracking-wide opacity-90">Lo que ganaste hoy (Tu dinero libre)</p>
            <p className="text-4xl font-black py-1">${gananciaDia.totalLibre.toFixed(2)}</p>
            <div className="mt-3 pt-3 border-t border-emerald-500/50 text-xs font-medium space-y-2 opacity-90">
              <div className="flex justify-between"><span>Lo que cobraste de puros trabajos:</span><span>${gananciaDia.manoObraCobrada.toFixed(2)}</span></div>
              <div className="flex justify-between"><span>Extra por ir a refaccionarias (Ganancia):</span><span>+${gananciaDia.logistica.toFixed(2)}</span></div>
              <div className="flex justify-between text-emerald-200 border-t border-emerald-500/30 pt-1 mt-1"><span>Separado para el día del chalán ($1,500 sem):</span><span>-${gananciaDia.apartadoChalan.toFixed(2)}</span></div>
            </div>
            {gananciaDia.manoObraCobrada < gananciaDia.apartadoChalan && ( <p className="text-xs text-yellow-300 dark:text-yellow-400 mt-4 font-bold animate-pulse border-t border-yellow-300/30 pt-2">⚠️ Cuidado patrón: Hoy no salió ni para la raya del día del chalán.</p> )}
            <div className="mt-4 pt-3 border-t border-emerald-500/30 text-center"><p className="text-sm italic font-medium opacity-95">"{gananciaDia.mensajeDelDia}"</p></div>
          </div>

          {gananciaDia.descuentosDados > 0 && (
              <div className="mt-3 pt-3 border-t border-emerald-500/30 text-xs font-bold text-red-600 animate-pulse flex justify-between">
                <span>⚠️ Dinero perdonado en descuentos hoy:</span>
                <span>-${gananciaDia.descuentosDados.toFixed(2)}</span>
              </div>
            )}

          <hr className="border-slate-200 dark:border-slate-700" />

          <div className="space-y-3">
            <h3 className="text-sm font-bold text-slate-700 dark:text-slate-300">Corte de la Tiendita</h3>
            {corteData.length === 0 ? ( <p className="text-sm text-slate-500 dark:text-slate-400 italic">Hoy no salió nada de tu tiendita.</p>
            ) : (
              <>
                <ul className="space-y-2 bg-slate-50 dark:bg-slate-900 p-4 rounded-lg border border-slate-100 dark:border-slate-700 max-h-48 overflow-y-auto">
                  {corteData.map((part, index) => (
                    <li key={index} className="flex justify-between text-sm text-slate-700 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700 pb-2 last:border-0 last:pb-0">
                      <span>• {part.name}</span><span className="font-mono font-semibold">${part.price.toFixed(2)}</span>
                    </li>
                  ))}
                </ul>
                <div className="flex justify-between items-center px-2 py-2">
                  <span className="text-sm font-bold text-slate-800 dark:text-white">Separar para caja (Tiendita):</span>
                  <span className="text-xl font-black text-blue-600 dark:text-blue-400">${totalTiendita.toFixed(2)}</span>
                </div>
              </>
            )}
            
            <button onClick={() => setShowConfirmModal(true)} className="w-full mt-2 bg-slate-800 hover:bg-slate-900 dark:bg-blue-600 dark:hover:bg-blue-700 text-white font-bold py-4 px-4 rounded-lg flex items-center justify-center gap-2 transition-colors shadow-sm text-lg">
              <span>🔒</span> Cerrar la Caja de Hoy
            </button>
          </div>
        </div>
      )}
    </div>
  );
}