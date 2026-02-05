
import React, { useState, useMemo, useRef, useEffect } from 'react';
import { 
  Wrench, Users, Box, Plus, Search, 
  Trash2, FileText, DollarSign, Sparkles, 
  TrendingUp, Phone, MapPin, ChevronRight, 
  CheckCircle2, LayoutDashboard, Menu, X,
  MessageCircle, Settings, Upload, Image as ImageIcon,
  Edit2, Save, Download, ThumbsUp, Map,
  PieChart as PieIcon, ArrowUpRight, Wallet, AlertTriangle,
  Sun, Moon, Share2, ArrowLeft, UserPlus, PackagePlus,
  Minus, MoreHorizontal, Filter, Hash, Calculator, Database, Camera
} from 'lucide-react';
import { Customer, Insumo, ServiceOrder, OSItem } from './types';
import { INITIAL_INSUMOS, STATUS_COLORS } from './constants';
import { getAIDiagnostic } from './services/geminiService';

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'os' | 'clientes' | 'insumos' | 'settings'>('os');
  const [isDarkMode, setIsDarkMode] = useState(() => localStorage.getItem('repara_theme') === 'dark');
  
  // States do Banco de Dados Local
  const [customers, setCustomers] = useState<Customer[]>(() => {
    const saved = localStorage.getItem('repara_customers');
    return saved ? JSON.parse(saved) : [];
  });
  const [insumos, setInsumos] = useState<Insumo[]>(() => {
    const saved = localStorage.getItem('repara_insumos');
    return saved ? JSON.parse(saved) : INITIAL_INSUMOS;
  });
  const [orders, setOrders] = useState<ServiceOrder[]>(() => {
    const saved = localStorage.getItem('repara_orders');
    return saved ? JSON.parse(saved) : [];
  });
  const [businessName, setBusinessName] = useState(() => localStorage.getItem('repara_biz_name') || 'Repara Fácil Pro');
  const [businessLogo, setBusinessLogo] = useState<string | null>(() => localStorage.getItem('repara_biz_logo'));

  // Modais e UI
  const [showCustomerModal, setShowCustomerModal] = useState(false);
  const [showInsumoModal, setShowInsumoModal] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [editingInsumo, setEditingInsumo] = useState<Insumo | null>(null);
  const [isAiLoading, setIsAiLoading] = useState(false);

  // Busca em Listas
  const [customerListSearch, setCustomerListSearch] = useState('');
  const [insumoListSearch, setInsumoListSearch] = useState('');
  const [osSearch, setOsSearch] = useState('');

  // Autocomplete OS
  const [customerSearchQuery, setCustomerSearchQuery] = useState('');
  const [showCustomerResults, setShowCustomerResults] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const logoInputRef = useRef<HTMLInputElement>(null);

  // Form OS State
  const [isCreatingOS, setIsCreatingOS] = useState(false);
  const [newOS, setNewOS] = useState<Partial<ServiceOrder>>({
    appliance: '', symptoms: '', estimateDescription: '', status: 'Pendente', items: [], laborPrice: 0, customerId: ''
  });

  const [osInsumoSearch, setOsInsumoSearch] = useState('');

  // Efeitos
  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDarkMode);
    localStorage.setItem('repara_theme', isDarkMode ? 'dark' : 'light');
  }, [isDarkMode]);

  useEffect(() => {
    localStorage.setItem('repara_customers', JSON.stringify(customers));
    localStorage.setItem('repara_insumos', JSON.stringify(insumos));
    localStorage.setItem('repara_orders', JSON.stringify(orders));
    localStorage.setItem('repara_biz_name', businessName);
    if (businessLogo) localStorage.setItem('repara_biz_logo', businessLogo);
    else localStorage.removeItem('repara_biz_logo');
  }, [customers, insumos, orders, businessName, businessLogo]);

  // Filtros
  const filteredCustomers = useMemo(() => 
    customers.filter(c => c.name.toLowerCase().includes(customerSearchQuery.toLowerCase()) || (c.phone && c.phone.includes(customerSearchQuery))), 
  [customers, customerSearchQuery]);

  const filteredInsumos = useMemo(() => 
    insumos.filter(i => i.name.toLowerCase().includes(insumoListSearch.toLowerCase())), 
  [insumos, insumoListSearch]);

  const filteredInsumosForOS = useMemo(() => 
    insumos.filter(i => i.name.toLowerCase().includes(osInsumoSearch.toLowerCase())), 
  [insumos, osInsumoSearch]);

  const filteredOrders = useMemo(() => 
    orders.filter(os => {
      const c = customers.find(cust => cust.id === os.customerId);
      const query = (osSearch || '').toLowerCase();
      return os.appliance.toLowerCase().includes(query) || c?.name.toLowerCase().includes(query) || os.id.toLowerCase().includes(query);
    }), 
  [orders, customers, osSearch]);

  // Cálculos
  const currentOSStats = useMemo(() => {
    const items = newOS.items || [];
    const partsCost = items.reduce((sum, item) => sum + (item.insumo.costPrice * item.quantity), 0);
    const partsSale = items.reduce((sum, item) => sum + (item.insumo.salePrice * item.quantity), 0);
    const totalSale = partsSale + (newOS.laborPrice || 0);
    const profit = totalSale - partsCost;
    return { partsCost, partsSale, totalSale, profit };
  }, [newOS]);

  const monthlyStats = useMemo(() => {
    const approved = orders.filter(o => o.status !== 'Pendente');
    const revenue = approved.reduce((sum, o) => sum + (o.laborPrice + o.items.reduce((s, i) => s + (i.insumo.salePrice * i.quantity), 0)), 0);
    const cost = approved.reduce((sum, o) => sum + o.items.reduce((s, i) => s + (i.insumo.costPrice * i.quantity), 0), 0);
    return { revenue, profit: revenue - cost, count: approved.length };
  }, [orders]);

  // Handlers Logo
  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setBusinessLogo(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  // Handlers Backup
  const exportData = () => {
    const data = {
      customers,
      insumos,
      orders,
      businessName,
      businessLogo,
      exportDate: new Date().toISOString()
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `backup_repara_facil_${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const importData = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const json = JSON.parse(event.target?.result as string);
        if (json.customers && json.insumos && json.orders) {
          if (confirm("Isso irá substituir todos os dados atuais. Deseja continuar?")) {
            setCustomers(json.customers);
            setInsumos(json.insumos);
            setOrders(json.orders);
            if (json.businessName) setBusinessName(json.businessName);
            if (json.businessLogo) setBusinessLogo(json.businessLogo);
            alert("Dados restaurados com sucesso!");
          }
        } else {
          alert("Arquivo de backup inválido ou corrompido.");
        }
      } catch (err) {
        alert("Erro ao ler o arquivo de backup.");
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  // Handlers CRUD
  const handleSaveCustomer = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const isEditing = !!editingCustomer;
    const customerData: Customer = {
      id: editingCustomer?.id || Math.random().toString(36).substr(2, 9),
      name: formData.get('name') as string,
      phone: formData.get('phone') as string,
      address: formData.get('address') as string,
      city: formData.get('city') as string,
      cpf: formData.get('cpf') as string,
    };

    if (isEditing) {
      setCustomers(customers.map(c => c.id === editingCustomer.id ? customerData : c));
    } else {
      setCustomers([customerData, ...customers]);
      if (isCreatingOS) {
        setNewOS(prev => ({ ...prev, customerId: customerData.id }));
        setCustomerSearchQuery(customerData.name);
        setShowCustomerResults(false);
      }
    }

    setShowCustomerModal(false);
    setEditingCustomer(null);
  };

  const addItemToOS = (insumo: Insumo) => {
    const items = [...(newOS.items || [])];
    const existing = items.findIndex(it => it.insumo.id === insumo.id);
    if (existing >= 0) items[existing].quantity += 1;
    else items.push({ id: Date.now().toString(), insumo, quantity: 1 });
    setNewOS({ ...newOS, items });
  };

  const handleSaveInsumo = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const isEditing = !!editingInsumo;
    const insumoData: Insumo = {
      id: editingInsumo?.id || Math.random().toString(36).substr(2, 9),
      name: formData.get('name') as string,
      costPrice: Number(formData.get('costPrice')),
      salePrice: Number(formData.get('salePrice')),
      category: formData.get('category') as string || 'Outros',
    };

    if (isEditing) {
      setInsumos(insumos.map(i => i.id === editingInsumo.id ? insumoData : i));
    } else {
      setInsumos([insumoData, ...insumos]);
      if (isCreatingOS) {
        addItemToOS(insumoData);
      }
    }
    
    setShowInsumoModal(false);
    setEditingInsumo(null);
  };

  const handleSaveOS = () => {
    if (!newOS.customerId || !newOS.appliance) return alert("Selecione um cliente e informe o aparelho.");
    const osToSave: ServiceOrder = {
      ...newOS as ServiceOrder,
      id: newOS.id || Math.random().toString(36).substr(2, 6).toUpperCase(),
      createdAt: newOS.createdAt || new Date().toLocaleDateString('pt-BR'),
      items: newOS.items || [],
      laborPrice: newOS.laborPrice || 0,
      status: newOS.status || 'Pendente',
      estimateDescription: newOS.estimateDescription || ''
    };
    if (newOS.id) setOrders(orders.map(o => o.id === newOS.id ? osToSave : o));
    else setOrders([osToSave, ...orders]);
    setIsCreatingOS(false);
    setNewOS({ appliance: '', symptoms: '', estimateDescription: '', status: 'Pendente', items: [], laborPrice: 0, customerId: '' });
  };

  const approveOS = (id: string) => {
    setOrders(orders.map(o => o.id === id ? { ...o, status: 'Aprovada' } : o));
  };

  const updateQty = (id: string, delta: number) => {
    const items = (newOS.items || []).map(it => it.id === id ? { ...it, quantity: Math.max(1, it.quantity + delta) } : it);
    setNewOS({ ...newOS, items });
  };

  const removeItem = (id: string) => {
    setNewOS({ ...newOS, items: (newOS.items || []).filter(it => it.id !== id) });
  };

  const shareWhatsApp = (os: ServiceOrder) => {
    const customer = customers.find(c => c.id === os.customerId);
    if (!customer) return;

    const partsTotal = os.items.reduce((s, i) => s + (i.insumo.salePrice * i.quantity), 0);
    const total = (os.laborPrice + partsTotal).toFixed(2);
    
    const itemsListText = os.items.length > 0 
      ? os.items.map(it => `- ${it.insumo.name} (x${it.quantity}): R$ ${(it.insumo.salePrice * it.quantity).toFixed(2)}`).join('\n')
      : '- Nenhuma peça informada';

    const msg = `*ORÇAMENTO DETALHADO*

*ORDEM DE SERVIÇO:* #${os.id}
*CLIENTE:* ${customer.name}
*APARELHO:* ${os.appliance}

*RELATO DO DEFEITO:*
${os.symptoms || 'Não informado'}

*SERVIÇO A SER EXECUTADO:*
${os.estimateDescription || 'Análise técnica e reparo'}

*LISTA DE PEÇAS:*
${itemsListText}

*MÃO DE OBRA:* R$ ${os.laborPrice.toFixed(2)}
*VALOR TOTAL:* R$ ${total}

*AVISO IMPORTANTE (Art. 1.275 Cód. Civil):*
Informamos que aparelhos não retirados em até 90 DIAS APÓS A NOTIFICAÇÃO DE CONCLUSÃO DO CONSERTO serão considerados abandonados para fins de descarte ou venda para custeio de despesas.`;

    window.open(`https://wa.me/55${customer.phone.replace(/\D/g, '')}?text=${encodeURIComponent(msg)}`, '_blank');
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-slate-50 dark:bg-slate-950 font-['Outfit']">
      
      {/* Modais de Cadastro */}
      {showCustomerModal && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 w-full max-w-lg rounded-[2.5rem] p-8 shadow-2xl scale-in-center overflow-y-auto max-h-[90vh]">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-bold dark:text-white">{editingCustomer ? 'Editar Cliente' : 'Novo Cliente'}</h3>
              <button onClick={() => { setShowCustomerModal(false); setEditingCustomer(null); }} className="p-2 text-slate-400 hover:text-red-500 transition-all"><X /></button>
            </div>
            <form onSubmit={handleSaveCustomer} className="space-y-4">
              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-2">Nome Completo *</label>
                <input name="name" defaultValue={editingCustomer?.name} placeholder="Nome do cliente" required className="w-full p-4 bg-slate-50 dark:bg-slate-800 border-0 rounded-2xl outline-none dark:text-white focus:ring-2 focus:ring-repara-orange transition-all" />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-2">WhatsApp / Celular *</label>
                <input name="phone" defaultValue={editingCustomer?.phone} placeholder="(00) 00000-0000" required className="w-full p-4 bg-slate-50 dark:bg-slate-800 border-0 rounded-2xl outline-none dark:text-white focus:ring-2 focus:ring-repara-orange transition-all" />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-2">CPF (Opcional)</label>
                <input name="cpf" defaultValue={editingCustomer?.cpf} placeholder="000.000.000-00" className="w-full p-4 bg-slate-50 dark:bg-slate-800 border-0 rounded-2xl outline-none dark:text-white focus:ring-2 focus:ring-repara-orange transition-all" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-2">Cidade (Opcional)</label>
                  <input name="city" defaultValue={editingCustomer?.city} placeholder="Sua Cidade" className="w-full p-4 bg-slate-50 dark:bg-slate-800 border-0 rounded-2xl outline-none dark:text-white focus:ring-2 focus:ring-repara-orange transition-all" />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-2">Endereço (Opcional)</label>
                  <input name="address" defaultValue={editingCustomer?.address} placeholder="Rua, Número, Bairro" className="w-full p-4 bg-slate-50 dark:bg-slate-800 border-0 rounded-2xl outline-none dark:text-white focus:ring-2 focus:ring-repara-orange transition-all" />
                </div>
              </div>
              <button type="submit" className="w-full bg-repara-orange text-white py-4 rounded-2xl font-bold active-press shadow-xl shadow-orange-500/30 hover:bg-orange-600 transition-all mt-4">Salvar Dados do Cliente</button>
            </form>
          </div>
        </div>
      )}

      {showInsumoModal && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 w-full max-w-lg rounded-[2.5rem] p-8 shadow-2xl scale-in-center">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-bold dark:text-white">{editingInsumo ? 'Editar Peça' : 'Nova Peça'}</h3>
              <button onClick={() => { setShowInsumoModal(false); setEditingInsumo(null); }} className="p-2 text-slate-400 hover:text-red-500 transition-all"><X /></button>
            </div>
            <form onSubmit={handleSaveInsumo} className="space-y-4">
              <input name="name" defaultValue={editingInsumo?.name} placeholder="Nome da Peça" required className="w-full p-4 bg-slate-50 dark:bg-slate-800 border-0 rounded-2xl outline-none dark:text-white focus:ring-2 focus:ring-repara-orange transition-all" />
              <div className="grid grid-cols-2 gap-4">
                <input name="costPrice" type="number" step="0.01" defaultValue={editingInsumo?.costPrice} placeholder="Custo (R$)" required className="w-full p-4 bg-slate-50 dark:bg-slate-800 border-0 rounded-2xl outline-none dark:text-white focus:ring-2 focus:ring-repara-orange transition-all" />
                <input name="salePrice" type="number" step="0.01" defaultValue={editingInsumo?.salePrice} placeholder="Venda (R$)" required className="w-full p-4 bg-slate-50 dark:bg-slate-800 border-0 rounded-2xl outline-none dark:text-white focus:ring-2 focus:ring-repara-orange transition-all" />
              </div>
              <button type="submit" className="w-full bg-repara-orange text-white py-4 rounded-2xl font-bold active-press shadow-xl shadow-orange-500/30">Salvar no Estoque</button>
            </form>
          </div>
        </div>
      )}

      {/* Sidebar Desktop */}
      <nav className="w-72 bg-repara-navy text-white p-8 flex-col gap-8 fixed inset-y-0 left-0 z-50 hidden lg:flex">
        <div className="flex items-center gap-4">
          <div className="bg-repara-orange p-1 rounded-2xl shadow-xl shadow-orange-500/20 overflow-hidden w-14 h-14 flex items-center justify-center">
            {businessLogo ? (
              <img src={businessLogo} alt="Logo" className="w-full h-full object-cover" />
            ) : (
              <Wrench className="w-7 h-7 text-white" />
            )}
          </div>
          <div>
            <h1 className="font-black text-xl leading-none uppercase tracking-tighter max-w-[140px] truncate">{businessName}</h1>
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">SISTEMA PRO</span>
          </div>
        </div>
        <div className="flex flex-col gap-2">
          <button onClick={() => {setActiveTab('os'); setIsCreatingOS(false);}} className={`flex items-center gap-4 p-4 rounded-2xl transition-all ${activeTab === 'os' ? 'bg-repara-orange shadow-lg' : 'hover:bg-slate-800 text-slate-400'}`}><FileText className="w-5 h-5" /> <span className="font-bold text-sm">Ordens de Serviço</span></button>
          <button onClick={() => setActiveTab('clientes')} className={`flex items-center gap-4 p-4 rounded-2xl transition-all ${activeTab === 'clientes' ? 'bg-repara-orange shadow-lg' : 'hover:bg-slate-800 text-slate-400'}`}><Users className="w-5 h-5" /> <span className="font-bold text-sm">Clientes</span></button>
          <button onClick={() => setActiveTab('insumos')} className={`flex items-center gap-4 p-4 rounded-2xl transition-all ${activeTab === 'insumos' ? 'bg-repara-orange shadow-lg' : 'hover:bg-slate-800 text-slate-400'}`}><Box className="w-5 h-5" /> <span className="font-bold text-sm">Estoque</span></button>
          <button onClick={() => setActiveTab('settings')} className={`flex items-center gap-4 p-4 rounded-2xl transition-all ${activeTab === 'settings' ? 'bg-repara-orange shadow-lg' : 'hover:bg-slate-800 text-slate-400'}`}><Settings className="w-5 h-5" /> <span className="font-bold text-sm">Ajustes</span></button>
        </div>
        <button onClick={() => setIsDarkMode(!isDarkMode)} className="mt-auto flex items-center gap-4 p-4 rounded-2xl bg-slate-800/50 hover:bg-slate-800 transition-all">
          {isDarkMode ? <Sun className="w-5 h-5 text-yellow-400" /> : <Moon className="w-5 h-5 text-blue-400" />}
          <span className="text-sm font-bold uppercase tracking-wider">{isDarkMode ? 'Claro' : 'Escuro'}</span>
        </button>
      </nav>

      {/* Main Container */}
      <main className="flex-1 lg:ml-72 p-4 lg:p-12 pb-24 lg:pb-12 overflow-x-hidden">
        
        {activeTab === 'os' && (
          <div className="max-w-7xl mx-auto space-y-8">
            {!isCreatingOS ? (
              /* Dashboard de Ordens - FORMATO COMPACTO */
              <>
                <div className="grid grid-cols-3 gap-3 sm:gap-6">
                  <div className="bg-white dark:bg-slate-900 p-4 sm:p-6 rounded-[1.5rem] sm:rounded-[2rem] border border-slate-100 dark:border-slate-800 shadow-sm transition-all hover:shadow-md relative overflow-hidden group">
                    <p className="text-[9px] sm:text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-1 truncate">Faturamento</p>
                    <p className="text-sm sm:text-2xl font-black dark:text-white truncate">R$ {monthlyStats.revenue.toFixed(0)}</p>
                    <ArrowUpRight className="hidden sm:block absolute top-4 right-4 w-5 h-5 text-blue-500/10 group-hover:text-blue-500/30 transition-colors" />
                  </div>
                  <div className="bg-white dark:bg-slate-900 p-4 sm:p-6 rounded-[1.5rem] sm:rounded-[2rem] border border-slate-100 dark:border-slate-800 shadow-sm transition-all hover:shadow-md relative overflow-hidden group">
                    <p className="text-[9px] sm:text-[11px] font-bold text-emerald-500 uppercase tracking-widest mb-1 truncate">Lucro</p>
                    <p className="text-sm sm:text-2xl font-black text-emerald-600 truncate">R$ {monthlyStats.profit.toFixed(0)}</p>
                    <Wallet className="hidden sm:block absolute top-4 right-4 w-5 h-5 text-emerald-500/10 group-hover:text-emerald-500/30 transition-colors" />
                  </div>
                  <div className="bg-repara-orange p-4 sm:p-6 rounded-[1.5rem] sm:rounded-[2rem] text-white shadow-lg relative overflow-hidden group">
                    <p className="text-[9px] sm:text-[11px] font-bold text-orange-100 uppercase tracking-widest mb-1 truncate">OS Ativas</p>
                    <p className="text-sm sm:text-2xl font-black truncate">{monthlyStats.count}</p>
                    <CheckCircle2 className="hidden sm:block absolute top-4 right-4 w-5 h-5 text-white/10 group-hover:text-white/30 transition-colors" />
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row justify-between items-center gap-6 bg-white dark:bg-slate-900 p-6 sm:p-8 rounded-[2.5rem] sm:rounded-[3rem] border border-slate-100 dark:border-slate-800 shadow-sm">
                  <h2 className="text-2xl sm:text-3xl font-black dark:text-white uppercase tracking-tight">Atendimentos</h2>
                  <div className="flex gap-4 w-full sm:w-auto">
                    <div className="relative flex-1 sm:w-80">
                      <Search className="w-5 h-5 absolute left-5 top-1/2 -translate-y-1/2 text-slate-400" />
                      <input type="text" placeholder="Buscar OS..." className="w-full pl-14 pr-6 py-4 bg-slate-50 dark:bg-slate-800 border-0 rounded-[2rem] text-sm outline-none dark:text-white transition-all focus:ring-2 focus:ring-repara-orange" value={osSearch} onChange={e => setOsSearch(e.target.value)} />
                    </div>
                    <button onClick={() => { setIsCreatingOS(true); setNewOS({ appliance: '', symptoms: '', estimateDescription: '', status: 'Pendente', items: [], laborPrice: 0, customerId: '' }); setCustomerSearchQuery(''); }} className="bg-repara-orange text-white px-6 sm:px-8 py-4 rounded-[2rem] font-black text-xs sm:text-sm uppercase flex items-center gap-2 active-press shadow-xl shadow-orange-500/40 hover:bg-orange-600 transition-all">
                      <Plus className="w-5 h-5 sm:w-6 sm:h-6" /> Nova OS
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 sm:gap-8">
                  {filteredOrders.map(os => (
                    <div key={os.id} className="bg-white dark:bg-slate-900 p-6 sm:p-8 rounded-[2.5rem] sm:rounded-[3rem] border border-slate-100 dark:border-slate-800 shadow-sm hover:shadow-2xl transition-all group flex flex-col">
                      <div className="flex justify-between items-start mb-6">
                        <span className={`text-[9px] sm:text-[10px] font-black px-4 py-2 rounded-full uppercase tracking-widest ${STATUS_COLORS[os.status]}`}>{os.status}</span>
                        <span className="text-[10px] sm:text-[11px] font-bold text-slate-300 dark:text-slate-600">#{os.id}</span>
                      </div>
                      <h3 className="text-xl sm:text-2xl font-black text-slate-800 dark:text-white mb-2 group-hover:text-repara-orange transition-colors">{os.appliance}</h3>
                      <p className="text-sm text-slate-500 font-bold mb-8 flex items-center gap-2"><Users className="w-4 h-4 text-repara-orange" /> {customers.find(c => c.id === os.customerId)?.name || 'Cliente Indisponível'}</p>
                      
                      <div className="mt-auto pt-6 border-t border-slate-50 dark:border-slate-800">
                        {os.status === 'Pendente' && (
                          <button 
                            onClick={() => approveOS(os.id)} 
                            className="w-full mb-3 p-4 bg-emerald-500 text-white rounded-2xl font-black text-xs uppercase shadow-lg shadow-emerald-500/20 hover:bg-emerald-600 transition-all active-press flex items-center justify-center gap-2"
                          >
                            <CheckCircle2 className="w-5 h-5" /> Aprovar Orçamento
                          </button>
                        )}
                        
                        <div className="grid grid-cols-2 gap-3">
                          <button onClick={() => { setNewOS(os); setIsCreatingOS(true); setCustomerSearchQuery(customers.find(c => c.id === os.customerId)?.name || ''); }} className="p-3 sm:p-4 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-2xl font-black text-[10px] uppercase hover:bg-slate-200 dark:hover:bg-slate-700 transition-all">Editar</button>
                          <button onClick={() => shareWhatsApp(os)} className="p-3 sm:p-4 bg-green-500 text-white rounded-2xl flex items-center justify-center gap-2 font-black text-[10px] uppercase shadow-lg shadow-green-500/20 hover:bg-green-600 transition-all active-press"><MessageCircle className="w-4 h-4" /> WhatsApp</button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              /* Formulário de Orçamento */
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
                <div className="lg:col-span-8 space-y-8">
                  <div className="flex items-center gap-5">
                    <button onClick={() => setIsCreatingOS(false)} className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl text-slate-400 hover:text-repara-orange active-press shadow-sm transition-all"><ArrowLeft className="w-6 h-6" /></button>
                    <h2 className="text-3xl font-black dark:text-white uppercase tracking-tight">{newOS.id ? `Editar OS #${newOS.id}` : 'Novo Orçamento'}</h2>
                  </div>

                  <div className="bg-white dark:bg-slate-900 p-8 sm:p-10 rounded-[3rem] sm:rounded-[3.5rem] border border-slate-100 dark:border-slate-800 shadow-sm space-y-8">
                    <div className="relative" ref={dropdownRef}>
                      <label className="text-[11px] font-black text-slate-400 uppercase tracking-widest ml-2 mb-3 block">Cliente</label>
                      <div className="relative">
                        <Users className="w-5 h-5 absolute left-5 top-1/2 -translate-y-1/2 text-repara-orange" />
                        <input 
                          type="text" 
                          placeholder="Buscar cliente..." 
                          className="w-full pl-14 pr-6 py-5 bg-slate-50 dark:bg-slate-800 border-0 rounded-[2rem] outline-none dark:text-white font-bold transition-all focus:ring-2 focus:ring-repara-orange"
                          value={customerSearchQuery}
                          onFocus={() => setShowCustomerResults(true)}
                          onChange={e => { setCustomerSearchQuery(e.target.value); setShowCustomerResults(true); }}
                        />
                      </div>
                      {showCustomerResults && (
                        <div className="absolute z-[110] top-full left-0 right-0 mt-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-[2.5rem] shadow-2xl max-h-60 overflow-y-auto p-3 transition-all animate-in fade-in slide-in-from-top-4">
                          <button 
                            onClick={() => { setEditingCustomer(null); setShowCustomerModal(true); setShowCustomerResults(false); }} 
                            className="w-full p-4 text-left hover:bg-slate-50 dark:hover:bg-slate-800 rounded-2xl flex items-center gap-3 group transition-all mb-2 border-b border-slate-100 dark:border-slate-800"
                          >
                            <div className="p-2 bg-repara-orange/10 rounded-lg text-repara-orange group-hover:bg-repara-orange group-hover:text-white transition-all">
                              <Plus className="w-4 h-4" />
                            </div>
                            <span className="font-black text-[10px] uppercase tracking-widest text-repara-orange">Cadastrar Novo Cliente</span>
                          </button>
                          {filteredCustomers.length > 0 ? filteredCustomers.map(c => (
                            <button key={c.id} onClick={() => { setNewOS({ ...newOS, customerId: c.id }); setCustomerSearchQuery(c.name); setShowCustomerResults(false); }} className="w-full p-4 text-left hover:bg-slate-50 dark:hover:bg-slate-800 rounded-2xl flex justify-between items-center group transition-all">
                              <span className="font-bold dark:text-white group-hover:text-repara-orange">{c.name}</span>
                              <Phone className="w-4 h-4 text-slate-300" />
                            </button>
                          )) : (
                            <div className="p-4 text-center text-slate-400 text-xs italic">Nenhum cliente encontrado</div>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                      <div className="space-y-1">
                        <label className="text-[11px] font-black text-slate-400 uppercase tracking-widest ml-2 block">Aparelho</label>
                        <input type="text" placeholder="Ex: Lavadora LG 11kg" className="w-full p-5 bg-slate-50 dark:bg-slate-800 border-0 rounded-[2rem] outline-none dark:text-white font-bold focus:ring-2 focus:ring-repara-orange transition-all" value={newOS.appliance} onChange={e => setNewOS({...newOS, appliance: e.target.value})} />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[11px] font-black text-slate-400 uppercase tracking-widest ml-2 block">Mão de Obra (R$)</label>
                        <input type="number" placeholder="0.00" className="w-full p-5 bg-slate-50 dark:bg-slate-800 border-0 rounded-[2rem] outline-none dark:text-white font-black text-xl focus:ring-2 focus:ring-repara-orange transition-all" value={newOS.laborPrice} onChange={e => setNewOS({...newOS, laborPrice: Number(e.target.value)})} />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                      <div className="space-y-1">
                        <label className="text-[11px] font-black text-slate-400 uppercase tracking-widest ml-2 block">Defeito Relatado</label>
                        <textarea placeholder="Relato do cliente..." className="w-full p-6 bg-slate-50 dark:bg-slate-800 border-0 rounded-[2.5rem] outline-none dark:text-white h-32 resize-none focus:ring-2 focus:ring-repara-orange transition-all" value={newOS.symptoms} onChange={e => setNewOS({...newOS, symptoms: e.target.value})} />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[11px] font-black text-slate-400 uppercase tracking-widest ml-2 block">Serviço Realizado / Descrição</label>
                        <textarea placeholder="O que será feito..." className="w-full p-6 bg-slate-50 dark:bg-slate-800 border-0 rounded-[2.5rem] outline-none dark:text-white h-32 resize-none focus:ring-2 focus:ring-repara-orange transition-all" value={newOS.estimateDescription} onChange={e => setNewOS({...newOS, estimateDescription: e.target.value})} />
                      </div>
                    </div>

                    <div className="space-y-6 p-6 sm:p-8 bg-slate-50 dark:bg-slate-800/30 rounded-[2.5rem] sm:rounded-[3rem] border border-slate-100 dark:border-slate-800">
                      <div className="flex justify-between items-center gap-4 flex-col sm:flex-row">
                        <h3 className="font-black dark:text-white uppercase tracking-tighter text-lg flex items-center gap-2"><Box className="w-5 h-5 text-repara-orange" /> Peças</h3>
                        <div className="relative w-full sm:w-64">
                          <Search className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                          <input type="text" placeholder="Estoque..." className="w-full pl-11 pr-4 py-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl text-xs outline-none focus:ring-1 focus:ring-repara-orange transition-all" value={osInsumoSearch} onChange={e => setOsInsumoSearch(e.target.value)} />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-h-56 overflow-y-auto pr-2 custom-scrollbar">
                        <button 
                          onClick={() => { setEditingInsumo(null); setShowInsumoModal(true); }} 
                          className="bg-repara-orange/5 dark:bg-repara-orange/10 p-4 rounded-2xl border-2 border-dashed border-repara-orange/30 hover:border-repara-orange text-left transition-all active-press group flex flex-col justify-center items-center gap-2"
                        >
                          <Plus className="w-5 h-5 text-repara-orange" />
                          <p className="font-black text-[10px] uppercase tracking-tighter text-repara-orange text-center">Cadastrar Nova Peça</p>
                        </button>
                        {filteredInsumosForOS.map(i => (
                          <button key={i.id} onClick={() => addItemToOS(i)} className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 hover:border-repara-orange text-left transition-all active-press group">
                            <p className="font-black text-[10px] uppercase truncate dark:text-white group-hover:text-repara-orange transition-colors">{i.name}</p>
                            <p className="text-repara-orange font-black text-sm">R$ {i.salePrice.toFixed(2)}</p>
                          </button>
                        ))}
                      </div>

                      <div className="space-y-3 pt-6 border-t dark:border-slate-800">
                        {newOS.items?.map(item => (
                          <div key={item.id} className="flex justify-between items-center bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm animate-in fade-in slide-in-from-right-4">
                            <div className="flex-1">
                              <p className="font-black dark:text-white text-xs uppercase truncate">{item.insumo.name}</p>
                              <p className="text-[9px] text-slate-400 font-bold">R$ {item.insumo.salePrice.toFixed(2)}</p>
                            </div>
                            <div className="flex items-center gap-4">
                              <div className="flex items-center bg-slate-50 dark:bg-slate-800 rounded-xl p-1 border dark:border-slate-700">
                                <button onClick={() => updateQty(item.id, -1)} className="p-2 text-slate-400 hover:text-repara-orange"><Minus className="w-3 h-3" /></button>
                                <span className="w-8 text-center font-black dark:text-white text-sm">{item.quantity}</span>
                                <button onClick={() => updateQty(item.id, 1)} className="p-2 text-slate-400 hover:text-repara-orange"><Plus className="w-3 h-3" /></button>
                              </div>
                              <button onClick={() => removeItem(item.id)} className="p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/10 rounded-xl transition-all active-press"><Trash2 className="w-4 h-4" /></button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="pt-4">
                       <button onClick={handleSaveOS} className="w-full bg-repara-orange text-white py-5 rounded-[2.5rem] font-black text-xl sm:text-2xl uppercase tracking-tighter shadow-2xl shadow-orange-500/30 active-press hover:bg-orange-600 transition-all flex items-center justify-center gap-4">
                         <Save className="w-7 h-7 sm:w-8 sm:h-8" /> Salvar Orçamento
                       </button>
                    </div>
                  </div>
                </div>

                <div className="lg:col-span-4 lg:sticky lg:top-12 space-y-8">
                  <div className="bg-repara-navy p-10 rounded-[3.5rem] text-white shadow-2xl space-y-10 relative overflow-hidden group">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-repara-orange/10 rounded-full -mr-16 -mt-16 group-hover:scale-150 transition-transform duration-700"></div>
                    <div className="relative">
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Total Estimado</p>
                      <h3 className="text-5xl font-black text-repara-orange tracking-tighter leading-none">R$ {currentOSStats.totalSale.toFixed(2)}</h3>
                    </div>
                    <div className="space-y-6 pt-10 border-t border-white/5 relative">
                      <div className="flex justify-between items-center text-sm font-bold">
                        <span className="text-slate-400 uppercase tracking-widest text-[10px]">Peças</span>
                        <span>R$ {currentOSStats.partsSale.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between items-center text-sm font-bold">
                        <span className="text-slate-400 uppercase tracking-widest text-[10px]">Mão de Obra</span>
                        <span>R$ {newOS.laborPrice?.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between items-center p-6 bg-emerald-500/10 rounded-[2.5rem] border border-emerald-500/20 mt-10">
                        <div>
                          <p className="text-[10px] font-black text-emerald-500 uppercase tracking-widest mb-1">Lucro</p>
                          <p className="text-2xl font-black text-emerald-500">R$ {currentOSStats.profit.toFixed(2)}</p>
                        </div>
                        <TrendingUp className="w-6 h-6 text-emerald-500" />
                      </div>
                    </div>
                    <div className="relative pt-6">
                      <button onClick={() => shareWhatsApp(newOS as ServiceOrder)} className="w-full flex items-center justify-center gap-3 p-5 bg-white/5 hover:bg-white/10 rounded-[2rem] transition-all font-black text-[10px] uppercase tracking-widest border border-white/5 active-press">
                         <Share2 className="w-5 h-5 text-repara-orange" /> Compartilhar
                      </button>
                    </div>
                  </div>

                  <div className="bg-white dark:bg-slate-900 p-8 rounded-[3rem] border border-slate-100 dark:border-slate-800 shadow-sm text-center space-y-4">
                    <button 
                      onClick={async () => {
                        setIsAiLoading(true);
                        const res = await getAIDiagnostic(newOS, customers.find(c => c.id === newOS.customerId));
                        if(res) alert(`IA: ${res.diagnosticSuggestion}`);
                        setIsAiLoading(false);
                      }}
                      disabled={isAiLoading}
                      className="w-full bg-blue-600/10 text-blue-600 p-6 rounded-[2.5rem] font-black uppercase text-xs tracking-widest flex flex-col items-center gap-2 hover:bg-blue-600 hover:text-white transition-all active-press border border-blue-600/20"
                    >
                      <Sparkles className={`w-5 h-5 ${isAiLoading ? 'animate-spin' : ''}`} />
                      {isAiLoading ? 'Analisando...' : 'Diagnóstico IA'}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Aba Clientes */}
        {activeTab === 'clientes' && (
          <div className="max-w-6xl mx-auto space-y-8">
            <div className="flex flex-col sm:flex-row justify-between items-center gap-6 bg-white dark:bg-slate-900 p-10 rounded-[3.5rem] border border-slate-100 dark:border-slate-800 shadow-sm transition-all">
              <div className="space-y-1">
                <h2 className="text-3xl font-black dark:text-white uppercase tracking-tight">Clientes</h2>
                <p className="text-sm text-slate-500 font-medium">Controle total da base de contatos e endereços.</p>
              </div>
              <button onClick={() => { setEditingCustomer(null); setShowCustomerModal(true); }} className="bg-repara-orange text-white px-8 py-4 rounded-[2rem] font-black text-sm uppercase flex items-center gap-2 active-press shadow-xl shadow-orange-500/40 hover:bg-orange-600 transition-all">
                <UserPlus className="w-6 h-6" /> Novo Cliente
              </button>
            </div>
            <div className="bg-white dark:bg-slate-900 p-6 rounded-[2.5rem] border border-slate-100 dark:border-slate-800 shadow-sm">
              <div className="relative mb-6">
                <Search className="w-5 h-5 absolute left-5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input type="text" placeholder="Nome ou contato..." className="w-full pl-14 pr-6 py-4 bg-slate-50 dark:bg-slate-800 border-0 rounded-2xl text-sm outline-none dark:text-white transition-all focus:ring-2 focus:ring-repara-orange" value={customerListSearch} onChange={e => setCustomerListSearch(e.target.value)} />
              </div>
              <div className="space-y-2">
                {filteredCustomers.length === 0 ? (
                  <div className="p-20 text-center text-slate-400 italic">Nenhum cliente cadastrado ainda.</div>
                ) : filteredCustomers.map(c => (
                  <div key={c.id} className="grid grid-cols-1 sm:grid-cols-12 items-center px-6 py-4 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-2xl transition-all group border-b sm:border-0 dark:border-slate-800">
                    <div className="col-span-4 font-black text-slate-800 dark:text-white group-hover:text-repara-orange transition-colors uppercase tracking-tight">
                      {c.name}
                      {c.cpf && <span className="block text-[9px] font-bold text-slate-400">CPF: {c.cpf}</span>}
                    </div>
                    <div className="col-span-4 text-sm font-bold text-slate-500 flex items-center gap-2">
                      <Phone className="w-3.5 h-3.5 text-repara-orange" /> {c.phone}
                    </div>
                    <div className="col-span-2 text-sm font-bold text-slate-500 truncate">
                      <div className="flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-slate-300" />
                        <span className="truncate">{c.address || c.city || '---'}</span>
                      </div>
                    </div>
                    <div className="col-span-2 flex justify-end gap-3">
                      <button onClick={() => { setEditingCustomer(c); setShowCustomerModal(true); }} className="p-3 bg-slate-100 dark:bg-slate-800 rounded-xl text-slate-400 hover:text-repara-orange transition-all"><Edit2 className="w-4 h-4" /></button>
                      <button onClick={() => { if(confirm("Remover este cliente?")) setCustomers(customers.filter(cust => cust.id !== c.id)); }} className="p-3 bg-slate-100 dark:bg-slate-800 rounded-xl text-slate-400 hover:text-red-500 transition-all"><Trash2 className="w-4 h-4" /></button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Aba Estoque */}
        {activeTab === 'insumos' && (
          <div className="max-w-6xl mx-auto space-y-8">
            <div className="flex flex-col sm:flex-row justify-between items-center gap-6 bg-white dark:bg-slate-900 p-10 rounded-[3.5rem] border border-slate-100 dark:border-slate-800 shadow-sm">
              <div className="space-y-1">
                <h2 className="text-3xl font-black dark:text-white uppercase tracking-tight">Estoque</h2>
                <p className="text-sm text-slate-500 font-medium">Gestão de peças e margens.</p>
              </div>
              <button onClick={() => { setEditingInsumo(null); setShowInsumoModal(true); }} className="bg-repara-orange text-white px-8 py-4 rounded-[2rem] font-black text-sm uppercase flex items-center gap-2 active-press shadow-xl shadow-orange-500/40 hover:bg-orange-600 transition-all">
                <PackagePlus className="w-6 h-6" /> Adicionar
              </button>
            </div>
            <div className="bg-white dark:bg-slate-900 p-6 rounded-[2.5rem] border border-slate-100 dark:border-slate-800 shadow-sm">
              <div className="relative mb-6">
                <Search className="w-5 h-5 absolute left-5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input 
                  type="text" 
                  placeholder="Pesquisar peça no estoque..." 
                  className="w-full pl-14 pr-6 py-4 bg-slate-50 dark:bg-slate-800 border-0 rounded-2xl text-sm outline-none dark:text-white transition-all focus:ring-2 focus:ring-repara-orange" 
                  value={insumoListSearch} 
                  onChange={e => setInsumoListSearch(e.target.value)} 
                />
              </div>
              <div className="space-y-2">
                {filteredInsumos.length === 0 ? (
                  <div className="p-20 text-center text-slate-400 italic font-medium">Nenhum item encontrado no estoque.</div>
                ) : filteredInsumos.map(i => (
                  <div key={i.id} className="grid grid-cols-1 sm:grid-cols-12 items-center px-6 py-4 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-2xl transition-all group border-b sm:border-0 dark:border-slate-800">
                    <div className="col-span-5 flex items-center gap-4">
                      <div className="w-10 h-10 bg-slate-100 dark:bg-slate-800 rounded-xl flex items-center justify-center text-repara-orange group-hover:bg-repara-orange group-hover:text-white transition-all"><Box className="w-5 h-5" /></div>
                      <p className="font-black dark:text-white uppercase text-sm truncate">{i.name}</p>
                    </div>
                    <div className="col-span-4 text-sm font-black dark:text-white text-right sm:text-center">R$ {i.salePrice.toFixed(2)}</div>
                    <div className="col-span-3 flex justify-end gap-3">
                      <button onClick={() => { setEditingInsumo(i); setShowInsumoModal(true); }} className="p-3 bg-slate-100 dark:bg-slate-800 rounded-xl text-slate-400 hover:text-repara-orange transition-all"><Edit2 className="w-4 h-4" /></button>
                      <button onClick={() => { if(confirm("Excluir esta peça?")) setInsumos(insumos.filter(ins => ins.id !== i.id)); }} className="p-3 bg-slate-100 dark:bg-slate-800 rounded-xl text-slate-400 hover:text-red-500 transition-all"><Trash2 className="w-4 h-4" /></button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'settings' && (
          <div className="max-w-2xl mx-auto space-y-10 pb-12">
            <h2 className="text-3xl font-black dark:text-white uppercase tracking-tight">Ajustes</h2>
            
            <div className="bg-white dark:bg-slate-900 p-10 rounded-[3.5rem] border border-slate-100 dark:border-slate-800 shadow-sm space-y-10">
               <div className="space-y-4">
                  <label className="text-[11px] font-black text-slate-400 uppercase tracking-widest block ml-2">Marca / Empresa</label>
                  <input type="text" value={businessName} onChange={e => setBusinessName(e.target.value)} className="w-full p-6 bg-slate-50 dark:bg-slate-800 border-0 rounded-[2rem] outline-none dark:text-white font-black text-3xl tracking-tighter focus:ring-2 focus:ring-repara-orange" />
               </div>

               <div className="space-y-4">
                  <label className="text-[11px] font-black text-slate-400 uppercase tracking-widest block ml-2">Logo da Empresa</label>
                  <div className="flex items-center gap-6 flex-col sm:flex-row">
                    <div className="w-32 h-32 bg-slate-100 dark:bg-slate-800 rounded-[2.5rem] flex items-center justify-center overflow-hidden border-2 border-dashed border-slate-300 dark:border-slate-700">
                      {businessLogo ? (
                        <img src={businessLogo} alt="Preview" className="w-full h-full object-cover" />
                      ) : (
                        <Camera className="w-8 h-8 text-slate-300" />
                      )}
                    </div>
                    <div className="space-y-3 flex-1">
                      <button onClick={() => logoInputRef.current?.click()} className="bg-repara-orange/10 text-repara-orange px-6 py-3 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-repara-orange hover:text-white transition-all active-press border border-repara-orange/20 flex items-center gap-2">
                        <Upload className="w-4 h-4" /> Escolher Imagem
                      </button>
                      <input type="file" ref={logoInputRef} onChange={handleLogoUpload} accept="image/*" className="hidden" />
                      <p className="text-[10px] text-slate-500 font-bold uppercase">Recomendado: 512x512px (PNG ou JPG)</p>
                      {businessLogo && (
                        <button onClick={() => setBusinessLogo(null)} className="text-red-500 font-black text-[10px] uppercase hover:underline">Remover Logo</button>
                      )}
                    </div>
                  </div>
               </div>
            </div>

            <div className="bg-white dark:bg-slate-900 p-10 rounded-[3.5rem] border border-slate-100 dark:border-slate-800 shadow-sm space-y-8">
               <div className="space-y-2">
                  <h3 className="text-lg font-black dark:text-white uppercase tracking-tight flex items-center gap-2">
                    <Database className="w-5 h-5 text-repara-orange" /> Segurança e Backup
                  </h3>
                  <p className="text-xs text-slate-500 font-medium">Salve seus dados em um arquivo local para restaurar em caso de troca de aparelho ou limpeza do navegador.</p>
               </div>
               
               <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <button 
                    onClick={exportData}
                    className="flex items-center justify-center gap-3 p-5 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-3xl transition-all font-bold text-xs uppercase tracking-widest text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 active-press"
                  >
                    <Download className="w-5 h-5 text-repara-orange" /> Exportar Backup
                  </button>
                  
                  <button 
                    onClick={() => fileInputRef.current?.click()}
                    className="flex items-center justify-center gap-3 p-5 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-3xl transition-all font-bold text-xs uppercase tracking-widest text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 active-press"
                  >
                    <Upload className="w-5 h-5 text-repara-orange" /> Importar Backup
                  </button>
                  <input 
                    type="file" 
                    ref={fileInputRef} 
                    onChange={importData} 
                    accept=".json" 
                    className="hidden" 
                  />
               </div>
            </div>
          </div>
        )}
      </main>

      {/* Navegação Mobile */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 bg-white dark:bg-slate-900 border-t dark:border-slate-800 p-4 sm:p-5 flex justify-around z-[150] shadow-[0_-15px_40px_rgba(0,0,0,0.1)] rounded-t-[3rem]">
        <button onClick={() => {setActiveTab('os'); setIsCreatingOS(false);}} className={`p-4 rounded-3xl transition-all ${activeTab === 'os' ? 'text-repara-orange bg-repara-orange/10 scale-110' : 'text-slate-400'}`}><FileText className="w-7 h-7" /></button>
        <button onClick={() => setActiveTab('clientes')} className={`p-4 rounded-3xl transition-all ${activeTab === 'clientes' ? 'text-repara-orange bg-repara-orange/10 scale-110' : 'text-slate-400'}`}><Users className="w-7 h-7" /></button>
        <button onClick={() => setActiveTab('insumos')} className={`p-4 rounded-3xl transition-all ${activeTab === 'insumos' ? 'text-repara-orange bg-repara-orange/10 scale-110' : 'text-slate-400'}`}><Box className="w-7 h-7" /></button>
        <button onClick={() => setActiveTab('settings')} className={`p-4 rounded-3xl transition-all ${activeTab === 'settings' ? 'text-repara-orange bg-repara-orange/10 scale-110' : 'text-slate-400'}`}><Settings className="w-7 h-7" /></button>
      </nav>
    </div>
  );
};

export default App;
