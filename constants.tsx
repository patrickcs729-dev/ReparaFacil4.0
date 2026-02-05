
import { Insumo } from './types';

export const INITIAL_INSUMOS: Insumo[] = [
  { id: '1', name: 'Capacitor de Partida 35uF', costPrice: 15.00, salePrice: 45.00, category: 'Lavanderia' },
  { id: '2', name: 'Termostato Geladeira', costPrice: 28.00, salePrice: 85.00, category: 'Cozinha' },
  { id: '3', name: 'Placa Interface Brastemp', costPrice: 120.00, salePrice: 280.00, category: 'Lavanderia' },
  { id: '4', name: 'Resistência Forno Elétrico', costPrice: 45.00, salePrice: 110.00, category: 'Cozinha' },
  { id: '5', name: 'Gás R134a (Carga)', costPrice: 40.00, salePrice: 180.00, category: 'Climatização' },
];

export const STATUS_COLORS: Record<string, string> = {
  Pendente: 'bg-yellow-100 text-yellow-700',
  Aprovada: 'bg-emerald-100 text-emerald-700 border border-emerald-200',
  'Em Reparo': 'bg-blue-100 text-blue-700',
  Concluído: 'bg-green-100 text-green-700',
  Entregue: 'bg-slate-100 text-slate-700',
};

export const CATEGORY_COLORS: Record<string, string> = {
  Lavanderia: '#3b82f6',
  Cozinha: '#ef4444',
  Climatização: '#10b981',
  Outros: '#94a3b8',
};
