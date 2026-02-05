
export interface Customer {
  id: string;
  name: string;
  phone: string;
  address: string;
  city?: string;
  cpf?: string;
}

export interface Insumo {
  id: string;
  name: string;
  costPrice: number;
  salePrice: number;
  category: string;
}

export interface OSItem {
  id: string;
  insumo: Insumo;
  quantity: number;
}

export interface ServiceOrder {
  id: string;
  customerId: string;
  appliance: string;
  symptoms: string;
  estimateDescription: string; // Novo campo
  diagnostic: string;
  items: OSItem[];
  laborPrice: number;
  status: 'Pendente' | 'Aprovada' | 'Em Reparo' | 'Concluído' | 'Entregue';
  createdAt: string;
}

export interface AIAnalysis {
  diagnosticSuggestion: string;
  technicalTips: string[];
  estimatedProfit: number;
  marketPriceComparison: string;
}
