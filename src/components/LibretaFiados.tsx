// src/components/LibretaFiados.tsx
import { useEffect, useState } from 'react';
import { collection, getDocs, doc, updateDoc, deleteDoc } from 'firebase/firestore';
import { db } from '../firebase';

export interface FiadoItem {
  id: string;
  cliente: string;
  servicio: string;
  total: number;
  abonado: number;
  restante: number;
  fechaString: string;
  firmaDigital?: string | null;
}

export default function LibretaFiados() {
  const [fiados, setFiados] = useState<FiadoItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  
  const [modalAbono, setModalAbono] = useState<{ isOpen: boolean; fiado: FiadoItem | null }>({ isOpen: false, fiado: null });
  const [cantidadAbono, setCantidadAbono] = useState<number | ''>('');
  const [searchTerm, setSearchTerm] = useState('');

  const cargarLibreta = async () => {
    setIsLoading(true);
    try {
      const querySnapshot = await getDocs(collection(db, 'fiados'));
      const lista: FiadoItem[] = [];
      querySnapshot.forEach((doc) => {
        lista.push({ id: doc.id, ...doc.data() } as FiadoItem);
      });
      lista.sort((a, b) => b.restante - a.restante);
      setFiados(lista);
    } catch (error) {
      console.error("Error cargando la libreta:", error);
    }
    setIsLoading(false);
  };

  useEffect(() => {
    cargarLibreta();
  }, []);

  const procesarAbono = async () => {
    if (!modalAbono.fiado || !cantidadAbono || cantidadAbono <= 0) return;
    
    const abonoFirme = Number(cantidadAbono);
    if (abonoFirme > modalAbono.fiado.restante) {
      alert("El abono no puede ser mayor a lo que debe.");
      return;
    }

    try {
      const nuevoAbonado = modalAbono.fiado.abonado + abonoFirme;
      const nuevoRestante = modalAbono.fiado.total - nuevoAbonado;
      
      const fiadoRef = doc(db, 'fiados', modalAbono.fiado.id);
      
      // LA NUEVA LÓGICA DE LIQUIDACIÓN Y AGRADECIMIENTO
      if (nuevoRestante === 0) {
        await deleteDoc(fiadoRef);
        
        // El sistema le pregunta al dueño si quiere mandar el recibo final
        const quiereWA = window.confirm(`¡La cuenta de ${modalAbono.fiado.cliente} quedó liquidada!\n\n¿Quieres mandarle un WhatsApp de confirmación y agradecimiento para que sepa que ya no debe nada?`);
        
        if (quiereWA) {
          const timestamp = new Date().toLocaleString('es-MX', { dateStyle: 'short', timeStyle: 'short', hour12: true });
          const message = `✅ *CUENTA LIQUIDADA* ✅\n\nHola *${modalAbono.fiado.cliente}*, te confirmo que hemos recibido tu último pago y tu cuenta por el trabajo de *${modalAbono.fiado.servicio}* ha quedado en ceros ($0.00).\n\nMuchas gracias por tu pago y por la confianza depositada en nuestro taller. ¡Estamos para servirte! 🛠️\n\n_Recibo generado: ${timestamp}_`;
          window.open(`https://wa.me/?text=${encodeURIComponent(message)}`, '_blank');
        }
      } else {
        await updateDoc(fiadoRef, {
          abonado: nuevoAbonado,
          restante: nuevoRestante,
          ultimaActualizacion: new Date().toLocaleString('es-MX')
        });
        alert(`Abono registrado. ${modalAbono.fiado.cliente} ahora debe $${nuevoRestante.toFixed(2)}`);
      }
      
      setModalAbono({ isOpen: false, fiado: null });
      setCantidadAbono('');
      cargarLibreta(); 
    } catch (error) {
      console.error("Error al procesar el abono:", error);
      alert("Error al guardar el abono.");
    }
  };

  const perdonarDeuda = async (id: string, cliente: string) => {
    const confirmar = window.confirm(`¿Estás seguro de borrar la cuenta de ${cliente}? Esto es como arrancar la hoja de la libreta sin cobrar.`);
    if (!confirmar) return;
    try {
      await deleteDoc(doc(db, 'fiados', id));
      cargarLibreta();
    } catch (error) {
      console.error("Error al borrar:", error);
    }
  };

  const enviarRecordatorio = (fiado: FiadoItem) => {
    const timestamp = new Date().toLocaleString('es-MX', { dateStyle: 'short', timeStyle: 'short', hour12: true });
    
    const message = `👋 Hola *${fiado.cliente}*, buen día.\n\n` +
      `Te escribo del taller para pasarte el saldo actualizado de tu trabajo de *${fiado.servicio}*.\n\n` +
      `Costo total: $${fiado.total.toFixed(2)}\n` +
      `Lo que has dejado (Abonos): $${fiado.abonado.toFixed(2)}\n` +
      `*Resta por liquidar: $${fiado.restante.toFixed(2)}*\n\n` +
      `_Reporte generado: ${timestamp}_\n\n` +
      `Cualquier duda quedo a la orden, ¡gracias por tu confianza! 🛠️`;

    window.open(`https://wa.me/?text=${encodeURIComponent(message)}`, '_blank');
  };

  const dineroEnLaCalle = fiados.reduce((sum, f) => sum + f.restante, 0);

  // Filtramos la lista en tiempo real (ignorando mayúsculas y minúsculas)
  const fiadosFiltrados = fiados.filter(f => 
    f.cliente.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="bg-white dark:bg-slate-800 rounded-b-xl rounded-tr-xl shadow-lg p-6 border border-slate-200 dark:border-slate-700 transition-colors relative">
      
      {modalAbono.isOpen && modalAbono.fiado && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-sm animate-fade-in">
          <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl max-w-sm w-full p-6 border border-slate-200 dark:border-slate-700">
            <h3 className="text-xl font-black text-slate-800 dark:text-white mb-2">Recibir Abono</h3>
            <p className="text-sm text-slate-600 dark:text-slate-300 mb-4">
              Cliente: <strong>{modalAbono.fiado.cliente}</strong><br/>
              Aún debe: <strong className="text-red-500">${modalAbono.fiado.restante.toFixed(2)}</strong>
            </p>
            
            <input 
              type="number" 
              placeholder="¿Cuánto dejó hoy?" 
              className="w-full p-3 border border-slate-300 dark:border-slate-600 rounded-lg text-lg outline-none focus:ring-2 focus:ring-blue-500 bg-white dark:bg-slate-700 dark:text-white transition-colors mb-6"
              value={cantidadAbono}
              onChange={(e) => setCantidadAbono(parseFloat(e.target.value))}
            />

            <div className="flex gap-3">
              <button onClick={() => {setModalAbono({isOpen: false, fiado: null}); setCantidadAbono('');}} className="flex-1 py-3 bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-white rounded-xl font-bold">Cancelar</button>
              <button onClick={procesarAbono} className="flex-1 py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold shadow-md">Anotar Abono</button>
            </div>
          </div>
        </div>
      )}

      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-bold text-slate-800 dark:text-white">La Libreta (Fiados)</h2>
        <button onClick={cargarLibreta} className="text-sm bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 py-1 px-3 rounded shadow-sm">↻ Actualizar</button>
      </div>

      <div className="bg-red-50 dark:bg-red-900/20 p-4 rounded-lg border border-red-200 dark:border-red-800/50 mb-6 flex justify-between items-center">
        <span className="text-sm font-bold text-red-700 dark:text-red-400">Dinero en la calle (Por cobrar):</span>
        <span className="text-2xl font-black text-red-600 dark:text-red-400">${dineroEnLaCalle.toFixed(2)}</span>
      </div>

      {/* NUEVO: BARRA DE BÚSQUEDA */}
      {fiados.length > 0 && (
        <input 
          type="text" 
          placeholder="🔍 Buscar por nombre (Ej. Rubén)..." 
          className="w-full p-3 mb-6 border border-slate-300 dark:border-slate-600 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500 bg-slate-50 dark:bg-slate-900 dark:text-white transition-colors"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      )}

      {isLoading ? ( <div className="text-center py-10 text-slate-500">Buscando la libreta...</div>
      ) : fiados.length === 0 ? (
        <div className="text-center py-10 text-slate-500 bg-slate-50 dark:bg-slate-900/50 rounded-lg">Excelente, nadie te debe dinero ahorita.</div>
      ) : fiadosFiltrados.length === 0 ? (
        <div className="text-center py-10 text-slate-500 bg-slate-50 dark:bg-slate-900/50 rounded-lg">No se encontró a nadie con ese nombre.</div>
      ) : (
        <div className="space-y-4">
          {/* AHORA MAPEAMOS fiadosFiltrados EN LUGAR DE fiados */}
          {fiadosFiltrados.map((fiado) => (
            <div key={fiado.id} className="bg-slate-50 dark:bg-slate-900 p-4 rounded-lg border border-slate-200 dark:border-slate-700">
              <div className="flex justify-between items-start mb-2">
                <div>
                  <h4 className="font-bold text-slate-800 dark:text-white text-lg">{fiado.cliente}</h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{fiado.servicio}</p>
                  <p className="text-[10px] text-slate-400 mt-1">Anotado el: {fiado.fechaString}</p>
                  
                  {/* SI HAY FIRMA, LA MOSTRAMOS */}
                  {fiado.firmaDigital && (
                    <div className="mt-2 bg-white dark:bg-slate-800 p-1 border border-slate-200 dark:border-slate-700 rounded w-24">
                      <p className="text-[8px] text-slate-400 text-center uppercase mb-1 font-bold">Firma Digital</p>
                      <img src={fiado.firmaDigital} alt="Firma del cliente" className="w-full h-auto opacity-80 mix-blend-multiply dark:mix-blend-screen" />
                    </div>
                  )}
                </div>
                <div className="text-right">
                  <p className="text-xs text-slate-500">Deuda actual:</p>
                  <p className="text-xl font-black text-red-500 dark:text-red-400">${fiado.restante.toFixed(2)}</p>
                </div>
              </div>

              <div className="flex gap-2 mt-4 pt-3 border-t border-slate-200 dark:border-slate-700">
                <button onClick={() => setModalAbono({isOpen: true, fiado})} className="flex-1 bg-emerald-100 hover:bg-emerald-200 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-400 py-2 rounded-lg text-xs font-bold transition-colors">
                  💵 Abonar
                </button>
                <button onClick={() => enviarRecordatorio(fiado)} className="flex-1 bg-blue-100 hover:bg-blue-200 text-blue-800 dark:bg-blue-900/40 dark:text-blue-400 py-2 rounded-lg text-xs font-bold transition-colors">
                  📱 Mandar WA
                </button>
                <button onClick={() => perdonarDeuda(fiado.id, fiado.cliente)} className="bg-slate-200 hover:bg-red-200 text-slate-600 hover:text-red-700 dark:bg-slate-700 dark:text-slate-400 py-2 px-3 rounded-lg text-xs font-bold transition-colors" title="Borrar deuda">
                  🗑️
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}