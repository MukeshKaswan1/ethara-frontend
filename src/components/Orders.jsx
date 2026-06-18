import React, { useEffect, useState } from 'react';
import { api } from '../api';
import { Plus, Eye, Trash2, X, RefreshCw, ShoppingCart, User, PlusCircle, MinusCircle } from 'lucide-react';

export default function Orders() {
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Modals / forms
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState(null);
  
  // Create order states
  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  const [orderItems, setOrderItems] = useState([{ product_id: '', quantity: 1 }]);
  const [createError, setCreateError] = useState('');

  const fetchData = async () => {
    setLoading(true);
    setError('');
    try {
      const [ordersData, productsData, customersData] = await Promise.all([
        api.getOrders(),
        api.getProducts(),
        api.getCustomers()
      ]);
      setOrders(ordersData);
      setProducts(productsData);
      setCustomers(customersData);
    } catch (err) {
      setError(err.message || 'Failed to load data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleOpenDetail = async (id) => {
    try {
      const detail = await api.getOrder(id);
      setSelectedOrder(detail);
      setIsDetailOpen(true);
    } catch (err) {
      alert(err.message || 'Failed to fetch order details');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to cancel this order? It will restore inventory stocks.')) return;
    try {
      await api.deleteOrder(id);
      fetchData();
    } catch (err) {
      alert(err.message || 'Failed to cancel order');
    }
  };

  const handleAddItem = () => {
    setOrderItems([...orderItems, { product_id: '', quantity: 1 }]);
  };

  const handleRemoveItem = (index) => {
    const updated = orderItems.filter((_, i) => i !== index);
    setOrderItems(updated.length ? updated : [{ product_id: '', quantity: 1 }]);
  };

  const handleItemChange = (index, field, value) => {
    const updated = [...orderItems];
    updated[index][field] = value;
    setOrderItems(updated);
  };

  const calculateTotal = () => {
    let sum = 0;
    orderItems.forEach((item) => {
      const prod = products.find((p) => p.id === parseInt(item.product_id));
      if (prod) {
        sum += parseFloat(prod.price) * parseInt(item.quantity || 0);
      }
    });
    return sum;
  };

  const handleCreateOrderSubmit = async (e) => {
    e.preventDefault();
    setCreateError('');

    if (!selectedCustomerId) {
      setCreateError('Please select a customer.');
      return;
    }

    // Filter out items with unselected products
    const validItems = orderItems.filter((item) => item.product_id !== '');
    if (validItems.length === 0) {
      setCreateError('Please add at least one product.');
      return;
    }

    // Check inventory locally first
    for (const item of validItems) {
      const prod = products.find((p) => p.id === parseInt(item.product_id));
      const requestedQty = parseInt(item.quantity);
      if (prod && prod.quantity < requestedQty) {
        setCreateError(`Insufficient inventory for product: ${prod.name}. Available: ${prod.quantity}.`);
        return;
      }
    }

    try {
      const payload = {
        customer_id: parseInt(selectedCustomerId),
        items: validItems.map((item) => ({
          product_id: parseInt(item.product_id),
          quantity: parseInt(item.quantity)
        }))
      };

      await api.createOrder(payload);
      setIsCreateOpen(false);
      setSelectedCustomerId('');
      setOrderItems([{ product_id: '', quantity: 1 }]);
      fetchData();
    } catch (err) {
      setCreateError(err.message || 'Failed to place order.');
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">Orders Registry</h1>
          <p className="text-slate-500 mt-1">Track orders, manage fulfillment and checkouts.</p>
        </div>
        <button
          onClick={() => {
            setCreateError('');
            setIsCreateOpen(true);
          }}
          className="flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2.5 rounded-xl font-semibold shadow-sm transition-colors cursor-pointer"
        >
          <Plus className="h-5 w-5" /> New Order
        </button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center min-h-[300px]">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-indigo-600"></div>
        </div>
      ) : error ? (
        <div className="bg-red-50 text-red-700 p-4 rounded-xl border border-red-200 flex items-center justify-between">
          <span>{error}</span>
          <button onClick={fetchData} className="flex items-center gap-1 bg-white px-3 py-1.5 rounded-lg border border-red-300 text-sm font-semibold shadow-sm hover:bg-red-50">
            <RefreshCw className="h-4 w-4" /> Retry
          </button>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/70 text-slate-600 font-semibold text-sm border-b border-slate-100">
                  <th className="py-4 px-6">Order ID</th>
                  <th className="py-4 px-6">Customer</th>
                  <th className="py-4 px-6">Date Placed</th>
                  <th className="py-4 px-6">Total Amount</th>
                  <th className="py-4 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {orders.length > 0 ? (
                  orders.map((order) => (
                    <tr key={order.id} className="hover:bg-slate-50/30 transition-colors">
                      <td className="py-4 px-6 font-semibold text-slate-900">#ORD-{order.id}</td>
                      <td className="py-4 px-6">
                        <div className="font-semibold text-slate-800">{order.customer.name}</div>
                        <div className="text-xs text-slate-500">{order.customer.email}</div>
                      </td>
                      <td className="py-4 px-6 text-slate-600">
                        {new Date(order.created_at).toLocaleDateString(undefined, {
                          dateStyle: 'medium',
                        })}
                      </td>
                      <td className="py-4 px-6 font-bold text-indigo-600">${parseFloat(order.total_amount).toFixed(2)}</td>
                      <td className="py-4 px-6 text-right">
                        <div className="flex justify-end gap-3">
                          <button
                            onClick={() => handleOpenDetail(order.id)}
                            className="p-1.5 text-slate-500 hover:text-indigo-600 hover:bg-slate-100 rounded-lg transition-colors"
                          >
                            <Eye className="h-4.5 w-4.5" />
                          </button>
                          <button
                            onClick={() => handleDelete(order.id)}
                            className="p-1.5 text-slate-500 hover:text-red-600 hover:bg-slate-100 rounded-lg transition-colors"
                          >
                            <Trash2 className="h-4.5 w-4.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="5" className="py-8 text-center text-slate-500">
                      No orders registered.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* New Order Modal */}
      {isCreateOpen && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white rounded-2xl max-w-2xl w-full shadow-2xl border border-slate-100 overflow-hidden transform transition-all">
            <div className="px-6 py-5 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
              <div className="flex items-center gap-2">
                <ShoppingCart className="h-5 w-5 text-indigo-600" />
                <h3 className="font-extrabold text-lg text-slate-900">Place New Order</h3>
              </div>
              <button
                onClick={() => setIsCreateOpen(false)}
                className="text-slate-400 hover:text-slate-700 hover:bg-slate-150 p-1.5 rounded-full transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            
            <form onSubmit={handleCreateOrderSubmit} className="p-6 space-y-6">
              {createError && (
                <div className="bg-red-50 text-red-700 p-3 rounded-xl border border-red-200 text-sm">
                  {createError}
                </div>
              )}
              
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Select Customer</label>
                <select
                  value={selectedCustomerId}
                  onChange={(e) => setSelectedCustomerId(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-800 focus:outline-none focus:border-indigo-500 focus:bg-white transition-all"
                  required
                >
                  <option value="">-- Select Customer --</option>
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.email})
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider">Order Items</label>
                  <button
                    type="button"
                    onClick={handleAddItem}
                    className="text-xs text-indigo-600 hover:text-indigo-800 font-bold flex items-center gap-1"
                  >
                    <PlusCircle className="h-4 w-4" /> Add Item
                  </button>
                </div>

                <div className="space-y-3 max-h-48 overflow-y-auto pr-1">
                  {orderItems.map((item, index) => {
                    const selectedProd = products.find((p) => p.id === parseInt(item.product_id));
                    return (
                      <div key={index} className="flex gap-3 items-center">
                        <select
                          value={item.product_id}
                          onChange={(e) => handleItemChange(index, 'product_id', e.target.value)}
                          className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-800 focus:outline-none focus:border-indigo-500 focus:bg-white transition-all"
                          required
                        >
                          <option value="">-- Select Product --</option>
                          {products.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.name} - ${parseFloat(p.price).toFixed(2)} (Stock: {p.quantity})
                            </option>
                          ))}
                        </select>
                        <input
                          type="number"
                          min="1"
                          value={item.quantity}
                          onChange={(e) => handleItemChange(index, 'quantity', e.target.value)}
                          placeholder="Qty"
                          className="w-20 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-sm text-slate-800 text-center focus:outline-none focus:border-indigo-500 focus:bg-white transition-all"
                          required
                        />
                        <button
                          type="button"
                          onClick={() => handleRemoveItem(index)}
                          className="text-slate-400 hover:text-red-500 p-1.5 rounded-full"
                        >
                          <MinusCircle className="h-5 w-5" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="flex justify-between items-center p-4 bg-slate-50 rounded-xl border border-slate-100">
                <span className="font-semibold text-slate-600 text-sm">Estimated Total Amount:</span>
                <span className="text-xl font-extrabold text-indigo-600">${calculateTotal().toFixed(2)}</span>
              </div>

              <div className="flex gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsCreateOpen(false)}
                  className="w-full bg-slate-100 hover:bg-slate-200 text-slate-600 px-4 py-2.5 rounded-xl font-semibold text-sm transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="w-full bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2.5 rounded-xl font-semibold text-sm transition-colors shadow-sm"
                >
                  Submit Order
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Order Detail Modal */}
      {isDetailOpen && selectedOrder && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white rounded-2xl max-w-xl w-full shadow-2xl border border-slate-100 overflow-hidden transform transition-all">
            <div className="px-6 py-5 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
              <h3 className="font-extrabold text-lg text-slate-900">Order details: #ORD-{selectedOrder.id}</h3>
              <button
                onClick={() => setIsDetailOpen(false)}
                className="text-slate-400 hover:text-slate-700 hover:bg-slate-150 p-1.5 rounded-full transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="p-6 space-y-6">
              <div className="flex items-start gap-4 p-4 bg-slate-50 rounded-xl border border-slate-100">
                <User className="h-8 w-8 text-indigo-600 bg-indigo-50 p-1.5 rounded-lg" />
                <div>
                  <h4 className="font-bold text-slate-800">{selectedOrder.customer.name}</h4>
                  <p className="text-xs text-slate-500 mt-0.5">{selectedOrder.customer.email}</p>
                  {selectedOrder.customer.phone && <p className="text-xs text-slate-500">{selectedOrder.customer.phone}</p>}
                </div>
              </div>

              <div>
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Purchased Items</h4>
                <div className="divide-y divide-slate-100 max-h-40 overflow-y-auto pr-1">
                  {selectedOrder.items.map((item) => (
                    <div key={item.id} className="py-3 flex justify-between items-center text-sm">
                      <div>
                        <div className="font-semibold text-slate-800">{item.product.name}</div>
                        <div className="text-xs text-slate-500 mt-0.5">Price at order: ${parseFloat(item.price_at_order).toFixed(2)}</div>
                      </div>
                      <div className="text-right">
                        <span className="font-medium text-slate-500 text-xs block">Qty: {item.quantity}</span>
                        <span className="font-bold text-slate-850">${(parseFloat(item.price_at_order) * item.quantity).toFixed(2)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex justify-between items-center p-4 bg-indigo-50/50 rounded-xl border border-indigo-100">
                <span className="font-bold text-slate-700 text-sm">Grand Total:</span>
                <span className="text-xl font-black text-indigo-700">${parseFloat(selectedOrder.total_amount).toFixed(2)}</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
