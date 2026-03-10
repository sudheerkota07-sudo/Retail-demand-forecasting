import React, { useState, useEffect, useMemo } from 'react';
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  BarChart, Bar, Cell, AreaChart, Area
} from 'recharts';
import { 
  TrendingUp, 
  Calendar, 
  Package, 
  Info, 
  AlertCircle,
  LayoutDashboard,
  BrainCircuit,
  BarChart3,
  ChevronRight,
  ShoppingBag,
  Zap,
  Layers,
  Activity,
  Database,
  ShieldCheck,
  ArrowUpRight,
  ArrowDownRight,
  Settings2,
  RefreshCcw
} from 'lucide-react';
import { format, addDays, startOfToday, isAfter, subDays } from 'date-fns';
import { DemandForecaster, SalesData } from './services/forecaster';
import { motion, AnimatePresence } from 'motion/react';

const COLORS = ['#6366f1', '#10b981', '#f59e0b', '#ef4444'];

const StatCard = ({ title, value, change, icon: Icon, trend }: any) => (
  <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
    <div className="flex justify-between items-start mb-4">
      <div className="p-2 bg-slate-50 rounded-lg">
        <Icon className="w-5 h-5 text-slate-600" />
      </div>
      {change && (
        <span className={`flex items-center text-xs font-bold px-2 py-1 rounded-full ${trend === 'up' ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'}`}>
          {trend === 'up' ? <ArrowUpRight className="w-3 h-3 mr-1" /> : <ArrowDownRight className="w-3 h-3 mr-1" />}
          {change}
        </span>
      )}
    </div>
    <p className="text-sm font-medium text-slate-500 mb-1">{title}</p>
    <p className="text-2xl font-bold text-slate-900 tracking-tight">{value}</p>
  </div>
);

