// src/components/PartsList.tsx
import { useState } from 'react';
import type { PartItem } from '../types';

interface PartsListProps {
  parts: PartItem[];
  setParts: (parts: PartItem[]) => void;
}

export default function PartsList({ parts, setParts }: PartsListProps) {
  const [newName, setNewName] = useState('');
  const [newPrice, setNewPrice] = useState<number | ''>('');
  const [localError, setLocalError] = useState<string | null>(null);

  // Modificamos la función para que reciba directamente de qué botón viene
  const handleAddPart = (isStore: boolean) => {
    setLocalError(null);
    if (!newName.trim()) { setLocalError("🚨 Escribe el nombre de la pieza."); return; }
    if (newPrice === '' || Number(newPrice) < 0) { setLocalError("🚨 El precio debe ser $0 o mayor."); return; }
    
    const newPart: PartItem = { 
      id: crypto.randomUUID(), 
      name: newName, 
      price: Number(newPrice), 
      isFromStore: isStore 
    };
    
    setParts([...parts, newPart]);
    setNewName(''); 
    setNewPrice(''); 
  };

  const handleRemovePart = (idToRemove: string) => {
    setParts(parts.filter(part => part.id !== idToRemove));
  };

  return (
    <div className="space-y-4 bg-slate-50 dark:bg-slate-800/50 p-4 rounded-lg border border-slate-200 dark:border-slate-700 transition-colors">
      <h3 className="text-sm font-bold text-slate-700 dark:text-slate-200">Refacciones e Insumos</h3>
      
      <div className="flex flex-col gap-3">
        {/* ENTRADA DE DATOS */}
        <div className="flex flex-col sm:flex-row gap-2">
          <input 
            type="text" 
            placeholder="Ej. 4 litros aceite" 
            className="flex-1 p-3 border border-slate-300 dark:border-slate-600 rounded-lg text-lg outline-none focus:ring-2 focus:ring-blue-500 bg-white dark:bg-slate-700 dark:text-white dark:placeholder-slate-400 transition-colors" 
            value={newName} 
            onChange={(e) => setNewName(e.target.value)} 
          />
          <input 
            type="number" 
            placeholder="$0.00" 
            min="0" 
            className="w-full sm:w-32 p-3 border border-slate-300 dark:border-slate-600 rounded-lg text-lg outline-none focus:ring-2 focus:ring-blue-500 bg-white dark:bg-slate-700 dark:text-white dark:placeholder-slate-400 transition-colors" 
            value={newPrice} 
            onChange={(e) => setNewPrice(e.target.value ? Number(e.target.value) : '')} 
          />
        </div>
        
        {localError && <p className="text-red-500 dark:text-red-400 text-sm font-bold animate-pulse">{localError}</p>}

        {/* LOS DOS BOTONES DE DECISIÓN (Elección forzada) */}
        <div className="grid grid-cols-2 gap-2 mt-1">
          <button 
            onClick={() => handleAddPart(true)} 
            className="bg-blue-100 hover:bg-blue-200 text-blue-800 dark:bg-blue-900/40 dark:hover:bg-blue-800/60 dark:text-blue-300 p-3 rounded-lg font-bold transition-colors flex flex-col items-center justify-center gap-1 border border-blue-200 dark:border-blue-800 shadow-sm"
          >
            <span className="text-xl">📦</span>
            <span className="text-xs uppercase tracking-wide">De Tiendita</span>
          </button>
          
          <button 
            onClick={() => handleAddPart(false)} 
            className="bg-slate-200 hover:bg-slate-300 text-slate-800 dark:bg-slate-700 dark:hover:bg-slate-600 dark:text-slate-200 p-3 rounded-lg font-bold transition-colors flex flex-col items-center justify-center gap-1 border border-slate-300 dark:border-slate-600 shadow-sm"
          >
            <span className="text-xl">🛒</span>
            <span className="text-xs uppercase tracking-wide">Comprada Fuera</span>
          </button>
        </div>
      </div>

      {/* LISTA DE PIEZAS CON DIFERENCIACIÓN VISUAL ABSOLUTA */}
      {parts.length > 0 && (
        <ul className="mt-4 space-y-3">
          {parts.map((part) => (
            <li 
              key={part.id} 
              className={`flex justify-between items-center p-3 rounded-r-lg shadow-sm text-sm transition-colors border-l-4 ${
                part.isFromStore 
                  ? 'bg-blue-50 dark:bg-blue-900/20 border-blue-500' // Estilo Tiendita: Fondo azul claro, borde azul grueso
                  : 'bg-white dark:bg-slate-700 border-slate-400 dark:border-slate-500' // Estilo Externa: Neutro
              }`}
            >
              <div className="flex items-center gap-3 overflow-hidden">
                <span className="text-xl shrink-0">{part.isFromStore ? '📦' : '🛒'}</span>
                <div className="flex flex-col truncate">
                  <span className={`font-bold truncate ${part.isFromStore ? 'text-blue-900 dark:text-blue-300' : 'text-slate-700 dark:text-slate-200'}`}>
                    {part.name}
                  </span>
                  <span className={`text-[10px] uppercase font-black tracking-wider ${part.isFromStore ? 'text-blue-500 dark:text-blue-400' : 'text-slate-400 dark:text-slate-400'}`}>
                    {part.isFromStore ? 'Stock de la tienda' : 'Refaccionaria externa'}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-3 shrink-0 ml-2">
                <span className={`font-black text-lg ${part.isFromStore ? 'text-blue-700 dark:text-blue-300' : 'text-slate-800 dark:text-white'}`}>
                  ${part.price.toFixed(2)}
                </span>
                <button 
                  onClick={() => handleRemovePart(part.id)} 
                  className="text-red-500 dark:text-red-400 hover:text-red-700 dark:hover:text-red-300 font-bold p-2 text-xl bg-red-50 dark:bg-red-900/20 rounded-md transition-colors"
                >
                  ✕
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}