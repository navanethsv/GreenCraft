import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BarChart3,
  Package,
  Building2,
  Truck,
  Users,
  Plus,
  Pencil,
  Archive,
  Save,
  X,
  AlertTriangle,
  ExternalLink,
} from 'lucide-react';
import api from '../api/axios';
import EcoScoreBadge from '../components/EcoScoreBadge';
import { formatDateIN, formatINR } from '../utils/formatters';
import { useToast } from '../context/ToastContext';

const CATEGORIES = [
  'Drinkware',
  'Tech & Desk',
  'Eco Stationery',
  'Gourmet & Wellness',
  'Bags & Apparel',
  'Festive & Decor',
];

const ORDER_STATUSES = [
  'Pending',
  'Confirmed',
  'In Production',
  'Shipped',
  'Delivered',
  'Cancelled',
];

const EMPTY_PRODUCT = {
  name: '',
  description: '',
  category: 'Drinkware',
  price: 250,
  gstRate: 18,
  stock: 1000,
  minOrderQty: 20,
  occasionsText: 'Diwali, New Year',
  tagsText: 'eco, corporate',
  supplier: '',
  isCustomizable: true,
  recycledContentPercent: 60,
  reusable: true,
  biodegradable: false,
  plasticFreePackaging: true,
  certificationsText: 'Sample: FSC Certified',
};

const EMPTY_SUPPLIER = {
  name: '',
  contactPerson: '',
  email: '',
  phone: '',
  city: '',
  state: '',
  leadTimeDays: 5,
  sustainabilityFocus: '',
};