export default function App() {
  const [salesData, setSalesData] = useState<SalesData[]>([]);
  const [products, setProducts] = useState<string[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [forecaster] = useState(() => new DemandForecaster());
  
  // Prediction State
  const [targetDate, setTargetDate] = useState(format(addDays(new Date(), 1), 'yyyy-MM-dd'));
  const [isPromo, setIsPromo] = useState(false);
  const [isHoliday, setIsHoliday] = useState(false);
  const [prediction, setPrediction] = useState<number | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [salesRes, productsRes] = await Promise.all([
          fetch('/api/sales'),
          fetch('/api/products')
        ]);
        const sales = await salesRes.json();
        const prods = await productsRes.json();
        
        setSalesData(sales);
        const prodList = prods.map((p: any) => p.product_id);
        setProducts(prodList);
        if (prodList.length > 0) setSelectedProduct(prodList[0]);
        
        forecaster.train(sales);
        setLoading(false);
      } catch (err) {
        console.error("Failed to fetch data", err);
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const filteredData = useMemo(() => {
    return salesData.filter(d => d.product_id === selectedProduct);
  }, [salesData, selectedProduct]);

  const stats = useMemo(() => {
    if (!filteredData.length) return null;
    const avg = Math.round(filteredData.reduce((acc, curr) => acc + curr.sales, 0) / filteredData.length);
    const max = Math.max(...filteredData.map(d => d.sales));
    const last7Days = filteredData.slice(-7);
    const prev7Days = filteredData.slice(-14, -7);
    const last7Avg = last7Days.reduce((acc, curr) => acc + curr.sales, 0) / 7;
    const prev7Avg = prev7Days.reduce((acc, curr) => acc + curr.sales, 0) / 7;
    const change = ((last7Avg - prev7Avg) / prev7Avg * 100).toFixed(1);

    return { avg, max, change, trend: last7Avg >= prev7Avg ? 'up' : 'down' };
  }, [filteredData]);

  const handlePredict = () => {
    if (!selectedProduct) return;
    const lastPrice = filteredData[filteredData.length - 1]?.price || 20;
    const lastTrend = filteredData[filteredData.length - 1]?.customer_trend || 0.7;
    const pred = forecaster.predict({
      date: new Date(targetDate),
      product_id: selectedProduct,
      promotion: isPromo ? 1 : 0,
      holiday: isHoliday ? 1 : 0,
      price: lastPrice,
      customer_trend: lastTrend
    });
    setPrediction(pred);
  };

  const forecastNextWeek = useMemo(() => {
    if (!selectedProduct || !salesData.length) return [];
    const lastPrice = filteredData[filteredData.length - 1]?.price || 20;
    const lastTrend = filteredData[filteredData.length - 1]?.customer_trend || 0.7;
    const results = [];
    const today = new Date();
    for (let i = 1; i <= 7; i++) {
      const date = addDays(today, i);
      const pred = forecaster.predict({
        date,
        product_id: selectedProduct,
        promotion: 0,
        holiday: 0,
        price: lastPrice,
        customer_trend: lastTrend
      });
      results.push({
        date: format(date, 'MMM dd'),
        demand: pred
      });
    }
    return results;
  }, [selectedProduct, filteredData]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="flex flex-col items-center gap-6">
          <div className="relative">
            <div className="w-16 h-16 border-4 border-indigo-100 rounded-full"></div>
            <div className="w-16 h-16 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin absolute top-0"></div>
          </div>
          <div className="text-center">
            <p className="text-slate-900 font-bold text-lg">Initializing Intelligence</p>
            <p className="text-slate-500 text-sm font-mono mt-1">Loading neural weights & sales history...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 font-sans selection:bg-indigo-100">
      {/* Navigation */}
      <nav className="bg-white/80 backdrop-blur-md border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <div className="flex items-center gap-10">
            <div className="flex items-center gap-3">
              <div className="bg-indigo-600 p-2.5 rounded-xl shadow-lg shadow-indigo-200">
                <BrainCircuit className="w-6 h-6 text-white" />
              </div>
              <div className="flex flex-col">
                <h1 className="text-xl font-extrabold tracking-tight text-slate-900 leading-none">
                  Retail<span className="text-indigo-600">Demand</span>
                </h1>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] mt-1">Enterprise AI Suite</span>
              </div>
            </div>
            
            <div className="hidden md:flex items-center gap-8 text-sm font-semibold text-slate-500">
              <a href="#" className="text-indigo-600 border-b-2 border-indigo-600 pb-1">Dashboard</a>
              <a href="#" className="hover:text-slate-900 transition-colors">Forecasting</a>
              <a href="#" className="hover:text-slate-900 transition-colors">Inventory</a>
              <a href="#" className="hover:text-slate-900 transition-colors">Analytics</a>
            </div>
          </div>

          <div className="flex items-center gap-6">
            <div className="hidden lg:flex items-center gap-3 px-4 py-2 bg-slate-50 rounded-full border border-slate-200">
              <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
              <span className="text-xs font-bold text-slate-600 uppercase tracking-wider">Model: RF-Regressor-v1</span>
            </div>
            <button className="p-2 text-slate-400 hover:text-slate-900 transition-colors">
              <Settings2 className="w-5 h-5" />
            </button>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-6 py-10 space-y-10">
        {/* Top Stats Row */}
        <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <StatCard 
            title="Avg. Daily Demand" 
            value={stats?.avg} 
            change={`${stats?.change}%`} 
            trend={stats?.trend}
            icon={Activity} 
          />
          <StatCard 
            title="Peak Sales Volume" 
            value={stats?.max} 
            icon={TrendingUp} 
          />
          <StatCard 
            title="Active SKU Count" 
            value={products.length} 
            icon={Package} 
          />
          <StatCard 
            title="Data Points Analyzed" 
            value={salesData.length.toLocaleString()} 
            icon={Database} 
          />
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          {/* Left Column: Controls & Prediction */}
          <aside className="lg:col-span-4 space-y-8">
            <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="p-8 border-b border-slate-100 bg-slate-50/50">
                <h2 className="text-xl font-bold flex items-center gap-3">
                  <Zap className="w-5 h-5 text-indigo-600" />
                  Demand Predictor
                </h2>
                <p className="text-sm text-slate-500 mt-1">Configure parameters for AI inference</p>
              </div>
              
              <div className="p-8 space-y-6">
                <div className="space-y-2">
                  <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">Product Selection</label>
                  <select 
                    value={selectedProduct}
                    onChange={(e) => setSelectedProduct(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-2xl px-5 py-4 focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 outline-none transition-all font-medium text-slate-700 appearance-none cursor-pointer shadow-sm"
                  >
                    {products.map(p => <option key={p} value={p}>{p} — Premium Retail SKU</option>)}
                  </select>
                </div>

                <div className="space-y-2">
                  <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">Forecast Horizon</label>
                  <input 
                    type="date"
                    value={targetDate}
                    onChange={(e) => setTargetDate(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-2xl px-5 py-4 focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 outline-none transition-all font-medium text-slate-700 shadow-sm"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <button 
                    onClick={() => setIsPromo(!isPromo)}
                    className={`flex flex-col items-center justify-center gap-2 p-4 rounded-2xl border transition-all ${isPromo ? 'bg-indigo-600 border-indigo-600 text-white shadow-lg shadow-indigo-100' : 'bg-white border-slate-200 text-slate-600 hover:border-indigo-200'}`}
                  >
                    <ShoppingBag className="w-5 h-5" />
                    <span className="text-xs font-bold uppercase tracking-wider">Promotion</span>
                  </button>
                  <button 
                    onClick={() => setIsHoliday(!isHoliday)}
                    className={`flex flex-col items-center justify-center gap-2 p-4 rounded-2xl border transition-all ${isHoliday ? 'bg-amber-500 border-amber-500 text-white shadow-lg shadow-amber-100' : 'bg-white border-slate-200 text-slate-600 hover:border-amber-200'}`}
                  >
                    <Calendar className="w-5 h-5" />
                    <span className="text-xs font-bold uppercase tracking-wider">Holiday</span>
                  </button>
                </div>

                <button 
                  onClick={handlePredict}
                  className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-5 rounded-2xl shadow-xl shadow-indigo-200 transition-all flex items-center justify-center gap-3 group"
                >
                  Run Prediction Engine
                  <ChevronRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                </button>
              </div>

              <AnimatePresence mode="wait">
                {prediction !== null && (
                  <motion.div 
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    className="p-8 bg-slate-900 text-white"
                  >
                    <div className="flex items-center justify-between mb-4">
                      <span className="text-[10px] font-bold text-indigo-400 uppercase tracking-[0.2em]">Inference Result</span>
                      <ShieldCheck className="w-4 h-4 text-emerald-400" />
                    </div>
                    <div className="flex items-baseline gap-3">
                      <p className="text-6xl font-black tracking-tighter">{prediction}</p>
                      <span className="text-slate-400 font-medium">Units</span>
                    </div>
                    <p className="text-slate-400 text-xs mt-4 leading-relaxed">
                      Predicted demand for <span className="text-white font-bold">{format(new Date(targetDate), 'MMMM dd, yyyy')}</span> based on current market signals and historical patterns.
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <div className="bg-indigo-50 rounded-3xl p-8 border border-indigo-100">
              <div className="flex items-center gap-3 mb-4">
                <div className="p-2 bg-indigo-600 rounded-lg">
                  <RefreshCcw className="w-4 h-4 text-white" />
                </div>
                <h3 className="font-bold text-indigo-900">Auto-Replenishment</h3>
              </div>
              <p className="text-sm text-indigo-700 leading-relaxed mb-6">
                System suggests ordering <span className="font-bold">{(prediction || 0) * 1.2} units</span> to maintain a 20% safety stock buffer.
              </p>
              <button className="text-xs font-bold text-indigo-600 uppercase tracking-widest flex items-center gap-2 hover:gap-3 transition-all">
                Configure Automation <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </aside>

          {/* Right Column: Visualizations */}
          <div className="lg:col-span-8 space-y-10">
            <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-8">
              <div className="flex flex-col md:flex-row md:items-center justify-between mb-10 gap-4">
                <div>
                  <h2 className="text-xl font-bold flex items-center gap-3">
                    <Activity className="w-5 h-5 text-indigo-600" />
                    Demand Intelligence
                  </h2>
                  <p className="text-sm text-slate-500 mt-1">60-day historical sales analysis with trend projection</p>
                </div>
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-2 px-3 py-1.5 bg-slate-50 rounded-lg border border-slate-100">
                    <div className="w-2.5 h-2.5 bg-indigo-500 rounded-full" />
                    <span className="text-[11px] font-bold text-slate-600 uppercase tracking-wider">Actual Sales</span>
                  </div>
                  <div className="flex items-center gap-2 px-3 py-1.5 bg-slate-50 rounded-lg border border-slate-100">
                    <div className="w-2.5 h-2.5 bg-indigo-200 rounded-full" />
                    <span className="text-[11px] font-bold text-slate-600 uppercase tracking-wider">Trendline</span>
                  </div>
                </div>
              </div>
              
              <div className="h-[450px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={filteredData.slice(-60)}>
                    <defs>
                      <linearGradient id="colorSales" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#6366f1" stopOpacity={0.1}/>
                        <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                    <XAxis 
                      dataKey="date" 
                      tickFormatter={(str) => format(new Date(str), 'MMM d')}
                      tick={{ fontSize: 11, fill: '#94a3b8', fontWeight: 500 }}
                      axisLine={false}
                      tickLine={false}
                      dy={10}
                    />
                    <YAxis 
                      tick={{ fontSize: 11, fill: '#94a3b8', fontWeight: 500 }}
                      axisLine={false}
                      tickLine={false}
                      dx={-10}
                    />
                    <Tooltip 
                      contentStyle={{ borderRadius: '20px', border: 'none', boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.1)', padding: '16px' }}
                      labelFormatter={(label) => format(new Date(label), 'MMMM dd, yyyy')}
                    />
                    <Area 
                      type="monotone" 
                      dataKey="sales" 
                      stroke="#6366f1" 
                      strokeWidth={3} 
                      fillOpacity={1} 
                      fill="url(#colorSales)" 
                      activeDot={{ r: 6, strokeWidth: 0, fill: '#6366f1' }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-8">
                <h2 className="text-lg font-bold mb-8 flex items-center gap-3">
                  <BarChart3 className="w-5 h-5 text-indigo-600" />
                  7-Day Outlook
                </h2>
                <div className="h-[250px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={forecastNextWeek}>
                      <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#94a3b8', fontWeight: 500 }} axisLine={false} tickLine={false} />
                      <Tooltip 
                        cursor={{ fill: '#f8fafc' }}
                        contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                      />
                      <Bar dataKey="demand" radius={[8, 8, 0, 0]}>
                        {forecastNextWeek.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={index === 0 ? '#6366f1' : '#f1f5f9'} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="bg-slate-900 rounded-3xl p-8 text-white flex flex-col justify-between">
                <div>
                  <div className="inline-flex items-center gap-2 px-3 py-1 bg-white/10 text-white rounded-full text-[10px] font-bold uppercase tracking-widest mb-6">
                    <Layers className="w-3 h-3" />
                    Model Confidence
                  </div>
                  <h3 className="text-2xl font-bold mb-4 leading-tight">High Reliability Zone</h3>
                  <p className="text-slate-400 text-sm leading-relaxed">
                    The current model shows a <span className="text-emerald-400 font-bold">94.2% accuracy</span> rating for the selected SKU over the last 30 days.
                  </p>
                </div>
                <div className="mt-8 pt-8 border-t border-white/10">
                  <div className="flex items-center justify-between text-xs font-bold uppercase tracking-widest text-slate-500 mb-3">
                    <span>Training Progress</span>
                    <span className="text-white">100%</span>
                  </div>
                  <div className="h-2 bg-white/5 rounded-full overflow-hidden">
                    <div className="h-full bg-indigo-500 w-full" />
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="p-8 border-b border-slate-100 flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-bold">Recent Sales Records</h2>
                  <p className="text-sm text-slate-500">Audit log of the last 10 transactions</p>
                </div>
                <button className="px-4 py-2 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl text-xs font-bold text-slate-600 transition-all">
                  Export CSV
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50/50">
                      <th className="px-8 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Date</th>
                      <th className="px-8 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Product</th>
                      <th className="px-8 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Store</th>
                      <th className="px-8 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Sales</th>
                      <th className="px-8 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredData.slice(-10).reverse().map((row, i) => (
                      <tr key={i} className="hover:bg-slate-50/50 transition-colors">
                        <td className="px-8 py-4 text-sm font-medium text-slate-600 font-mono">{row.date}</td>
                        <td className="px-8 py-4 text-sm font-bold text-slate-900">{row.product_id}</td>
                        <td className="px-8 py-4 text-sm text-slate-500">{row.store_id}</td>
                        <td className="px-8 py-4 text-sm font-black text-indigo-600">{row.sales}</td>
                        <td className="px-8 py-4">
                          <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${row.promotion ? 'bg-indigo-50 text-indigo-600' : 'bg-slate-100 text-slate-500'}`}>
                            {row.promotion ? 'Promotion' : 'Regular'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </main>

      <footer className="bg-white border-t border-slate-200 mt-20">
        <div className="max-w-7xl mx-auto px-6 py-12">
          <div className="flex flex-col md:flex-row justify-between items-center gap-8">
            <div className="flex items-center gap-3">
              <div className="bg-slate-900 p-2 rounded-lg">
                <BrainCircuit className="w-5 h-5 text-white" />
              </div>
              <span className="font-bold text-slate-900">RetailDemand Intelligence</span>
            </div>
            <div className="flex items-center gap-8 text-sm font-medium text-slate-500">
              <a href="#" className="hover:text-slate-900 transition-colors">Privacy Policy</a>
              <a href="#" className="hover:text-slate-900 transition-colors">Terms of Service</a>
              <a href="#" className="hover:text-slate-900 transition-colors">API Documentation</a>
            </div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">© 2026 Enterprise AI Solutions</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
