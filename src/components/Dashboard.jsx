import React, { useEffect, useState } from 'react';
import { api } from '../api';
import { Package, Users, ShoppingCart, AlertTriangle, RefreshCw } from 'lucide-react';

export default function Dashboard({ setActiveTab }) {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchSummary = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await api.getDashboardSummary();
      setSummary(data);
    } catch (err) {
      setError(err.message || 'Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSummary();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 text-red-700 p-4 rounded-xl border border-red-200 flex items-center justify-between">
        <span>{error}</span>
        <button onClick={fetchSummary} className="flex items-center gap-1 bg-white px-3 py-1.5 rounded-lg border border-red-300 text-sm font-semibold shadow-sm hover:bg-red-50">
          <RefreshCw className="h-4 w-4" /> Retry
        </button>
      </div>
    );
  }

  const stats = [
    { name: 'Total Products', value: summary?.total_products || 0, icon: Package, color: 'bg-blue-500', tab: 'products' },
    { name: 'Total Customers', value: summary?.total_customers || 0, icon: Users, color: 'bg-emerald-500', tab: 'customers' },
    { name: 'Total Orders', value: summary?.total_orders || 0, icon: ShoppingCart, color: 'bg-indigo-500', tab: 'orders' },
  ];

  return (
    <div className="space-y-8 animate-fade-in">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">Dashboard Overview</h1>
          <p className="text-slate-500 mt-1">Real-time statistics and stock alerts.</p>
        </div>
        <button onClick={fetchSummary} className="p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-full transition-colors">
          <RefreshCw className="h-5 w-5" />
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div 
              key={stat.name} 
              onClick={() => setActiveTab(stat.tab)}
              className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition-all duration-200 cursor-pointer flex items-center gap-5 group"
            >
              <div className={`${stat.color} p-4 rounded-xl text-white shadow-inner group-hover:scale-110 transition-transform`}>
                <Icon className="h-6 w-6" />
              </div>
              <div>
                <p className="text-sm font-medium text-slate-500">{stat.name}</p>
                <h3 className="text-3xl font-bold text-slate-800 mt-1">{stat.value}</h3>
              </div>
            </div>
          );
        })}
      </div>

      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-amber-500" />
            <h2 className="text-lg font-bold text-slate-800">Critical Stock Alerts</h2>
          </div>
          <span className="bg-amber-100 text-amber-800 text-xs px-2.5 py-1 rounded-full font-bold">
            {summary?.low_stock_products?.length || 0} Products Low
          </span>
        </div>
        <div className="divide-y divide-slate-100">
          {summary?.low_stock_products && summary.low_stock_products.length > 0 ? (
            summary.low_stock_products.map((product) => (
              <div key={product.id} className="p-6 flex flex-col sm:flex-row justify-between sm:items-center gap-4 hover:bg-slate-50/40 transition-colors">
                <div>
                  <h4 className="font-semibold text-slate-800">{product.name}</h4>
                  <p className="text-xs text-slate-500 mt-0.5">SKU: <code className="bg-slate-100 px-1 py-0.5 rounded font-mono">{product.sku}</code></p>
                </div>
                <div className="flex items-center gap-6">
                  <div>
                    <span className="text-xs text-slate-400 block text-left sm:text-right">Price</span>
                    <span className="font-semibold text-slate-700">${parseFloat(product.price).toFixed(2)}</span>
                  </div>
                  <div>
                    <span className="text-xs text-slate-400 block text-left sm:text-right">In Stock</span>
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                      product.quantity === 0 ? 'bg-red-100 text-red-800' : 'bg-amber-100 text-amber-800'
                    }`}>
                      {product.quantity} units
                    </span>
                  </div>
                  <button 
                    onClick={() => setActiveTab('products')} 
                    className="text-indigo-600 hover:text-indigo-900 font-semibold text-sm transition-colors"
                  >
                    Restock
                  </button>
                </div>
              </div>
            ))
          ) : (
            <div className="p-8 text-center text-slate-500">
              No critical stock alerts. All inventories are sufficiently stocked!
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