export default function AdminDashboardPage() {
  const toast = useToast();
  const [activeTab, setActiveTab] = useState('overview');

  const [overview, setOverview] = useState(null);
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);

  const [stockDrafts, setStockDrafts] = useState({});
  const [orderStatusDrafts, setOrderStatusDrafts] = useState({});
  const [orderNotes, setOrderNotes] = useState({});

  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProductId, setEditingProductId] = useState(null);
  const [productForm, setProductForm] = useState(EMPTY_PRODUCT);

  const [supplierModalOpen, setSupplierModalOpen] = useState(false);
  const [editingSupplierId, setEditingSupplierId] = useState(null);
  const [supplierForm, setSupplierForm] = useState(EMPTY_SUPPLIER);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [ovRes, ordRes, prodRes, supRes, custRes] = await Promise.all([
        api.get('/admin/overview'),
        api.get('/orders'),
        api.get('/products', { params: { includeInactive: 'true', limit: 100, sort: 'newest' } }),
        api.get('/suppliers'),
        api.get('/admin/customers'),
      ]);

      setOverview(ovRes.data);
      const ords = ordRes.data.orders || [];
      setOrders(ords);
      const stDrafts = {};
      ords.forEach((o) => {
        stDrafts[o._id] = o.status;
      });
      setOrderStatusDrafts(stDrafts);

      const prods = prodRes.data.products || [];
      setProducts(prods);
      const drafts = {};
      prods.forEach((p) => {
        drafts[p._id] = p.stock;
      });
      setStockDrafts(drafts);

      setSuppliers(supRes.data.suppliers || []);
      setCustomers(custRes.data.customers || []);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleUpdateOrderStatus = async (orderId) => {
    try {
      const status = orderStatusDrafts[orderId];
      const note = orderNotes[orderId] || '';
      await api.patch(`/orders/${orderId}/status`, { status, note });
      toast.success(`Order status updated to ${status}`);
      await loadData();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const openNewProduct = () => {
    setEditingProductId(null);
    setProductForm({ ...EMPTY_PRODUCT, supplier: suppliers[0]?._id || '' });
    setProductModalOpen(true);
  };

  const openEditProduct = (p) => {
    setEditingProductId(p._id);
    setProductForm({
      name: p.name,
      description: p.description,
      category: p.category,
      price: p.price,
      gstRate: p.gstRate,
      stock: p.stock,
      minOrderQty: p.minOrderQty,
      occasionsText: (p.occasions || []).join(', '),
      tagsText: (p.tags || []).join(', '),
      supplier: p.supplier?._id || p.supplier || '',
      isCustomizable: Boolean(p.isCustomizable),
      recycledContentPercent: p.sustainability?.recycledContentPercent || 0,
      reusable: Boolean(p.sustainability?.reusable),
      biodegradable: Boolean(p.sustainability?.biodegradable),
      plasticFreePackaging: Boolean(p.sustainability?.plasticFreePackaging),
      certificationsText: (p.sustainability?.certifications || []).join(', '),
    });
    setProductModalOpen(true);
  };

  const saveProduct = async (e) => {
    e.preventDefault();
    const payload = {
      name: productForm.name,
      description: productForm.description,
      category: productForm.category,
      price: Number(productForm.price),
      gstRate: Number(productForm.gstRate),
      stock: Number(productForm.stock),
      minOrderQty: Number(productForm.minOrderQty),
      occasions: productForm.occasionsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      tags: productForm.tagsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      supplier: productForm.supplier,
      isCustomizable: Boolean(productForm.isCustomizable),
      sustainability: {
        recycledContentPercent: Number(productForm.recycledContentPercent),
        reusable: Boolean(productForm.reusable),
        biodegradable: Boolean(productForm.biodegradable),
        plasticFreePackaging: Boolean(productForm.plasticFreePackaging),
        certifications: productForm.certificationsText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      },
    };

    try {
      if (editingProductId) {
        await api.put(`/products/${editingProductId}`, payload);
        toast.success('Product updated');
      } else {
        await api.post('/products', payload);
        toast.success('Product created');
      }
      setProductModalOpen(false);
      await loadData();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const saveQuickStock = async (productId) => {
    try {
      await api.patch(`/products/${productId}/stock`, { stock: Number(stockDrafts[productId]) });
      toast.success('Stock updated');
      await loadData();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const archiveProduct = async (productId) => {
    try {
      await api.delete(`/products/${productId}`);
      toast.info('Product archived');
      await loadData();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const openNewSupplier = () => {
    setEditingSupplierId(null);
    setSupplierForm(EMPTY_SUPPLIER);
    setSupplierModalOpen(true);
  };

  const openEditSupplier = (s) => {
    setEditingSupplierId(s._id);
    setSupplierForm({
      name: s.name,
      contactPerson: s.contactPerson,
      email: s.email,
      phone: s.phone,
      city: s.city,
      state: s.state,
      leadTimeDays: s.leadTimeDays,
      sustainabilityFocus: s.sustainabilityFocus || '',
    });
    setSupplierModalOpen(true);
  };

  const saveSupplier = async (e) => {
    e.preventDefault();
    try {
      if (editingSupplierId) {
        await api.put(`/suppliers/${editingSupplierId}`, supplierForm);
        toast.success('Supplier updated');
      } else {
        await api.post('/suppliers', supplierForm);
        toast.success('Supplier added');
      }
      setSupplierModalOpen(false);
      await loadData();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const kpis = overview?.kpis || {};
  const maxCategoryStock = Math.max(
    1,
    ...(overview?.charts?.categoryInventory || []).map((c) => c.stock)
  );
  const maxStatusCount = Math.max(
    1,
    ...(overview?.charts?.ordersByStatus || []).map((s) => s.count)
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold text-[#143D2B]">Admin Operations Console</h1>
          <p className="text-sm text-[#143D2B]/70 mt-1">
            Monitor B2B revenue, fulfill bulk orders, manage inventory, suppliers & corporate buyers.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={openNewSupplier}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#143D2B]/20 text-xs font-semibold text-[#143D2B] hover:bg-[#EFE9DA]"
          >
            <Plus className="w-4 h-4" />
            Add Supplier
          </button>
          <button
            type="button"
            onClick={openNewProduct}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#143D2B] text-[#FAF8F3] text-xs font-semibold hover:bg-[#1F573E]"
          >
            <Plus className="w-4 h-4 text-[#C89B3C]" />
            Add Product
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <div className="bg-white rounded-2xl border border-[#143D2B]/10 p-5">
          <p className="text-xs font-semibold uppercase text-[#143D2B]/60">Total Order Value</p>
          <p className="text-2xl sm:text-3xl font-bold text-[#143D2B] mt-1">
            {formatINR(kpis.totalRevenue || 0)}
          </p>
          <p className="text-xs text-[#143D2B]/60 mt-1">
            {kpis.totalHampersSold || 0} hampers ordered
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-[#143D2B]/10 p-5">
          <p className="text-xs font-semibold uppercase text-[#143D2B]/60">Bulk Orders</p>
          <p className="text-2xl sm:text-3xl font-bold text-[#143D2B] mt-1">
            {kpis.totalOrders || 0}
          </p>
          <p className="text-xs text-amber-700 font-semibold mt-1">
            {kpis.pendingOrders || 0} pending review
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-[#143D2B]/10 p-5">
          <p className="text-xs font-semibold uppercase text-[#143D2B]/60">Corporate Buyers</p>
          <p className="text-2xl sm:text-3xl font-bold text-[#143D2B] mt-1">
            {kpis.totalCustomers || 0}
          </p>
          <p className="text-xs text-[#143D2B]/60 mt-1">
            {kpis.totalQuotations || 0} quotations issued
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-[#143D2B]/10 p-5">
          <p className="text-xs font-semibold uppercase text-[#143D2B]/60">Active Catalogue</p>
          <p className="text-2xl sm:text-3xl font-bold text-[#143D2B] mt-1">
            {kpis.activeProducts || 0}
          </p>
          <p className="text-xs text-[#143D2B]/60 mt-1">
            {kpis.totalSuppliers || 0} verified suppliers
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 mb-6 border-b border-[#143D2B]/10 pb-3">
        {[
          { id: 'overview', label: 'Overview & Charts', icon: BarChart3 },
          { id: 'orders', label: `Orders (${orders.length})`, icon: Truck },
          { id: 'products', label: `Products & Stock (${products.length})`, icon: Package },
          { id: 'suppliers', label: `Suppliers (${suppliers.length})`, icon: Building2 },
          { id: 'customers', label: `Customers (${customers.length})`, icon: Users },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setActiveTab(t.id)}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold ${
              activeTab === t.id
                ? 'bg-[#143D2B] text-[#FAF8F3]'
                : 'bg-white text-[#143D2B] border border-[#143D2B]/15'
            }`}
          >
            <t.icon className="w-4 h-4" />
            {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="bg-white rounded-2xl border border-[#143D2B]/10 p-10 text-center text-sm text-[#143D2B]/60">
          Loading admin console...
        </div>
      ) : activeTab === 'overview' ? (
        <div className="space-y-6">
          <div className="grid lg:grid-cols-2 gap-6">
            {/* Orders by Status Bar Chart */}
            <div className="bg-white rounded-2xl border border-[#143D2B]/10 p-6">
              <h3 className="font-bold text-[#143D2B] mb-4">Orders by Fulfillment Status</h3>
              {overview?.charts?.ordersByStatus?.length ? (
                <div className="space-y-3">
                  {overview.charts.ordersByStatus.map((row) => (
                    <div key={row.status} className="space-y-1">
                      <div className="flex justify-between text-xs font-semibold">
                        <span>{row.status}</span>
                        <span>{row.count} orders</span>
                      </div>
                      <div className="h-3 w-full rounded-full bg-[#FAF8F3] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#143D2B]"
                          style={{ width: `${(row.count / maxStatusCount) * 100}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-[#143D2B]/60">No orders placed yet.</p>
              )}
            </div>

            {/* Category Stock Chart */}
            <div className="bg-white rounded-2xl border border-[#143D2B]/10 p-6">
              <h3 className="font-bold text-[#143D2B] mb-4">Inventory Units by Category</h3>
              <div className="space-y-3">
                {(overview?.charts?.categoryInventory || []).map((row) => (
                  <div key={row.category} className="space-y-1">
                    <div className="flex justify-between text-xs font-semibold">
                      <span>
                        {row.category} ({row.count} items)
                      </span>
                      <span>{row.stock.toLocaleString('en-IN')} units</span>
                    </div>
                    <div className="h-3 w-full rounded-full bg-[#FAF8F3] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#C89B3C]"
                        style={{ width: `${(row.stock / maxCategoryStock) * 100}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {overview?.lowStockProducts?.length > 0 && (
            <div className="bg-amber-50 rounded-2xl border border-amber-200 p-5">
              <div className="flex items-center gap-2 font-bold text-amber-950 text-sm mb-3">
                <AlertTriangle className="w-4 h-4 text-amber-700" />
                Low Stock Alerts (&lt; 500 units)
              </div>
              <div className="grid sm:grid-cols-3 gap-3 text-xs">
                {overview.lowStockProducts.map((p) => (
                  <div key={p._id} className="bg-white rounded-xl p-3 border border-amber-200">
                    <p className="font-bold text-[#143D2B]">{p.name}</p>
                    <p className="text-amber-800 mt-0.5">{p.stock} units remaining</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : activeTab === 'orders' ? (
        <div className="bg-white rounded-2xl border border-[#143D2B]/10 overflow-x-auto">
          {orders.length === 0 ? (
            <div className="p-10 text-center text-sm text-[#143D2B]/65">No orders placed yet.</div>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="bg-[#FAF8F3] border-b border-[#143D2B]/10 text-xs uppercase text-[#143D2B]/70">
                <tr>
                  <th className="py-3 px-4">Order</th>
                  <th className="py-3 px-4">Company & Qty</th>
                  <th className="py-3 px-4">Delivery</th>
                  <th className="py-3 px-4">Total</th>
                  <th className="py-3 px-4">Update Status</th>
                  <th className="py-3 px-4 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#143D2B]/10 text-xs">
                {orders.map((o) => (
                  <tr key={o._id} className="hover:bg-[#FAF8F3]/60">
                    <td className="py-3 px-4">
                      <p className="font-bold text-[#143D2B]">{o.orderNumber}</p>
                      <p className="text-[#143D2B]/60">{formatDateIN(o.createdAt)}</p>
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-semibold text-[#143D2B]">{o.companyName}</p>
                      <p className="text-[#143D2B]/65">
                        {o.quantity} × {o.hamperName}
                      </p>
                    </td>
                    <td className="py-3 px-4">
                      <p>{formatDateIN(o.deliveryDate)}</p>
                      <p className="text-[#143D2B]/60">
                        {o.deliveryAddresses?.length || 1} location(s)
                      </p>
                    </td>
                    <td className="py-3 px-4 font-bold text-[#143D2B]">
                      {formatINR(o.pricingBreakdown?.grandTotal)}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <select
                          value={orderStatusDrafts[o._id] || o.status}
                          disabled={o.status === 'Cancelled'}
                          onChange={(e) =>
                            setOrderStatusDrafts((prev) => ({ ...prev, [o._id]: e.target.value }))
                          }
                          className="rounded-lg border border-[#143D2B]/20 px-2 py-1 bg-white"
                        >
                          {ORDER_STATUSES.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                        <input
                          type="text"
                          placeholder="Note (optional)"
                          value={orderNotes[o._id] || ''}
                          disabled={o.status === 'Cancelled'}
                          onChange={(e) =>
                            setOrderNotes((prev) => ({ ...prev, [o._id]: e.target.value }))
                          }
                          className="w-28 rounded-lg border border-[#143D2B]/20 px-2 py-1"
                        />
                        {o.status !== 'Cancelled' && (
                          <button
                            type="button"
                            onClick={() => handleUpdateOrderStatus(o._id)}
                            className="px-2.5 py-1 rounded-lg bg-[#143D2B] text-[#FAF8F3] font-semibold"
                          >
                            Save
                          </button>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <Link
                        to={`/orders/${o._id}`}
                        className="inline-flex items-center gap-1 text-[#143D2B] font-semibold hover:underline"
                      >
                        View
                        <ExternalLink className="w-3.5 h-3.5" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      ) : activeTab === 'products' ? (
        <div className="bg-white rounded-2xl border border-[#143D2B]/10 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#FAF8F3] border-b border-[#143D2B]/10 text-xs uppercase text-[#143D2B]/70">
              <tr>
                <th className="py-3 px-4">Product</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Price / GST</th>
                <th className="py-3 px-4">Eco Score</th>
                <th className="py-3 px-4">Stock</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#143D2B]/10">
              {products.map((p) => (
                <tr key={p._id} className="hover:bg-[#FAF8F3]/60">
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-3">
                      <img src={p.image} alt={p.name} className="w-10 h-10 object-contain rounded" />
                      <div>
                        <p className="font-semibold text-[#143D2B]">{p.name}</p>
                        <p className="text-xs text-[#143D2B]/60">
                          {p.supplier?.name || '—'} · MOQ {p.minOrderQty}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-4 text-xs">{p.category}</td>
                  <td className="py-3 px-4 font-semibold">
                    {formatINR(p.price)}{' '}
                    <span className="text-xs font-normal text-[#143D2B]/60">({p.gstRate}%)</span>
                  </td>
                  <td className="py-3 px-4">
                    <EcoScoreBadge score={p.ecoScore} />
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        min="0"
                        value={stockDrafts[p._id] ?? p.stock}
                        onChange={(e) =>
                          setStockDrafts((prev) => ({ ...prev, [p._id]: e.target.value }))
                        }
                        className="w-24 rounded-lg border border-[#143D2B]/20 px-2 py-1 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => saveQuickStock(p._id)}
                        title="Save stock"
                        className="p-1.5 rounded-lg bg-[#143D2B]/10 text-[#143D2B] hover:bg-[#143D2B] hover:text-white"
                      >
                        <Save className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    <span
                      className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                        p.isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-gray-100 text-gray-600'
                      }`}
                    >
                      {p.isActive ? 'Active' : 'Archived'}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right space-x-2 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => openEditProduct(p)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#143D2B]/20 text-xs font-medium hover:bg-[#EFE9DA]"
                    >
                      <Pencil className="w-3 h-3" />
                      Edit
                    </button>
                    {p.isActive && (
                      <button
                        type="button"
                        onClick={() => archiveProduct(p._id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-red-200 text-xs font-medium text-red-700 hover:bg-red-50"
                      >
                        <Archive className="w-3 h-3" />
                        Archive
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : activeTab === 'suppliers' ? (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {suppliers.map((s) => (
            <div
              key={s._id}
              className="bg-white rounded-2xl border border-[#143D2B]/10 p-5 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-bold text-[#143D2B]">{s.name}</h3>
                  <button
                    type="button"
                    onClick={() => openEditSupplier(s)}
                    className="p-1.5 rounded-lg border border-[#143D2B]/15 hover:bg-[#EFE9DA]"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                </div>
                <p className="text-xs text-[#143D2B]/70 mt-1">
                  {s.city}, {s.state} · Lead time {s.leadTimeDays} days
                </p>
                <p className="text-xs text-[#143D2B]/80 mt-2">
                  Contact: {s.contactPerson} ({s.phone})
                </p>
                <p className="text-xs text-[#143D2B]/65">{s.email}</p>
                {s.sustainabilityFocus && (
                  <p className="mt-2 text-xs bg-[#FAF8F3] rounded-lg p-2 text-[#143D2B]/80">
                    {s.sustainabilityFocus}
                  </p>
                )}
              </div>
              <div className="mt-4 pt-3 border-t border-[#143D2B]/10 flex justify-between text-xs font-semibold">
                <span>{s.productCount} products</span>
                <span>{(s.totalStock || 0).toLocaleString('en-IN')} units</span>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-[#143D2B]/10 overflow-x-auto">
          {customers.length === 0 ? (
            <div className="p-10 text-center text-sm text-[#143D2B]/65">
              No corporate buyers registered yet.
            </div>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="bg-[#FAF8F3] border-b border-[#143D2B]/10 text-xs uppercase text-[#143D2B]/70">
                <tr>
                  <th className="py-3 px-4">Buyer & Email</th>
                  <th className="py-3 px-4">Company & GSTIN</th>
                  <th className="py-3 px-4">Quotes</th>
                  <th className="py-3 px-4">Orders</th>
                  <th className="py-3 px-4">Hampers</th>
                  <th className="py-3 px-4 text-right">Total Spend</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#143D2B]/10 text-xs">
                {customers.map((c) => (
                  <tr key={c._id}>
                    <td className="py-3 px-4">
                      <p className="font-bold text-[#143D2B]">{c.name}</p>
                      <p className="text-[#143D2B]/65">{c.email}</p>
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-semibold">{c.companyName || '—'}</p>
                      <p className="text-[#143D2B]/60">{c.gstin || 'No GSTIN'}</p>
                    </td>
                    <td className="py-3 px-4">{c.quotationCount}</td>
                    <td className="py-3 px-4">{c.orderCount}</td>
                    <td className="py-3 px-4">{c.totalHampers}</td>
                    <td className="py-3 px-4 text-right font-bold">{formatINR(c.totalSpend)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* Product Modal */}
      {productModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-[#143D2B]">
                {editingProductId ? 'Edit Product' : 'Add New Product'}
              </h2>
              <button type="button" onClick={() => setProductModalOpen(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={saveProduct} className="grid sm:grid-cols-2 gap-3 text-sm">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold mb-1">Product Name *</label>
                <input
                  required
                  value={productForm.name}
                  onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
                  className="w-full rounded-xl border border-[#143D2B]/20 px-3 py-2"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold mb-1">Description *</label>
                <textarea
                  required
                  rows={2}
                  value={productForm.description}
                  onChange={(e) => setProductForm({ ...productForm, description: e.target.value })}
                  className="w-full rounded-xl border border-[#143D2B]/20 px-3 py-2"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Category</label>
                <select
                  value={productForm.category}
                  onChange={(e) => setProductForm({ ...productForm, category: e.target.value })}
                  className="w-full rounded-xl border border-[#143D2B]/20 px-3 py-2 bg-white"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Supplier *</label>
                <select
                  required
                  value={productForm.supplier}
                  onChange={(e) => setProductForm({ ...productForm, supplier: e.target.value })}
                  className="w-full rounded-xl border border-[#143D2B]/20 px-3 py-2 bg-white"
                >
                  <option value="">Select supplier</option>
                  {suppliers.map((s) => (
                    <option key={s._id} value={s._id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Price (INR) *</label>
                <input
                  type="number"
                  min="1"
                  required
                  value={productForm.price}
                  onChange={(e) => setProductForm({ ...productForm, price: e.target.value })}
                  className="w-full rounded-xl border border-[#143D2B]/20 px-3 py-2"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">GST Rate (%)</label>
                <select
                  value={productForm.gstRate}
                  onChange={(e) => setProductForm({ ...productForm, gstRate: e.target.value })}
                  className="w-full rounded-xl border border-[#143D2B]/20 px-3 py-2 bg-white"
                >
                  {[0, 5, 12, 18, 28].map((r) => (
                    <option key={r} value={r}>
                      {r}%
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Stock *</label>
                <input
                  type="number"
                  min="0"
                  required
                  value={productForm.stock}
                  onChange={(e) => setProductForm({ ...productForm, stock: e.target.value })}
                  className="w-full rounded-xl border border-[#143D2B]/20 px-3 py-2"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Min Order Qty *</label>
                <input
                  type="number"
                  min="1"
                  required
                  value={productForm.minOrderQty}
                  onChange={(e) => setProductForm({ ...productForm, minOrderQty: e.target.value })}
                  className="w-full rounded-xl border border-[#143D2B]/20 px-3 py-2"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Occasions (comma-separated)</label>
                <input
                  value={productForm.occasionsText}
                  onChange={(e) => setProductForm({ ...productForm, occasionsText: e.target.value })}
                  className="w-full rounded-xl border border-[#143D2B]/20 px-3 py-2"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Recycled Content %</label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={productForm.recycledContentPercent}
                  onChange={(e) =>
                    setProductForm({ ...productForm, recycledContentPercent: e.target.value })
                  }
                  className="w-full rounded-xl border border-[#143D2B]/20 px-3 py-2"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold mb-1">
                  Sample Certifications (comma-separated)
                </label>
                <input
                  value={productForm.certificationsText}
                  onChange={(e) =>
                    setProductForm({ ...productForm, certificationsText: e.target.value })
                  }
                  className="w-full rounded-xl border border-[#143D2B]/20 px-3 py-2"
                />
              </div>
              <div className="sm:col-span-2 flex flex-wrap gap-4 py-1 text-xs">
                <label className="inline-flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={productForm.isCustomizable}
                    onChange={(e) =>
                      setProductForm({ ...productForm, isCustomizable: e.target.checked })
                    }
                  />
                  Logo Customizable
                </label>
                <label className="inline-flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={productForm.reusable}
                    onChange={(e) => setProductForm({ ...productForm, reusable: e.target.checked })}
                  />
                  Reusable
                </label>
                <label className="inline-flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={productForm.biodegradable}
                    onChange={(e) =>
                      setProductForm({ ...productForm, biodegradable: e.target.checked })
                    }
                  />
                  Biodegradable
                </label>
                <label className="inline-flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={productForm.plasticFreePackaging}
                    onChange={(e) =>
                      setProductForm({ ...productForm, plasticFreePackaging: e.target.checked })
                    }
                  />
                  Plastic-Free Packaging
                </label>
              </div>
              <div className="sm:col-span-2 flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setProductModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-[#143D2B]/20 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#143D2B] text-[#FAF8F3] text-xs font-semibold"
                >
                  {editingProductId ? 'Save Changes' : 'Create Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Supplier Modal */}
      {supplierModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-[#143D2B]">
                {editingSupplierId ? 'Edit Supplier' : 'Add Supplier'}
              </h2>
              <button type="button" onClick={() => setSupplierModalOpen(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={saveSupplier} className="grid sm:grid-cols-2 gap-3 text-sm">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold mb-1">Supplier Name *</label>
                <input
                  required
                  value={supplierForm.name}
                  onChange={(e) => setSupplierForm({ ...supplierForm, name: e.target.value })}
                  className="w-full rounded-xl border border-[#143D2B]/20 px-3 py-2"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Contact Person *</label>
                <input
                  required
                  value={supplierForm.contactPerson}
                  onChange={(e) =>
                    setSupplierForm({ ...supplierForm, contactPerson: e.target.value })
                  }
                  className="w-full rounded-xl border border-[#143D2B]/20 px-3 py-2"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Phone *</label>
                <input
                  required
                  value={supplierForm.phone}
                  onChange={(e) => setSupplierForm({ ...supplierForm, phone: e.target.value })}
                  className="w-full rounded-xl border border-[#143D2B]/20 px-3 py-2"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold mb-1">Email *</label>
                <input
                  type="email"
                  required
                  value={supplierForm.email}
                  onChange={(e) => setSupplierForm({ ...supplierForm, email: e.target.value })}
                  className="w-full rounded-xl border border-[#143D2B]/20 px-3 py-2"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">City *</label>
                <input
                  required
                  value={supplierForm.city}
                  onChange={(e) => setSupplierForm({ ...supplierForm, city: e.target.value })}
                  className="w-full rounded-xl border border-[#143D2B]/20 px-3 py-2"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">State *</label>
                <input
                  required
                  value={supplierForm.state}
                  onChange={(e) => setSupplierForm({ ...supplierForm, state: e.target.value })}
                  className="w-full rounded-xl border border-[#143D2B]/20 px-3 py-2"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Lead Time (Days)</label>
                <input
                  type="number"
                  min="1"
                  value={supplierForm.leadTimeDays}
                  onChange={(e) =>
                    setSupplierForm({ ...supplierForm, leadTimeDays: e.target.value })
                  }
                  className="w-full rounded-xl border border-[#143D2B]/20 px-3 py-2"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Sustainability Focus</label>
                <input
                  value={supplierForm.sustainabilityFocus}
                  onChange={(e) =>
                    setSupplierForm({ ...supplierForm, sustainabilityFocus: e.target.value })
                  }
                  className="w-full rounded-xl border border-[#143D2B]/20 px-3 py-2"
                />
              </div>
              <div className="sm:col-span-2 flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setSupplierModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-[#143D2B]/20 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#143D2B] text-[#FAF8F3] text-xs font-semibold"
                >
                  Save Supplier
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
