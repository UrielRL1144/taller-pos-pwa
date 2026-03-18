// src/types.ts
export interface ConfigData {
  ownerHourlyRate: number;
  assistantHourlyRate: number;
  partsMarginMultiplier: number;
}

export interface PartItem {
  id: string; // Un identificador único para poder borrar piezas de la lista
  name: string;
  price: number;
  isFromStore: boolean;
}