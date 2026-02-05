
import React from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';
// Fixed: Changed BudgetItem to OSItem as BudgetItem was not defined in types.ts
import { OSItem } from '../types';
import { CATEGORY_COLORS } from '../constants';

interface SummaryChartProps {
  items: OSItem[];
}

const SummaryChart: React.FC<SummaryChartProps> = ({ items }) => {
  // Fixed: Updated mapping logic to use OSItem and Insumo properties
  const data = items.reduce((acc: { name: string; value: number }[], item) => {
    const categoryName = item.insumo.category || 'Outros';
    const existing = acc.find(d => d.name === categoryName);
    const value = item.insumo.salePrice * item.quantity;
    if (existing) {
      existing.value += value;
    } else {
      acc.push({ name: categoryName, value });
    }
    return acc;
  }, []);

  if (data.length === 0) {
    return (
      <div className="h-64 flex items-center justify-center bg-white rounded-xl border border-slate-200 text-slate-400">
        Adicione itens para ver o gráfico
      </div>
    );
  }

  return (
    <div className="h-64 w-full bg-white p-4 rounded-xl border border-slate-200">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            cx="50%"
            cy="50%"
            innerRadius={60}
            outerRadius={80}
            paddingAngle={5}
            dataKey="value"
          >
            {data.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={CATEGORY_COLORS[entry.name] || '#cbd5e1'} />
            ))}
          </Pie>
          <Tooltip 
            formatter={(value: number) => `R$ ${value.toLocaleString('pt-BR')}`}
            contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
          />
          <Legend verticalAlign="bottom" height={36}/>
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
};

export default SummaryChart;
