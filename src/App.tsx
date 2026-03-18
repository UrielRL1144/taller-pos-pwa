// src/App.tsx
import { useEffect, useState, useRef } from 'react';
import SignaturePad from 'react-signature-canvas';
import { collection, getDocs, addDoc, serverTimestamp, query, where } from 'firebase/firestore';
import { db } from './firebase';
import type { ConfigData, PartItem } from './types';
import PartsList from './components/PartsList';
import CorteDia from './components/CorteDia';
import ReporteMensual from './components/ReporteMensual';
import LibretaFiados from './components/LibretaFiados';
import HistorialGarantias from './components/HistorialGarantias';

function App() {
  // === SISTEMA DE SEGURIDAD (PIN) ===
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState(false);
  
  // 🔴 CAMBIA ESTE NÚMERO POR EL PIN REAL DEL DUEÑO 🔴
  const PIN_SECRETO = "1981"; 

  // === ESTADOS ORIGINALES DE LA APP ===
  const [activeTab, setActiveTab] = useState<'cotizador' | 'corte' | 'reporte' | 'libreta' | 'historial'>('cotizador');
  const [config, setConfig] = useState<ConfigData | null>(null);
  const [serviceName, setServiceName] = useState('');
  // NUEVO: Control de Descuento
  const [descuento, setDescuento] = useState<number | ''>('');
  const [ownerHours, setOwnerHours] = useState<number | ''>('');
  const [assistantHours, setAssistantHours] = useState<number | ''>('');
  const [parts, setParts] = useState<PartItem[]>([]);
  const [globalError, setGlobalError] = useState<string | null>(null);
  const [isDarkMode, setIsDarkMode] = useState(false);

  // ESTADOS PARA EL PAGARÉ DIGITAL
  const [showFiadoModal, setShowFiadoModal] = useState(false);
  const [fiadoNombre, setFiadoNombre] = useState('');
  const [fiadoAbono, setFiadoAbono] = useState<number | ''>('');
  const sigCanvas = useRef<SignaturePad>(null);
  const [isSavingFiado, setIsSavingFiado] = useState(false); 
  // REFERENCIA PARA AUTO-ENFOQUE
  const serviceInputRef = useRef<HTMLInputElement>(null);
  const [faltaCorte, setFaltaCorte] = useState(false);

  useEffect(() => {
    // Solo revisamos si ya pasaron las 8:00 PM (20 hrs)
    const revisarSiFaltaCorte = async () => {
      const horaActual = new Date().getHours();
      if (horaActual >= 20) {
        try {
          const hoyDate = new Date();
          const todayStr = `${hoyDate.getFullYear()}-${String(hoyDate.getMonth() + 1).padStart(2, '0')}-${String(hoyDate.getDate()).padStart(2, '0')}`;
          
          // Buscamos si ya existe el corte de hoy
          const corteQ = query(collection(db, 'cortes_diarios'), where('dateString', '==', todayStr));
          const corteSnap = await getDocs(corteQ);
          
          // Si está vacío, significa que son más de las 8 PM y NO ha hecho el corte
          if (corteSnap.empty) {
            setFaltaCorte(true);
          } else {
            setFaltaCorte(false);
          }
        } catch (error) {
          console.error("Error revisando la alerta de corte:", error);
        }
      }
    };

    revisarSiFaltaCorte();
    
    // Opcional: Que revise cada 5 minutos por si dejó la pantalla prendida
    const intervalo = setInterval(revisarSiFaltaCorte, 5 * 60 * 1000);
    return () => clearInterval(intervalo);
  }, []);

  useEffect(() => {
    const fetchConfig = async () => {
      try {
        const querySnapshot = await getDocs(collection(db, 'config'));
        querySnapshot.forEach((doc) => setConfig(doc.data() as ConfigData));
      } catch (error) {
        console.error("Error crítico de conexión:", error);
      }
    };
    fetchConfig();
  }, []);

  // --- LÓGICA DE SEGURIDAD ---
  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (pinInput === PIN_SECRETO) {
      setIsAuthenticated(true);
      setPinError(false);
    } else {
      setPinError(true);
      setPinInput(''); // Limpiamos para que vuelva a intentar
    }
  };

  // --- MATEMÁTICAS ---
  const safeOwnerHours = Number(ownerHours) || 0;
  const safeAssistantHours = Number(assistantHours) || 0;
  
  const externalPartsCost = parts.filter(p => !p.isFromStore).reduce((sum, part) => sum + part.price, 0);
  const storePartsCost = parts.filter(p => p.isFromStore).reduce((sum, part) => sum + part.price, 0);
  
  const externalPartsWithMargin = config ? (externalPartsCost * config.partsMarginMultiplier) : 0;
  const partsTotalWithMargin = externalPartsWithMargin + storePartsCost;
  const laborTotal = config ? (safeOwnerHours * config.ownerHourlyRate) + (safeAssistantHours * config.assistantHourlyRate) : 0;
  const grandTotal = laborTotal + partsTotalWithMargin;


  const runValidations = (): boolean => {
    setGlobalError(null);
    
    // Función auxiliar para vibrar (Doble zumbido rápido indicando error)
    const vibrarError = () => {
      if ('vibrate' in navigator) {
        navigator.vibrate([100, 50, 100]); 
      }
    };

    if (!serviceName.trim()) { 
      setGlobalError("🚨 Escribe el nombre del trabajo."); 
      vibrarError();
      // Movemos la pantalla hacia el input y lo seleccionamos
      serviceInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      serviceInputRef.current?.focus();
      return false; 
    }
    
    if (safeOwnerHours < 0 || safeAssistantHours < 0) { 
      setGlobalError("🚨 Las horas no pueden ser negativas."); 
      vibrarError();
      return false; 
    }
    
    if (safeOwnerHours === 0 && safeAssistantHours === 0 && parts.length === 0) { 
      setGlobalError("🚨 El ticket está vacío. Agrega horas o refacciones."); 
      vibrarError();
      return false; 
    }
    
    return true;
  };

  const resetForm = () => { setServiceName(''); setOwnerHours(''); setAssistantHours(''); setParts([]); setGlobalError(null); };

  const saveTicketToCloud = async (finalTotal: number, discountAmount: number = 0) => {
    try {
      const today = new Date();
      const dateString = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
      const orderData = {
        serviceName, dateString,
        hoursApplied: { owner: safeOwnerHours, assistant: safeAssistantHours },
        partsUsed: parts,
        totals: { labor: laborTotal, partsRaw: (externalPartsCost + storePartsCost), partsBilled: partsTotalWithMargin, grandTotal: finalTotal, discount: discountAmount },
        createdAt: serverTimestamp()
      };
      await addDoc(collection(db, 'work_orders'), orderData);
    } catch (error) {
      console.error("Error al guardar:", error);
      alert("⚠️ El mensaje se enviará, pero hubo un problema guardando el respaldo.");
    }
  };

  // NUEVA FUNCIÓN DIVIDIDA (Guardar silencioso vs Guardar + WhatsApp)
  const registrarTrabajo = async (enviarWhatsApp: boolean) => {
    if (!runValidations()) return;
    
    const numDescuento = Number(descuento) || 0;
    
    // REGLA DE NEGOCIO: Proteger el costo de las piezas y el chalán
    if (numDescuento > laborTotal) {
      alert("🚨 ALTO: No puedes hacer un descuento mayor a lo que vas a cobrar de Mano de Obra. Estarías perdiendo dinero de las refacciones.");
      return;
    }

    const totalCobradoReal = grandTotal - numDescuento;

    // 1. Guardamos en Firebase (Asegúrate de que tu función saveTicketToCloud reciba el totalCobradoReal y guarde el descuento)
    await saveTicketToCloud(totalCobradoReal, numDescuento); 
    
    // 2. Evaluamos qué botón presionó
    if (enviarWhatsApp) {
      const partsListText = parts.length > 0 ? parts.map(p => `• ${p.name}: $${p.price.toFixed(2)}`).join('\n') : 'Ninguna refacción externa.';
      
      // Armamos el recibo, agregando el renglón de descuento si existe
      let message = `🛠️ *ORDEN INTERNA - TALLER* 🛠️\n🕒 _Generada: ${new Date().toLocaleString('es-MX', { timeStyle: 'short' })}_\n\n*Trabajo:* ${serviceName}\n\n*Mano de obra:* $${laborTotal.toFixed(2)}\n*Refacciones:* \n${partsListText}\n_Subtotal refacciones: $${partsTotalWithMargin.toFixed(2)}_\n`;
      
      if (numDescuento > 0) {
        message += `\n🎁 *Descuento de apoyo:* -$${numDescuento.toFixed(2)}\n`;
      }
      
      message += `\n*TOTAL A COBRAR:* *$${totalCobradoReal.toFixed(2)} MXN*\n`;
      
      window.open(`https://wa.me/?text=${encodeURIComponent(message)}`, '_blank');
    } else {
      alert(`✅ Trabajo "${serviceName}" registrado. Total: $${totalCobradoReal.toFixed(2)}`);
    }

    // 3. Limpiamos la pantalla (Asegúrate de limpiar también el descuento)
    setDescuento('');
    resetForm();
  };

  const abrirModalFiado = () => {
    if (!runValidations()) return;
    setShowFiadoModal(true);
  };

  const cerrarModalFiado = () => {
    setShowFiadoModal(false);
    setFiadoNombre('');
    setFiadoAbono('');
    sigCanvas.current?.clear();
  };

  const guardarFiadoConFirma = async () => {
    if (!fiadoNombre.trim()) { alert("Por favor, escribe el nombre del cliente."); return; }
    
    // 1. BLOQUEAMOS LA INTERFAZ AL INICIAR
    setIsSavingFiado(true);
    
    const abonoInicial = Number(fiadoAbono) || 0;
    const restante = grandTotal - abonoInicial;
    
    const firmaBase64 = sigCanvas.current?.isEmpty() 
      ? null 
      : sigCanvas.current?.getCanvas().toDataURL('image/png');

    try {
      const fechaCorta = new Date().toLocaleString('es-MX', { dateStyle: 'short' });
      await addDoc(collection(db, 'fiados'), {
        cliente: fiadoNombre,
        servicio: serviceName,
        total: grandTotal,
        abonado: abonoInicial,
        restante: restante,
        fechaString: fechaCorta,
        creadoEn: serverTimestamp(),
        firmaDigital: firmaBase64
      });
      
      await saveTicketToCloud(grandTotal);
      alert(`✅ Pagaré digital creado. ${fiadoNombre} debe $${restante.toFixed(2)}`);
      cerrarModalFiado();
      resetForm();
    } catch (error) {
      console.error("Error al fiar:", error);
      alert("Error al anotar en la libreta.");
    } finally {
      // 2. LIBERAMOS LA INTERFAZ AL TERMINAR (Pase lo que pase)
      setIsSavingFiado(false);
    }
  };
  

  // === RENDERIZADO DE LA PANTALLA DE BLOQUEO ===
  if (!isAuthenticated) {
    return (
      <div className={`min-h-screen flex items-center justify-center p-4 transition-colors duration-300 ${isDarkMode ? 'dark bg-slate-900' : 'bg-slate-100'}`}>
        <div className="bg-white dark:bg-slate-800 p-8 rounded-2xl shadow-xl max-w-sm w-full border border-slate-200 dark:border-slate-700 text-center animate-fade-in">
          <div className="w-20 h-20 bg-slate-100 dark:bg-slate-700 rounded-full flex items-center justify-center mx-auto mb-6 shadow-inner">
            <span className="text-4xl">🔐</span>
          </div>
          <h1 className="text-2xl font-black text-slate-800 dark:text-white mb-2">Sistema taller "Xocoyolin"</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mb-8 font-medium">Ingresa tu PIN para acceder</p>
          
          <form onSubmit={handleLogin} className="space-y-6">
            <div>
              <input 
                type="password" 
                inputMode="numeric" 
                pattern="[0-9]*"
                maxLength={4}
                autoFocus
                value={pinInput}
                onChange={(e) => {
                  setPinInput(e.target.value);
                  setPinError(false);
                }}
                className={`w-full text-center text-3xl tracking-[1em] p-4 border-2 rounded-xl outline-none transition-colors bg-slate-50 dark:bg-slate-900 dark:text-white
                  ${pinError ? 'border-red-500 focus:border-red-500' : 'border-slate-300 dark:border-slate-600 focus:border-blue-500'}`}
                placeholder="••••"
              />
              {pinError && <p className="text-red-500 dark:text-red-400 text-sm font-bold mt-2 animate-pulse">PIN Incorrecto</p>}
            </div>
            
            <button type="submit" className="w-full bg-slate-800 hover:bg-slate-900 dark:bg-blue-600 dark:hover:bg-blue-700 text-white font-bold py-4 rounded-xl transition-colors shadow-md text-lg">
              Desbloquear
            </button>
          </form>

          {/* Botón discreto para el modo oscuro en el login */}
          <button onClick={() => setIsDarkMode(!isDarkMode)} className="mt-8 text-2xl opacity-50 hover:opacity-100 transition-opacity">
            {isDarkMode ? '☀️' : '🌙'}
          </button>
        </div>
      </div>
    );
  }

  // === RENDERIZADO DE LA APP PRINCIPAL ===
  return (
    <div className={isDarkMode ? 'dark' : ''}>
      <div className="min-h-screen bg-slate-100 dark:bg-slate-900 py-8 px-4 font-sans transition-colors duration-300">

        {/* MODAL DEL PAGARÉ CON FIRMA DIGITAL */}
  {showFiadoModal && (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/90 backdrop-blur-sm animate-fade-in touch-none">
      <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl max-w-sm w-full p-6 border border-slate-200 dark:border-slate-700 max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-xl font-black text-slate-800 dark:text-white">📝 Pagaré Digital</h3>
          <button onClick={cerrarModalFiado} className="text-slate-400 hover:text-red-500 text-2xl">✕</button>
        </div>
        
        <div className="space-y-4">
          <div>
            <label className="text-xs font-bold text-slate-500 uppercase">Nombre del deudor</label>
            <input type="text" placeholder="Ej. Don Pancho" className="w-full p-3 border border-slate-300 dark:border-slate-600 rounded-lg text-lg outline-none focus:ring-2 focus:ring-blue-500 bg-slate-50 dark:bg-slate-700 dark:text-white" value={fiadoNombre} onChange={(e) => setFiadoNombre(e.target.value)} />
          </div>

          <div>
            <label className="text-xs font-bold text-slate-500 uppercase">¿Dejó algo a cuenta?</label>
            <input type="number" placeholder="$0.00" className="w-full p-3 border border-slate-300 dark:border-slate-600 rounded-lg text-lg outline-none focus:ring-2 focus:ring-blue-500 bg-slate-50 dark:bg-slate-700 dark:text-white" value={fiadoAbono} onChange={(e) => setFiadoAbono(parseFloat(e.target.value))} />
            <p className="text-xs text-slate-500 mt-1">Total del trabajo: <strong className="text-blue-600">${grandTotal.toFixed(2)}</strong></p>
          </div>

          {/* EL LIENZO DE FIRMA */}
          <div className="mt-4">
            <label className="text-xs font-bold text-slate-500 uppercase flex justify-between items-end mb-1">
              <span>Firma del cliente (Opcional)</span>
              <button onClick={() => sigCanvas.current?.clear()} className="text-[10px] bg-red-100 text-red-700 px-2 py-1 rounded font-bold hover:bg-red-200">
                🗑️ Borrar / Repetir
              </button>
            </label>
            <div className="border-2 border-dashed border-slate-300 dark:border-slate-600 rounded-xl bg-white dark:bg-slate-900 overflow-hidden touch-none">
              <SignaturePad
                ref={sigCanvas} 
                penColor="blue"
                canvasProps={{ className: 'w-full h-32 cursor-crosshair' }} 
              />
            </div>
          </div>

          <button 
            onClick={guardarFiadoConFirma} 
            disabled={isSavingFiado}
            className={`w-full mt-4 text-white font-bold py-4 rounded-xl shadow-md text-lg transition-colors flex justify-center items-center gap-2
              ${isSavingFiado 
                ? 'bg-slate-400 dark:bg-slate-600 cursor-not-allowed' 
                : 'bg-slate-800 hover:bg-slate-900 dark:bg-blue-600 dark:hover:bg-blue-700'}`}
          >
            {isSavingFiado ? (
              <>
                <span className="animate-spin">⏳</span> Procesando...
              </>
            ) : (
              <>
                💾 Guardar Pagaré
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  )}

        <div className="max-w-md mx-auto space-y-6">
          
          <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm overflow-hidden border border-slate-200 dark:border-slate-700 transition-colors">
            <div className="bg-slate-900 dark:bg-black p-4 flex justify-between items-center">
              <h1 className="text-xl font-bold text-white">Sistema taller "Xocoyolin"</h1>
              <div className="flex gap-2">
                <button onClick={() => setIsDarkMode(!isDarkMode)} className="p-2 bg-slate-800 dark:bg-slate-900 rounded-full text-xl hover:bg-slate-700 transition-colors" title="Alternar Modo Oscuro">
                  {isDarkMode ? '☀️' : '🌙'}
                </button>
                <button onClick={() => setIsAuthenticated(false)} className="p-2 bg-red-500/20 text-red-400 rounded-full text-xl hover:bg-red-500/40 transition-colors" title="Cerrar Sesión">
                  🔒
                </button>
              </div>
            </div>
            
            <div className="flex overflow-x-auto border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 scrollbar-hide">
              <button onClick={() => setActiveTab('cotizador')} className={`flex-1 py-3 px-2 text-xs font-bold text-center whitespace-nowrap transition-colors ${activeTab === 'cotizador' ? 'bg-white dark:bg-slate-800 text-blue-600 dark:text-blue-400 border-b-2 border-blue-600 dark:border-blue-400' : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700'}`}>🛒 Mostrador</button>
              <button onClick={() => setActiveTab('corte')} className={`flex-1 py-3 px-2 text-xs font-bold text-center whitespace-nowrap transition-colors ${activeTab === 'corte' ? 'bg-white dark:bg-slate-800 text-blue-600 dark:text-blue-400 border-b-2 border-blue-600 dark:border-blue-400' : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700'}`}>📊 Corte Diario</button>
              <button onClick={() => setActiveTab('reporte')} className={`flex-1 py-3 px-2 text-xs font-bold text-center whitespace-nowrap transition-colors ${activeTab === 'reporte' ? 'bg-white dark:bg-slate-800 text-blue-600 dark:text-blue-400 border-b-2 border-blue-600 dark:border-blue-400' : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700'}`}>📈 Mes</button>
              <button onClick={() => setActiveTab('libreta')} className={`flex-1 py-3 px-2 text-xs font-bold text-center whitespace-nowrap transition-colors ${activeTab === 'libreta' ? 'bg-white dark:bg-slate-800 text-red-600 dark:text-red-400 border-b-2 border-red-600 dark:border-red-400' : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700'}`}>📓 Libreta</button>
              <button onClick={() => setActiveTab('historial')} className={`flex-1 py-3 px-2 text-xs font-bold text-center whitespace-nowrap transition-colors ${activeTab === 'historial' ? 'bg-white dark:bg-slate-800 text-emerald-600 dark:text-emerald-400 border-b-2 border-emerald-600 dark:border-emerald-400' : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700'}`}>🔍 Buscar</button>
            </div>

            <div className={`p-2 text-xs font-medium text-center flex justify-center items-center gap-2 ${config ? 'bg-emerald-50 dark:bg-emerald-900/30 text-emerald-800 dark:text-emerald-400' : 'text-slate-500 dark:text-slate-400'}`}>
               {config ? '✅ En línea y sincronizado' : '⏳ Sincronizando tarifas...'}
            </div>

            {/* LA SIRENA VISUAL (Solo aparece después de las 8 PM si no hay corte) */}
            {faltaCorte && activeTab !== 'corte' && (
              <div onClick={() => setActiveTab('corte')} className="bg-red-600 text-white p-3 flex items-center justify-between cursor-pointer animate-pulse shadow-inner">
                <div className="flex items-center gap-3">
                  <span className="text-2xl">⚠️</span>
                  <div>
                    <p className="font-black text-sm uppercase tracking-wide">¡No olvides la tiendita!</p>
                    <p className="text-xs opacity-90 font-medium">Ya es tarde y la caja sigue abierta. Toca aquí para cerrarla.</p>
                  </div>
                </div>
                <span className="font-bold text-xl">›</span>
              </div>
            )}
          </div>

          {globalError && (
            <div className="bg-red-50 dark:bg-red-900/30 border-l-4 border-red-500 p-4 rounded shadow-sm animate-pulse">
              <p className="text-red-700 dark:text-red-400 font-bold text-sm">{globalError}</p>
            </div>
          )}

          {activeTab === 'cotizador' && config ? (
            <div className="bg-white dark:bg-slate-800 rounded-b-xl rounded-tr-xl shadow-lg p-6 border border-slate-200 dark:border-slate-700 transition-colors animate-fade-in">
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-1">Trabajo a realizar</label>
                  <input 
                    ref={serviceInputRef} 
                    type="text" 
                    placeholder="Ej. Cambio de balatas" 
                    className="w-full p-3 border border-slate-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-white dark:bg-slate-700 dark:text-white transition-colors text-lg" 
                    value={serviceName} 
                    onChange={(e) => { setServiceName(e.target.value); if (globalError) setGlobalError(null); }} 
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-1">Horas Maestro</label>
                    <input type="number" placeholder="0.0" step="0.5" min="0" className="w-full p-3 border border-slate-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-white dark:bg-slate-700 dark:text-white transition-colors text-lg" value={ownerHours} onChange={(e) => setOwnerHours(parseFloat(e.target.value))}/>
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-1">Horas Chalán</label>
                    <input type="number" placeholder="0.0" step="0.5" min="0" className="w-full p-3 border border-slate-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-white dark:bg-slate-700 dark:text-white transition-colors text-lg" value={assistantHours} onChange={(e) => setAssistantHours(parseFloat(e.target.value))}/>
                  </div>
                </div>

                <PartsList parts={parts} setParts={setParts} />
              </div>

              <div className="mt-6 bg-slate-50 dark:bg-slate-900 p-5 rounded-lg border border-slate-200 dark:border-slate-700 transition-colors">
                <div className="space-y-2 text-sm text-slate-600 dark:text-slate-400 mb-4 font-medium">
                  <div className="flex justify-between"><span>Mano de obra:</span><span className="text-slate-800 dark:text-slate-200">${laborTotal.toFixed(2)}</span></div>
                  <div className="flex justify-between"><span>Refacciones (+ margen):</span><span className="text-slate-800 dark:text-slate-200">${partsTotalWithMargin.toFixed(2)}</span></div>
                </div>
                {/* NUEVO: CAMPO DE DESCUENTO CONTROLADO */}
                <div className="mt-4 p-3 bg-red-50 dark:bg-red-900/10 border border-red-200 dark:border-red-800/30 rounded-lg">
                  <label className="block text-xs font-bold text-red-700 dark:text-red-400 mb-1">
                    ¿Descuento de apoyo? (Se resta de tu ganancia)
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-3 text-red-500 font-bold">$</span>
                    <input 
                      type="number" 
                      min="0" 
                      placeholder="0.00" 
                      className="w-full pl-8 p-3 border border-red-200 dark:border-red-800/50 rounded-lg focus:ring-2 focus:ring-red-500 outline-none bg-white dark:bg-slate-800 dark:text-white transition-colors font-mono text-lg" 
                      value={descuento} 
                      onChange={(e) => setDescuento(Number(e.target.value) || '')} 
                    />
                  </div>
                </div>
                {/* RECUADRO DE TOTAL DINÁMICO */}
                <div className="mt-6 bg-slate-100 dark:bg-slate-800 p-6 rounded-xl border border-slate-200 dark:border-slate-700 text-center shadow-inner transition-all">
                  <p className="text-sm font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-2">Total a cobrar</p>
                  
                  {Number(descuento) > 0 ? (
                    <div className="flex flex-col items-center animate-fade-in">
                      <span className="text-xl text-slate-400 dark:text-slate-500 line-through font-medium mb-1">
                        ${grandTotal.toFixed(2)}
                      </span>
                      <span className="text-5xl font-black text-emerald-600 dark:text-emerald-400">
                        ${(grandTotal - Number(descuento)).toFixed(2)}
                      </span>
                    </div>
                  ) : (
                    <span className="text-5xl font-black text-slate-800 dark:text-white transition-colors">
                      ${grandTotal.toFixed(2)}
                    </span>
                  )}
                </div>

                {/* BOTONES DIVIDIDOS: Guardar Silencioso vs WhatsApp */}
                <div className="flex flex-col sm:flex-row gap-3">
                  <button onClick={() => registrarTrabajo(false)} className="flex-1 bg-slate-800 hover:bg-slate-900 dark:bg-slate-700 dark:hover:bg-slate-600 text-white font-bold py-4 px-2 rounded-lg flex items-center justify-center gap-2 transition-colors shadow-sm text-sm">
                    <span>💾</span> Solo Guardar
                  </button>
                  
                  <button onClick={() => registrarTrabajo(true)} className="flex-1 bg-[#25D366] hover:bg-[#128C7E] text-white font-bold py-4 px-2 rounded-lg flex items-center justify-center gap-2 transition-colors shadow-sm text-sm">
                    <span>📲</span> Enviar a Chalán
                  </button>
                </div>

                {/* BOTÓN SECUNDARIO: Limpiar Pantalla Inteligente */}
                <button 
                  onClick={() => {
                    // Verificamos si hay algo escrito o agregado
                    const estaVacio = serviceName.trim() === '' && parts.length === 0 && Number(descuento) === 0;
                    
                    if (estaVacio) {
                      // Si ya está vacío, limpiamos silenciosamente por si acaso
                      resetForm();
                      setDescuento('');
                    } else {
                      // Si hay datos, lanzamos la protección
                      if(window.confirm('🗑️ ¿Seguro que quieres borrar los datos de este trabajo en curso?')) {
                        resetForm();
                        setDescuento('');
                      }
                    }
                  }}
                  className="mt-3 w-full text-slate-500 dark:text-slate-400 text-sm font-bold py-3 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors flex justify-center items-center gap-2"
                >
                  <span>🧹</span> Limpiar pantalla (Nueva orden)
                </button>
                
                <button onClick={abrirModalFiado} className="w-full mt-3 bg-red-100 hover:bg-red-200 text-red-800 dark:bg-red-900/40 dark:hover:bg-red-900/60 dark:text-red-300 font-bold py-3 px-4 rounded-lg flex items-center justify-center gap-2 transition-colors border border-red-200 dark:border-red-800 text-sm">
                  <span>📓</span> No traía completo (Crear Pagaré)
                </button>

              </div>
            </div>
          ) : activeTab === 'corte' ? (
            <CorteDia />
          ) : activeTab === 'reporte' ? (
            <ReporteMensual />
          ) : activeTab === 'libreta' ? (
            <LibretaFiados />
          ) : activeTab === 'historial' ? (
            <HistorialGarantias />
          ) : null}
          
        </div>
      </div>
    </div>
  );
}

export default App;