import React, { useState, useEffect, useRef } from 'react';
import { 
  LayoutDashboard, 
  Package, 
  Users, 
  Truck, 
  Receipt, 
  Plus, 
  Search, 
  AlertTriangle, 
  TrendingUp, 
  Trash2, 
  Edit,
  X,
  Check,
  ChevronRight,
  Printer,
  ShoppingCart
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Medicine, Supplier, Customer, Invoice, InvoiceItem, DashboardStats } from './types';

type View = 'dashboard' | 'inventory' | 'billing' | 'customers' | 'suppliers' | 'history' | 'add-medicine' | 'add-customer' | 'add-supplier';

export default function App() {
  const [currentView, setCurrentView] = useState<View>('dashboard');
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [stats, setStats] = useState<DashboardStats>({ totalSales: 0, medicineCount: 0, lowStock: 0, expiredSoon: 0 });
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Modals
  const [showAddMedicine, setShowAddMedicine] = useState(false);
  const [editingMedicine, setEditingMedicine] = useState<Medicine | null>(null);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [editingSupplier, setEditingSupplier] = useState<Supplier | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<{ id: number, type: 'medicine' | 'customer' | 'supplier' | 'invoice' } | null>(null);
  const [printingInvoice, setPrintingInvoice] = useState<Invoice | null>(null);
  const [isFetchingInvoice, setIsFetchingInvoice] = useState(false);
  const [showSuccessToast, setShowSuccessToast] = useState(false);

  useEffect(() => {
    setSearchTerm('');
    fetchData();
  }, [currentView]);

  const fetchData = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [medsRes, suppsRes, custsRes, invsRes, statsRes] = await Promise.all([
        fetch('/api/medicines'),
        fetch('/api/suppliers'),
        fetch('/api/customers'),
        fetch('/api/invoices'),
        fetch('/api/stats')
      ]);
      
      if (!medsRes.ok || !suppsRes.ok || !custsRes.ok || !invsRes.ok || !statsRes.ok) {
        throw new Error('Failed to fetch data from server');
      }

      setMedicines(await medsRes.json());
      setSuppliers(await suppsRes.json());
      const custData = await custsRes.json();
      console.log('Loaded customers:', custData);
      setCustomers(custData);
      setInvoices(await invsRes.json());
      setStats(await statsRes.json());
    } catch (err) {
      console.error('Error fetching data:', err);
      setError('Could not connect to the server. Please try again later.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteConfirm) return;
    
    const { id, type } = deleteConfirm;
    const endpoint = type === 'medicine' ? 'medicines' : 
                     type === 'customer' ? 'customers' : 
                     type === 'supplier' ? 'suppliers' : 'invoices';
    
    try {
      const res = await fetch(`/api/${endpoint}/${id}`, { method: 'DELETE' });
      if (res.ok) {
        fetchData();
      } else {
        const data = await res.json();
        alert(`Failed to delete ${type}: ${data.error || 'Unknown error'}`);
      }
    } catch (err) {
      console.error(err);
      alert(`Error deleting ${type}`);
    } finally {
      setDeleteConfirm(null);
    }
  };

  const SidebarItem = ({ icon: Icon, label, view }: { icon: any, label: string, view: View }) => (
    <button
      onClick={() => setCurrentView(view)}
      className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg transition-all ${
        currentView === view 
          ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-200' 
          : 'text-gray-500 hover:bg-emerald-50 hover:text-emerald-600'
      }`}
    >
      <Icon size={20} />
      <span className="font-medium">{label}</span>
    </button>
  );

  const getPlaceholder = () => {
    switch(currentView) {
      case 'inventory': return 'Search medicines...';
      case 'customers': return 'Search customers...';
      case 'suppliers': return 'Search suppliers...';
      case 'history': return 'Search invoices...';
      default: return 'Search...';
    }
  };

  return (
    <div className="flex h-screen bg-gray-50 overflow-hidden">
      {/* Sidebar */}
      <aside className="w-64 bg-white border-r border-gray-200 flex flex-col p-6 space-y-8">
        <div className="flex items-center space-x-3 px-2">
          <div className="bg-emerald-600 p-2 rounded-lg">
            <Package className="text-white" size={24} />
          </div>
          <h1 className="text-xl font-bold text-gray-900 tracking-tight">PharmaFlow</h1>
        </div>

        <nav className="flex-1 space-y-1">
          <SidebarItem icon={LayoutDashboard} label="Dashboard" view="dashboard" />
          <SidebarItem icon={Package} label="Inventory" view="inventory" />
          <SidebarItem icon={ShoppingCart} label="Billing / POS" view="billing" />
          <SidebarItem icon={Receipt} label="Sales History" view="history" />
          <SidebarItem icon={Users} label="Customers" view="customers" />
          <SidebarItem icon={Truck} label="Suppliers" view="suppliers" />
        </nav>

        <div className="pt-6 border-t border-gray-100">
          <div className="bg-emerald-50 p-4 rounded-xl">
            <p className="text-xs font-semibold text-emerald-600 uppercase tracking-wider mb-1">System Status</p>
            <div className="flex items-center text-emerald-700">
              <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse mr-2" />
              <span className="text-sm font-medium">Online & Secure</span>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto p-8">
        <header className="flex justify-between items-center mb-8">
          <div>
            <h2 className="text-2xl font-bold text-gray-900 capitalize">{currentView.replace('-', ' ')}</h2>
            <p className="text-gray-500 text-sm">Welcome back, Administrator</p>
          </div>
          <div className="flex items-center space-x-4">
            {['inventory', 'customers', 'suppliers', 'history'].includes(currentView) && (
              <form 
                onSubmit={(e) => e.preventDefault()}
                className="flex items-center bg-white border border-gray-200 rounded-lg overflow-hidden focus-within:ring-2 focus-within:ring-emerald-500 transition-all shadow-sm"
              >
                <div className="pl-3 text-gray-400">
                  <Search size={18} />
                </div>
                <input 
                  type="text" 
                  placeholder={getPlaceholder()} 
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-2 pr-4 py-2 focus:outline-none w-64 text-sm"
                />
                {searchTerm && (
                  <button 
                    type="button"
                    onClick={() => setSearchTerm('')} 
                    className="pr-2 text-gray-400 hover:text-gray-600 transition-colors"
                    title="Clear search"
                  >
                    <X size={14} />
                  </button>
                )}
                <button 
                  type="submit"
                  className="bg-emerald-600 text-white px-4 py-2 text-sm font-bold hover:bg-emerald-700 transition-colors border-l border-emerald-600"
                >
                  Search
                </button>
              </form>
            )}
            <button className="bg-white p-2 rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50 transition-colors">
              <AlertTriangle size={20} />
            </button>
          </div>
        </header>

        <AnimatePresence mode="wait">
          {isLoading ? (
            <div className="flex items-center justify-center h-64">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600"></div>
            </div>
          ) : error ? (
            <div className="bg-rose-50 border border-rose-200 text-rose-700 p-4 rounded-xl flex items-center space-x-3">
              <AlertTriangle size={20} />
              <span>{error}</span>
            </div>
          ) : (
            <motion.div
              key={currentView}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
            >
              {currentView === 'dashboard' && (
                <DashboardView 
                  stats={stats} 
                  medicines={medicines} 
                  invoices={invoices}
                  onAddMedicine={() => setCurrentView('add-medicine')}
                  onAddInvoice={() => setCurrentView('billing')}
                  onAddCustomer={() => setCurrentView('add-customer')}
                  onAddSupplier={() => setCurrentView('add-supplier')}
                  onViewAll={() => setCurrentView('history')}
                  onViewInventory={() => setCurrentView('inventory')}
                  onPrint={async (id) => {
                    setIsFetchingInvoice(true);
                    try {
                      const res = await fetch(`/api/invoices/${id}`);
                      const data = await res.json();
                      setPrintingInvoice(data);
                    } catch (err) {
                      console.error(err);
                      alert('Failed to fetch invoice details');
                    } finally {
                      setIsFetchingInvoice(false);
                    }
                  }}
                />
              )}
              {currentView === 'inventory' && (
                <InventoryView 
                  medicines={medicines.filter(m => 
                    m.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                    m.category.toLowerCase().includes(searchTerm.toLowerCase())
                  )} 
                  onAdd={() => setCurrentView('add-medicine')} 
                  onEdit={(m) => { setEditingMedicine(m); setShowAddMedicine(true); }}
                  onDelete={(id) => setDeleteConfirm({ id, type: 'medicine' })}
                />
              )}
              {currentView === 'add-medicine' && (
                <AddMedicineView 
                  suppliers={suppliers} 
                  onSave={() => { fetchData(); setCurrentView('inventory'); }} 
                  onCancel={() => setCurrentView('inventory')}
                />
              )}
              {currentView === 'add-customer' && (
                <AddCustomerView 
                  onSave={() => { fetchData(); setCurrentView('customers'); }} 
                  onCancel={() => setCurrentView('customers')}
                />
              )}
              {currentView === 'add-supplier' && (
                <AddSupplierView 
                  onSave={() => { fetchData(); setCurrentView('suppliers'); }} 
                  onCancel={() => setCurrentView('suppliers')}
                />
              )}
              {currentView === 'billing' && (
                <BillingView 
                  medicines={medicines} 
                  customers={customers} 
                  onComplete={fetchData} 
                  onPrint={setPrintingInvoice} 
                  onSuccess={() => {
                    setShowSuccessToast(true);
                    setTimeout(() => setShowSuccessToast(false), 3000);
                  }}
                />
              )}
              {currentView === 'history' && <HistoryView 
                invoices={invoices.filter(inv => 
                  (inv.customer_name || 'Walk-in Customer').toLowerCase().includes(searchTerm.toLowerCase()) ||
                  inv.id.toString().includes(searchTerm)
                )} 
                onPrint={async (id) => {
                  setIsFetchingInvoice(true);
                  try {
                    const res = await fetch(`/api/invoices/${id}`);
                    const data = await res.json();
                    setPrintingInvoice(data);
                  } catch (err) {
                    console.error(err);
                    alert('Failed to fetch invoice details');
                  } finally {
                    setIsFetchingInvoice(false);
                  }
                }} 
                onDelete={(id) => setDeleteConfirm({ id, type: 'invoice' })}
              />}
              {currentView === 'customers' && <CustomersView 
                customers={customers.filter(c => 
                  c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                  (c.phone && c.phone.includes(searchTerm)) ||
                  (c.address && c.address.toLowerCase().includes(searchTerm.toLowerCase()))
                )} 
                onUpdate={fetchData} 
                onAdd={() => setCurrentView('add-customer')} 
                onEdit={setEditingCustomer}
                onDelete={(id) => setDeleteConfirm({ id, type: 'customer' })}
              />}
              {currentView === 'suppliers' && <SuppliersView 
                suppliers={suppliers.filter(s => 
                  s.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                  (s.address && s.address.toLowerCase().includes(searchTerm.toLowerCase())) ||
                  (s.phone && s.phone.includes(searchTerm))
                )} 
                onUpdate={fetchData} 
                onAdd={() => setCurrentView('add-supplier')} 
                onEdit={setEditingSupplier}
                onDelete={(id) => setDeleteConfirm({ id, type: 'supplier' })}
              />}
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Modals */}
      {showAddMedicine && (
        <MedicineModal 
          medicine={editingMedicine} 
          suppliers={suppliers}
          onClose={() => { setShowAddMedicine(false); setEditingMedicine(null); }} 
          onSave={fetchData}
        />
      )}
      {editingCustomer && (
        <CustomerModal 
          customer={editingCustomer} 
          onClose={() => setEditingCustomer(null)} 
          onSave={fetchData}
        />
      )}
      {editingSupplier && (
        <SupplierModal 
          supplier={editingSupplier} 
          onClose={() => setEditingSupplier(null)} 
          onSave={fetchData}
        />
      )}
      {deleteConfirm && (
        <DeleteConfirmModal 
          type={deleteConfirm.type} 
          onConfirm={handleDelete} 
          onCancel={() => setDeleteConfirm(null)} 
        />
      )}
      {printingInvoice && (
        <PrintInvoiceModal 
          invoice={printingInvoice} 
          onClose={() => setPrintingInvoice(null)} 
        />
      )}
      {isFetchingInvoice && (
        <div className="fixed inset-0 bg-black/20 flex items-center justify-center z-[60]">
          <div className="bg-white p-4 rounded-xl shadow-lg flex items-center space-x-3">
            <div className="animate-spin rounded-full h-5 w-5 border-2 border-emerald-600 border-t-transparent"></div>
            <span className="font-medium text-gray-700">Fetching invoice...</span>
          </div>
        </div>
      )}
      <AnimatePresence>
        {showSuccessToast && (
          <motion.div 
            initial={{ y: 50, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 50, opacity: 0 }}
            className="fixed bottom-8 left-1/2 -translate-x-1/2 z-[70] bg-emerald-600 text-white px-6 py-3 rounded-full shadow-xl flex items-center space-x-2 font-bold"
          >
            <Check size={20} />
            <span>Sale Completed Successfully!</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function DashboardView({ stats, medicines, invoices, onAddMedicine, onAddInvoice, onAddCustomer, onAddSupplier, onPrint, onViewAll, onViewInventory }: { 
  stats: DashboardStats, 
  medicines: Medicine[], 
  invoices: Invoice[],
  onAddMedicine: () => void,
  onAddInvoice: () => void,
  onAddCustomer: () => void,
  onAddSupplier: () => void,
  onPrint: (id: number) => void,
  onViewAll: () => void,
  onViewInventory: () => void
}) {
  const lowStockItems = medicines.filter(m => m.stock_quantity < 10).slice(0, 5);
  const expiringSoonItems = medicines.filter(m => {
    if (!m.expiry_date) return false;
    const expiry = new Date(m.expiry_date);
    const today = new Date();
    const thirtyDaysFromNow = new Date();
    thirtyDaysFromNow.setDate(today.getDate() + 30);
    return expiry < thirtyDaysFromNow;
  }).slice(0, 5);
  const recentInvoices = invoices.slice(0, 5);

  const expiringSoonRef = useRef<HTMLDivElement>(null);
  const lowStockRef = useRef<HTMLDivElement>(null);

  const scrollToSection = (ref: React.RefObject<HTMLDivElement | null>) => {
    ref.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="space-y-8">
      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard icon={TrendingUp} label="Total Sales" value={stats.totalSales.toFixed(2)} color="emerald" />
        <StatCard 
          icon={Package} 
          label="Medicines" 
          value={stats.medicineCount.toString()} 
          color="blue" 
          onClick={onViewInventory}
        />
        <StatCard 
          icon={AlertTriangle} 
          label="Low Stock" 
          value={stats.lowStock.toString()} 
          color="amber" 
          onClick={() => scrollToSection(lowStockRef)}
        />
        <StatCard 
          icon={AlertTriangle} 
          label="Expiring Soon" 
          value={stats.expiredSoon.toString()} 
          color="rose" 
          onClick={() => scrollToSection(expiringSoonRef)}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Low Stock Alert List */}
        <div ref={lowStockRef} className="glass-panel p-6">
          <div className="flex justify-between items-center mb-6">
            <h3 className="font-bold text-gray-900">Critical Stock Alerts</h3>
            <button onClick={onViewInventory} className="text-xs font-bold text-emerald-600 hover:underline">View All</button>
          </div>
          <div className="space-y-4">
            {lowStockItems.length > 0 ? lowStockItems.map(item => (
              <div key={item.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border border-gray-100">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-white rounded-lg flex items-center justify-center border border-gray-200">
                    <Package size={20} className="text-gray-400" />
                  </div>
                  <div>
                    <p className="font-semibold text-gray-900 text-sm">{item.name}</p>
                    <p className="text-xs text-gray-500">{item.category}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm font-bold text-rose-600">{item.stock_quantity} Left</p>
                  <p className="text-xs text-gray-400">Min: 10</p>
                </div>
              </div>
            )) : (
              <p className="text-center text-gray-400 py-8">No low stock alerts</p>
            )}
          </div>
        </div>

        {/* Expiring Soon List */}
        <div ref={expiringSoonRef} className="glass-panel p-6">
          <div className="flex justify-between items-center mb-6">
            <h3 className="font-bold text-gray-900">Expiring Soon</h3>
            <button onClick={onViewInventory} className="text-xs font-bold text-emerald-600 hover:underline">View All</button>
          </div>
          <div className="space-y-4">
            {expiringSoonItems.length > 0 ? expiringSoonItems.map(item => (
              <div key={item.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border border-gray-100">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-white rounded-lg flex items-center justify-center border border-gray-200">
                    <AlertTriangle size={20} className="text-rose-400" />
                  </div>
                  <div>
                    <p className="font-semibold text-gray-900 text-sm">{item.name}</p>
                    <p className="text-xs text-gray-500">{item.category}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm font-bold text-rose-600">{item.expiry_date}</p>
                  <p className="text-xs text-gray-400">Expires soon</p>
                </div>
              </div>
            )) : (
              <p className="text-center text-gray-400 py-8">No items expiring soon</p>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Recent Activity / Quick Actions */}
        <div className="glass-panel p-6">
          <h3 className="font-bold text-gray-900 mb-6">Quick Actions</h3>
          <div className="grid grid-cols-2 gap-4">
            <QuickAction icon={Plus} label="Add Medicine" color="emerald" onClick={onAddMedicine} />
            <QuickAction icon={Receipt} label="New Invoice" color="blue" onClick={onAddInvoice} />
            <QuickAction icon={Users} label="Add Customer" color="amber" onClick={onAddCustomer} />
            <QuickAction icon={Truck} label="New Supplier" color="purple" onClick={onAddSupplier} />
          </div>
        </div>

        <div className="glass-panel p-6">
          <div className="flex justify-between items-center mb-6">
            <h3 className="font-bold text-gray-900">Recent Sales</h3>
            <button onClick={onViewAll} className="text-xs font-bold text-emerald-600 hover:underline">View All</button>
          </div>
          <div className="space-y-4">
            {recentInvoices.length > 0 ? recentInvoices.map(inv => (
              <div key={inv.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border border-gray-100">
                <div>
                  <p className="font-bold text-gray-900 text-sm">{inv.customer_name || 'Walk-in Customer'}</p>
                  <p className="text-xs text-gray-500">#INV-{inv.id.toString().padStart(5, '0')} • {new Date(inv.created_at).toLocaleDateString()}</p>
                </div>
                <div className="flex items-center space-x-3">
                  <span className="font-bold text-emerald-600 text-sm">{inv.total_amount.toFixed(2)}</span>
                  <button 
                    onClick={() => onPrint(inv.id)}
                    className="p-2 bg-white text-gray-400 hover:text-emerald-600 rounded-lg border border-gray-200 transition-colors"
                    title="Print Receipt"
                  >
                    <Printer size={14} />
                  </button>
                </div>
              </div>
            )) : (
              <p className="text-center text-gray-400 py-8">No recent sales</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({ icon: Icon, label, value, color, onClick }: { icon: any, label: string, value: string, color: string, onClick?: () => void }) {
  const colors: any = {
    emerald: 'bg-emerald-50 text-emerald-600',
    blue: 'bg-blue-50 text-blue-600',
    amber: 'bg-amber-50 text-amber-600',
    rose: 'bg-rose-50 text-rose-600',
    purple: 'bg-purple-50 text-purple-600',
  };

  return (
    <div 
      onClick={onClick}
      className={`glass-panel p-6 transition-all ${onClick ? 'cursor-pointer hover:shadow-lg hover:border-emerald-200' : ''}`}
    >
      <div className="flex items-center justify-between mb-4">
        <div className={`p-3 rounded-xl ${colors[color]}`}>
          <Icon size={24} />
        </div>
        {onClick && <ChevronRight size={16} className="text-gray-300" />}
      </div>
      <p className="text-sm font-medium text-gray-500 mb-1">{label}</p>
      <p className="text-2xl font-bold text-gray-900">{value}</p>
    </div>
  );
}

function QuickAction({ icon: Icon, label, color, onClick }: { icon: any, label: string, color: string, onClick?: () => void }) {
  const colors: any = {
    emerald: 'hover:bg-emerald-50 hover:text-emerald-600 hover:border-emerald-200',
    blue: 'hover:bg-blue-50 hover:text-blue-600 hover:border-blue-200',
    amber: 'hover:bg-amber-50 hover:text-amber-600 hover:border-amber-200',
    purple: 'hover:bg-purple-50 hover:text-purple-600 hover:border-purple-200',
  };

  return (
    <button 
      onClick={onClick}
      className={`flex flex-col items-center justify-center p-6 bg-white border border-gray-100 rounded-xl transition-all ${colors[color]}`}
    >
      <Icon size={24} className="mb-2" />
      <span className="text-sm font-semibold">{label}</span>
    </button>
  );
}

function AddCustomerView({ onSave, onCancel }: { onSave: () => void, onCancel: () => void }) {
  const [formData, setFormData] = useState({ name: '', phone: '', address: '' });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await fetch('/api/customers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(formData)
    });
    onSave();
  };

  return (
    <div className="glass-panel p-8 max-w-xl mx-auto">
      <h3 className="text-xl font-bold text-gray-900 mb-6">Add New Customer</h3>
      <form onSubmit={handleSubmit} className="space-y-6">
        <div>
          <label className="block text-xs font-bold text-gray-400 uppercase mb-2">Customer Name</label>
          <input 
            required
            value={formData.name}
            onChange={e => setFormData({...formData, name: e.target.value})}
            className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none" 
            placeholder="e.g. John Doe"
          />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-gray-400 uppercase mb-2">Phone Number</label>
            <input 
              value={formData.phone}
              onChange={e => setFormData({...formData, phone: e.target.value})}
              className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none" 
              placeholder="e.g. 555-0199"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-gray-400 uppercase mb-2">Address</label>
            <input 
              value={formData.address}
              onChange={e => setFormData({...formData, address: e.target.value})}
              className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none" 
              placeholder="e.g. 123 Main St"
            />
          </div>
        </div>
        <div className="flex space-x-4 pt-4">
          <button type="submit" className="flex-1 bg-emerald-600 text-white py-4 rounded-xl font-bold hover:bg-emerald-700 transition-colors shadow-lg shadow-emerald-100">
            Save Customer
          </button>
          <button type="button" onClick={onCancel} className="flex-1 bg-gray-100 text-gray-600 py-4 rounded-xl font-bold hover:bg-gray-200 transition-colors">
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}

function AddSupplierView({ onSave, onCancel }: { onSave: () => void, onCancel: () => void }) {
  const [formData, setFormData] = useState({ name: '', contact_person: '', phone: '', email: '', address: '' });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await fetch('/api/suppliers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(formData)
    });
    onSave();
  };

  return (
    <div className="glass-panel p-8 max-w-2xl mx-auto">
      <h3 className="text-xl font-bold text-gray-900 mb-6">Add New Supplier</h3>
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-2 gap-6">
          <div className="col-span-2">
            <label className="block text-xs font-bold text-gray-400 uppercase mb-2">Supplier / Company Name</label>
            <input 
              required
              value={formData.name}
              onChange={e => setFormData({...formData, name: e.target.value})}
              className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none" 
              placeholder="e.g. Global Pharma Co."
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-gray-400 uppercase mb-2">Contact Person</label>
            <input 
              value={formData.contact_person}
              onChange={e => setFormData({...formData, contact_person: e.target.value})}
              className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none" 
              placeholder="e.g. Alice Smith"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-gray-400 uppercase mb-2">Phone Number</label>
            <input 
              value={formData.phone}
              onChange={e => setFormData({...formData, phone: e.target.value})}
              className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none" 
              placeholder="e.g. 555-0123"
            />
          </div>
          <div className="col-span-2">
            <label className="block text-xs font-bold text-gray-400 uppercase mb-2">Email Address</label>
            <input 
              type="email"
              value={formData.email}
              onChange={e => setFormData({...formData, email: e.target.value})}
              className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none" 
              placeholder="e.g. contact@globalpharma.com"
            />
          </div>
          <div className="col-span-2">
            <label className="block text-xs font-bold text-gray-400 uppercase mb-2">Office Address</label>
            <textarea 
              value={formData.address}
              onChange={e => setFormData({...formData, address: e.target.value})}
              className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none h-24" 
              placeholder="Full office address..."
            />
          </div>
        </div>
        <div className="flex space-x-4 pt-4">
          <button type="submit" className="flex-1 bg-emerald-600 text-white py-4 rounded-xl font-bold hover:bg-emerald-700 transition-colors shadow-lg shadow-emerald-100">
            Save Supplier
          </button>
          <button type="button" onClick={onCancel} className="flex-1 bg-gray-100 text-gray-600 py-4 rounded-xl font-bold hover:bg-gray-200 transition-colors">
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}

function AddMedicineView({ suppliers, onSave, onCancel }: { suppliers: Supplier[], onSave: () => void, onCancel: () => void }) {
  const [formData, setFormData] = useState({
    name: '',
    category: '',
    description: '',
    price: 0,
    stock_quantity: 0,
    expiry_date: '',
    supplier_id: ''
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await fetch('/api/medicines', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(formData)
    });
    onSave();
  };

  return (
    <div className="glass-panel p-8 max-w-2xl mx-auto">
      <h3 className="text-xl font-bold text-gray-900 mb-6">Add New Medicine</h3>
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-2 gap-6">
          <div className="col-span-2">
            <label className="block text-xs font-bold text-gray-400 uppercase mb-2">Medicine Name</label>
            <input 
              required
              value={formData.name}
              onChange={e => setFormData({...formData, name: e.target.value})}
              className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none" 
              placeholder="e.g. Aspirin 100mg"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-gray-400 uppercase mb-2">Category</label>
            <input 
              value={formData.category}
              onChange={e => setFormData({...formData, category: e.target.value})}
              className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none" 
              placeholder="e.g. Pain Reliever"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-gray-400 uppercase mb-2">Price</label>
            <input 
              type="number" 
              step="0.01"
              required
              value={formData.price}
              onChange={e => setFormData({...formData, price: Number(e.target.value)})}
              className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none" 
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-gray-400 uppercase mb-2">Stock Quantity</label>
            <input 
              type="number" 
              required
              value={formData.stock_quantity}
              onChange={e => setFormData({...formData, stock_quantity: Number(e.target.value)})}
              className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none" 
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-gray-400 uppercase mb-2">Expiry Date</label>
            <input 
              type="date" 
              required
              value={formData.expiry_date}
              onChange={e => setFormData({...formData, expiry_date: e.target.value})}
              className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none" 
            />
          </div>
          <div className="col-span-2">
            <label className="block text-xs font-bold text-gray-400 uppercase mb-2">Supplier</label>
            <select 
              value={formData.supplier_id}
              onChange={e => setFormData({...formData, supplier_id: Number(e.target.value)})}
              className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none"
            >
              <option value="">Select Supplier</option>
              {suppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
          <div className="col-span-2">
            <label className="block text-xs font-bold text-gray-400 uppercase mb-2">Description</label>
            <textarea 
              value={formData.description}
              onChange={e => setFormData({...formData, description: e.target.value})}
              className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none h-24" 
              placeholder="Optional description..."
            />
          </div>
        </div>
        <div className="flex space-x-4 pt-4">
          <button type="submit" className="flex-1 bg-emerald-600 text-white py-4 rounded-xl font-bold hover:bg-emerald-700 transition-colors shadow-lg shadow-emerald-100">
            Save Medicine
          </button>
          <button type="button" onClick={onCancel} className="flex-1 bg-gray-100 text-gray-600 py-4 rounded-xl font-bold hover:bg-gray-200 transition-colors">
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}

function InventoryView({ medicines, onAdd, onEdit, onDelete }: { medicines: Medicine[], onAdd: () => void, onEdit: (m: Medicine) => void, onDelete: (id: number) => void }) {
  return (
    <div className="glass-panel overflow-hidden">
      <div className="p-6 border-b border-gray-100 flex justify-between items-center">
        <h3 className="font-bold text-gray-900">Medicine Inventory</h3>
        <button 
          onClick={onAdd}
          className="bg-emerald-600 text-white px-4 py-2 rounded-lg flex items-center space-x-2 hover:bg-emerald-700 transition-colors"
        >
          <Plus size={18} />
          <span>Add Medicine</span>
        </button>
      </div>
      <div className="overflow-x-auto">
        <div className="grid grid-cols-7 col-header">
          <div className="col-span-2">Medicine Name</div>
          <div>Category</div>
          <div>Price</div>
          <div>Stock</div>
          <div>Expiry</div>
          <div className="text-right">Actions</div>
        </div>
        {medicines.length > 0 ? medicines.map(item => (
          <div key={item.id} className="grid grid-cols-7 data-row">
            <div className="col-span-2 font-semibold text-gray-900">{item.name}</div>
            <div className="text-gray-500 text-sm">{item.category}</div>
            <div className="data-value text-emerald-600 font-bold">{item.price.toFixed(2)}</div>
            <div className={`data-value font-bold ${item.stock_quantity < 10 ? 'text-rose-600' : 'text-gray-900'}`}>
              {item.stock_quantity}
            </div>
            <div className="text-gray-500 text-sm">{item.expiry_date}</div>
            <div className="flex justify-end space-x-2">
              <button type="button" onClick={() => onEdit(item)} className="p-1 text-gray-400 hover:text-blue-600 transition-colors"><Edit size={16} /></button>
              <button type="button" onClick={() => onDelete(item.id)} className="p-1 text-gray-400 hover:text-rose-600 transition-colors"><Trash2 size={16} /></button>
            </div>
          </div>
        )) : (
          <div className="p-12 text-center">
            <Package size={48} className="mx-auto text-gray-100 mb-4" />
            <p className="text-gray-400">No medicines found matching your criteria.</p>
          </div>
        )}
      </div>
    </div>
  );
}

function BillingView({ medicines, customers, onComplete, onPrint, onSuccess }: { 
  medicines: Medicine[], 
  customers: Customer[], 
  onComplete: () => void, 
  onPrint: (inv: Invoice) => void,
  onSuccess: () => void
}) {
  const [cart, setCart] = useState<InvoiceItem[]>([]);
  const [selectedCustomer, setSelectedCustomer] = useState<number | ''>('');
  const [searchTerm, setSearchTerm] = useState('');
  const [discount, setDiscount] = useState(0);

  const filteredMedicines = medicines.filter(m => 
    m.name.toLowerCase().includes(searchTerm.toLowerCase()) && m.stock_quantity > 0
  );

  const addToCart = (med: Medicine) => {
    const existing = cart.find(item => item.medicine_id === med.id);
    if (existing) {
      if (existing.quantity >= med.stock_quantity) return;
      setCart(cart.map(item => 
        item.medicine_id === med.id 
          ? { ...item, quantity: item.quantity + 1, subtotal: (item.quantity + 1) * item.unit_price } 
          : item
      ));
    } else {
      setCart([...cart, { 
        medicine_id: med.id, 
        name: med.name, 
        quantity: 1, 
        unit_price: med.price, 
        subtotal: med.price 
      }]);
    }
  };

  const removeFromCart = (id: number) => {
    setCart(cart.filter(item => item.medicine_id !== id));
  };

  const subtotal = cart.reduce((sum, item) => sum + item.subtotal, 0);
  const finalTotal = Math.max(0, subtotal - discount);

  const handleCheckout = async () => {
    if (cart.length === 0) return;
    
    const response = await fetch('/api/invoices', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customer_id: selectedCustomer || null,
        items: cart,
        total_amount: finalTotal,
        tax: 0,
        discount: discount
      })
    });

    if (response.ok) {
      const data = await response.json();
      // Fetch full invoice for printing
      const fullInvRes = await fetch(`/api/invoices/${data.id}`);
      const fullInv = await fullInvRes.json();
      
      setCart([]);
      setSelectedCustomer('');
      onComplete();
      onSuccess();
      
      // Automatically show print modal instead of confirm
      onPrint(fullInv);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
      {/* Product Selection */}
      <div className="lg:col-span-2 space-y-6">
        <div className="glass-panel p-6">
          <div className="flex items-center bg-gray-50 border border-gray-200 rounded-xl overflow-hidden focus-within:ring-2 focus-within:ring-emerald-500 mb-6 transition-all">
            <div className="pl-4 text-gray-400">
              <Search size={20} />
            </div>
            <input 
              type="text" 
              placeholder="Search medicine to add..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-3 pr-4 py-3 bg-transparent focus:outline-none w-full text-sm"
            />
            {searchTerm && (
              <button 
                onClick={() => setSearchTerm('')} 
                className="px-3 text-gray-400 hover:text-gray-600 transition-colors"
              >
                <X size={18} />
              </button>
            )}
            <button className="bg-emerald-600 text-white px-6 py-3 text-sm font-bold hover:bg-emerald-700 transition-colors border-l border-emerald-600">
              Search
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-h-[500px] overflow-y-auto pr-2">
            {filteredMedicines.map(med => (
              <button 
                key={med.id}
                onClick={() => addToCart(med)}
                className="flex items-center justify-between p-4 bg-white border border-gray-100 rounded-xl hover:border-emerald-500 hover:shadow-md transition-all group"
              >
                <div className="text-left">
                  <p className="font-bold text-gray-900">{med.name}</p>
                  <p className="text-xs text-gray-500">{med.category} • {med.stock_quantity} in stock</p>
                </div>
                <div className="flex items-center space-x-3">
                  <span className="font-bold text-emerald-600">{med.price.toFixed(2)}</span>
                  <div className="p-2 bg-emerald-50 text-emerald-600 rounded-lg group-hover:bg-emerald-600 group-hover:text-white transition-colors">
                    <Plus size={16} />
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Cart / Checkout */}
      <div className="space-y-6">
        <div className="glass-panel p-6 flex flex-col h-full min-h-[600px]">
          <h3 className="font-bold text-gray-900 mb-6 flex items-center">
            <ShoppingCart size={20} className="mr-2 text-emerald-600" />
            Current Order
          </h3>
          
          <div className="mb-6">
            <label className="block text-xs font-bold text-gray-400 uppercase mb-2">Customer (Optional)</label>
            <select 
              value={selectedCustomer}
              onChange={(e) => setSelectedCustomer(e.target.value ? Number(e.target.value) : '')}
              className="w-full p-2 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              <option value="">Walk-in Customer</option>
              {customers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>

          <div className="flex-1 overflow-y-auto space-y-4 mb-6">
            {cart.map(item => (
              <div key={item.medicine_id} className="flex justify-between items-start border-b border-gray-50 pb-4">
                <div>
                  <p className="text-sm font-bold text-gray-900">{item.name}</p>
                  <p className="text-xs text-gray-500">{item.quantity} x {item.unit_price.toFixed(2)}</p>
                </div>
                <div className="flex items-center space-x-3">
                  <span className="text-sm font-bold text-gray-900">{item.subtotal.toFixed(2)}</span>
                  <button onClick={() => removeFromCart(item.medicine_id)} className="text-gray-300 hover:text-rose-500">
                    <X size={14} />
                  </button>
                </div>
              </div>
            ))}
            {cart.length === 0 && (
              <div className="text-center py-12">
                <ShoppingCart size={48} className="mx-auto text-gray-100 mb-4" />
                <p className="text-gray-400 text-sm">Cart is empty</p>
              </div>
            )}
          </div>

          <div className="space-y-3 pt-6 border-t border-gray-100">
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Subtotal</span>
              <span className="font-medium text-gray-900">{subtotal.toFixed(2)}</span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-gray-500">Discount</span>
              <input 
                type="number" 
                min="0"
                value={discount} 
                onChange={(e) => setDiscount(Math.max(0, Number(e.target.value)))}
                className="w-20 p-1 text-right bg-gray-50 border border-gray-200 rounded focus:outline-none focus:ring-1 focus:ring-emerald-500 text-sm"
              />
            </div>
            <div className="flex justify-between text-lg font-bold pt-3 border-t border-gray-100">
              <span className="text-gray-900">Total</span>
              <span className="text-emerald-600">{finalTotal.toFixed(2)}</span>
            </div>
            <button 
              onClick={handleCheckout}
              disabled={cart.length === 0}
              className="w-full bg-emerald-600 text-white py-4 rounded-xl font-bold mt-6 hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-lg shadow-emerald-100"
            >
              Complete Sale
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function HistoryView({ invoices, onPrint, onDelete }: { invoices: Invoice[], onPrint: (id: number) => void, onDelete: (id: number) => void }) {
  return (
    <div className="glass-panel overflow-hidden">
      <div className="p-6 border-b border-gray-100">
        <h3 className="font-bold text-gray-900">Sales History</h3>
      </div>
      <div className="overflow-x-auto">
        <div className="grid grid-cols-7 col-header">
          <div>Invoice ID</div>
          <div className="col-span-2">Customer</div>
          <div>Date</div>
          <div>Amount</div>
          <div className="col-span-2 text-right">Actions</div>
        </div>
        {invoices.map(inv => (
          <div key={inv.id} className="grid grid-cols-7 data-row">
            <div className="data-value text-gray-400">#INV-{inv.id.toString().padStart(5, '0')}</div>
            <div className="col-span-2 font-semibold text-gray-900">{inv.customer_name || 'Walk-in Customer'}</div>
            <div className="text-gray-500 text-sm">{new Date(inv.created_at).toLocaleDateString()}</div>
            <div className="data-value text-emerald-600 font-bold">{inv.total_amount.toFixed(2)}</div>
            <div className="col-span-2 flex justify-end space-x-2">
              <button type="button" onClick={() => onPrint(inv.id)} className="text-gray-400 hover:text-emerald-600 p-1 transition-colors" title="Print Invoice">
                <Printer size={16} />
              </button>
              <button type="button" onClick={() => onDelete(inv.id)} className="text-gray-400 hover:text-rose-600 p-1 transition-colors" title="Delete Invoice">
                <Trash2 size={16} />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function CustomersView({ customers, onUpdate, onAdd, onEdit, onDelete }: { customers: Customer[], onUpdate: () => void, onAdd: () => void, onEdit: (c: Customer) => void, onDelete: (id: number) => void }) {
  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <button onClick={onAdd} className="bg-emerald-600 text-white px-4 py-2 rounded-lg flex items-center space-x-2 hover:bg-emerald-700 transition-colors">
          <Plus size={18} />
          <span>Add Customer</span>
        </button>
      </div>

      <div className="glass-panel overflow-hidden">
        <div className="grid grid-cols-4 col-header">
          <div>Name</div>
          <div>Phone</div>
          <div>Address</div>
          <div className="text-right">Actions</div>
        </div>
        {customers.length > 0 ? customers.map(c => (
          <div key={c.id} className="grid grid-cols-4 data-row">
            <div className="font-semibold text-gray-900">{c.name}</div>
            <div className="text-gray-500">{c.phone || '-'}</div>
            <div className="text-gray-500 truncate" title={c.address || ''}>{c.address || '-'}</div>
            <div className="flex justify-end space-x-2">
              <button type="button" onClick={() => onEdit(c)} className="p-1 text-gray-400 hover:text-blue-600 transition-colors"><Edit size={16} /></button>
              <button type="button" onClick={() => onDelete(c.id)} className="p-1 text-gray-400 hover:text-rose-600 transition-colors"><Trash2 size={16} /></button>
            </div>
          </div>
        )) : (
          <div className="p-12 text-center">
            <Users size={48} className="mx-auto text-gray-100 mb-4" />
            <p className="text-gray-400">No customers found.</p>
          </div>
        )}
      </div>
    </div>
  );
}

function SuppliersView({ suppliers, onUpdate, onAdd, onEdit, onDelete }: { suppliers: Supplier[], onUpdate: () => void, onAdd: () => void, onEdit: (s: Supplier) => void, onDelete: (id: number) => void }) {
  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <button onClick={onAdd} className="bg-emerald-600 text-white px-4 py-2 rounded-lg flex items-center space-x-2 hover:bg-emerald-700 transition-colors">
          <Plus size={18} />
          <span>Add Supplier</span>
        </button>
      </div>

      <div className="glass-panel overflow-hidden">
        <div className="grid grid-cols-4 col-header">
          <div>Company</div>
          <div>Address</div>
          <div>Phone</div>
          <div className="text-right">Actions</div>
        </div>
        {suppliers.map(s => (
          <div key={s.id} className="grid grid-cols-4 data-row">
            <div className="font-semibold text-gray-900">{s.name}</div>
            <div className="text-gray-500 truncate" title={s.address || ''}>{s.address || '-'}</div>
            <div className="text-gray-500">{s.phone || '-'}</div>
            <div className="flex justify-end space-x-2">
              <button type="button" onClick={() => onEdit(s)} className="p-1 text-gray-400 hover:text-blue-600 transition-colors"><Edit size={16} /></button>
              <button type="button" onClick={() => onDelete(s.id)} className="p-1 text-gray-400 hover:text-rose-600 transition-colors"><Trash2 size={16} /></button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function PrintInvoiceModal({ invoice, onClose }: { invoice: Invoice, onClose: () => void }) {
  const handlePrint = () => {
    window.focus();
    setTimeout(() => {
      window.print();
    }, 250);
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <motion.div 
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]"
      >
        <div className="p-4 border-b border-gray-100 flex justify-between items-center bg-gray-50 no-print">
          <div className="flex items-center space-x-3">
            <h3 className="font-bold text-gray-900">Invoice Preview</h3>
            <button 
              onClick={() => window.open(window.location.href, '_blank')}
              className="text-[10px] bg-emerald-50 text-emerald-700 px-2 py-1 rounded font-bold hover:bg-emerald-100 transition-colors"
              title="If printing doesn't work, try opening in a new tab"
            >
              PRINTING NOT WORKING?
            </button>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <X size={20} />
          </button>
        </div>
        
        <div className="flex-1 overflow-y-auto p-8 print-area bg-white">
          <div className="flex justify-between items-start mb-8">
            <div>
              <h1 className="text-2xl font-bold text-emerald-600 mb-1">PHARMAFLOW</h1>
              <p className="text-xs text-gray-500 uppercase tracking-widest font-bold">Pharmacy Management System</p>
            </div>
            <div className="text-right">
              <h2 className="text-xl font-bold text-gray-900">INVOICE</h2>
              <p className="text-sm text-gray-500">#INV-{invoice.id.toString().padStart(5, '0')}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-8 mb-8 border-t border-b border-gray-100 py-6">
            <div>
              <p className="text-xs font-bold text-gray-400 uppercase mb-2">Billed To</p>
              <p className="font-bold text-gray-900">{invoice.customer_name || 'Walk-in Customer'}</p>
              {invoice.customer_phone && <p className="text-sm text-gray-500">{invoice.customer_phone}</p>}
              {invoice.customer_address && <p className="text-sm text-gray-500">{invoice.customer_address}</p>}
            </div>
            <div className="text-right">
              <p className="text-xs font-bold text-gray-400 uppercase mb-2">Invoice Date</p>
              <p className="font-bold text-gray-900">{new Date(invoice.created_at).toLocaleDateString()}</p>
              <p className="text-sm text-gray-500">{new Date(invoice.created_at).toLocaleTimeString()}</p>
            </div>
          </div>

          <table className="w-full mb-8">
            <thead>
              <tr className="border-b-2 border-gray-900 text-left">
                <th className="py-3 text-xs font-bold uppercase">Medicine</th>
                <th className="py-3 text-xs font-bold uppercase text-center">Qty</th>
                <th className="py-3 text-xs font-bold uppercase text-right">Unit Price</th>
                <th className="py-3 text-xs font-bold uppercase text-right">Subtotal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {invoice.items?.map((item, idx) => (
                <tr key={idx}>
                  <td className="py-4 font-medium text-gray-900">{item.medicine_name}</td>
                  <td className="py-4 text-center text-gray-600">{item.quantity}</td>
                  <td className="py-4 text-right text-gray-600">{item.unit_price.toFixed(2)}</td>
                  <td className="py-4 text-right font-bold text-gray-900">{item.subtotal.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="flex justify-end">
            <div className="w-64 space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Subtotal</span>
                <span className="font-medium text-gray-900">{(invoice.total_amount + invoice.discount).toFixed(2)}</span>
              </div>
              {invoice.discount > 0 && (
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Discount</span>
                  <span className="font-medium text-rose-600">-{invoice.discount.toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between text-xl font-bold pt-3 border-t-2 border-gray-900">
                <span>Total</span>
                <span className="text-emerald-600">{invoice.total_amount.toFixed(2)}</span>
              </div>
            </div>
          </div>

          <div className="mt-12 pt-8 border-t border-gray-100 text-center">
            <p className="text-sm text-gray-500 mb-1">Thank you for your business!</p>
            <p className="text-xs text-gray-400">Please keep this receipt for your records.</p>
          </div>
        </div>

        <div className="p-6 bg-gray-50 border-t border-gray-100 flex space-x-4 no-print">
          <button 
            onClick={handlePrint}
            className="flex-1 bg-emerald-600 text-white py-3 rounded-xl font-bold flex items-center justify-center space-x-2 hover:bg-emerald-700 transition-all"
          >
            <Printer size={20} />
            <span>Print Receipt</span>
          </button>
          <button 
            onClick={onClose}
            className="flex-1 bg-white border border-gray-200 text-gray-600 py-3 rounded-xl font-bold hover:bg-gray-50 transition-all"
          >
            Close
          </button>
        </div>
      </motion.div>
    </div>
  );
}

function MedicineModal({ medicine, suppliers, onClose, onSave }: { medicine: Medicine | null, suppliers: Supplier[], onClose: () => void, onSave: () => void }) {
  const [formData, setFormData] = useState({
    name: medicine?.name || '',
    category: medicine?.category || '',
    description: medicine?.description || '',
    price: medicine?.price || 0,
    stock_quantity: medicine?.stock_quantity || 0,
    expiry_date: medicine?.expiry_date || '',
    supplier_id: medicine?.supplier_id || ''
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const url = medicine ? `/api/medicines/${medicine.id}` : '/api/medicines';
    const method = medicine ? 'PUT' : 'POST';
    
    await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(formData)
    });
    
    onSave();
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <motion.div 
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden"
      >
        <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-emerald-600 text-white">
          <h3 className="text-xl font-bold">{medicine ? 'Edit Medicine' : 'Add New Medicine'}</h3>
          <button onClick={onClose} className="hover:bg-white/20 p-1 rounded-lg transition-colors">
            <X size={24} />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="block text-xs font-bold text-gray-400 uppercase mb-1">Medicine Name</label>
              <input 
                required
                value={formData.name}
                onChange={e => setFormData({...formData, name: e.target.value})}
                className="w-full p-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none" 
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-400 uppercase mb-1">Category</label>
              <input 
                value={formData.category}
                onChange={e => setFormData({...formData, category: e.target.value})}
                className="w-full p-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none" 
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-400 uppercase mb-1">Price</label>
              <input 
                type="number" 
                step="0.01"
                required
                value={formData.price}
                onChange={e => setFormData({...formData, price: Number(e.target.value)})}
                className="w-full p-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none" 
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-400 uppercase mb-1">Initial Stock</label>
              <input 
                type="number" 
                required
                value={formData.stock_quantity}
                onChange={e => setFormData({...formData, stock_quantity: Number(e.target.value)})}
                className="w-full p-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none" 
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-400 uppercase mb-1">Expiry Date</label>
              <input 
                type="date" 
                required
                value={formData.expiry_date}
                onChange={e => setFormData({...formData, expiry_date: e.target.value})}
                className="w-full p-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none" 
              />
            </div>
            <div className="col-span-2">
              <label className="block text-xs font-bold text-gray-400 uppercase mb-1">Supplier</label>
              <select 
                value={formData.supplier_id}
                onChange={e => setFormData({...formData, supplier_id: Number(e.target.value)})}
                className="w-full p-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none"
              >
                <option value="">Select Supplier</option>
                {suppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
          </div>
          <div className="pt-6 flex space-x-3">
            <button type="submit" className="flex-1 bg-emerald-600 text-white py-3 rounded-xl font-bold hover:bg-emerald-700 transition-colors">
              {medicine ? 'Update Medicine' : 'Save Medicine'}
            </button>
            <button type="button" onClick={onClose} className="flex-1 bg-gray-100 text-gray-600 py-3 rounded-xl font-bold hover:bg-gray-200 transition-colors">
              Cancel
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}

function DeleteConfirmModal({ type, onConfirm, onCancel }: { type: string, onConfirm: () => void, onCancel: () => void }) {
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[60] p-4">
      <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden p-6 text-center">
        <div className="w-16 h-16 bg-rose-50 text-rose-600 rounded-full flex items-center justify-center mx-auto mb-4">
          <AlertTriangle size={32} />
        </div>
        <h3 className="text-xl font-bold text-gray-900 mb-2">Confirm Delete</h3>
        <p className="text-gray-500 mb-8">Are you sure you want to delete this {type}? This action cannot be undone.</p>
        <div className="flex space-x-3">
          <button onClick={onConfirm} className="flex-1 bg-rose-600 text-white py-3 rounded-xl font-bold hover:bg-rose-700 transition-colors">Delete</button>
          <button onClick={onCancel} className="flex-1 bg-gray-100 text-gray-600 py-3 rounded-xl font-bold hover:bg-gray-200 transition-colors">Cancel</button>
        </div>
      </motion.div>
    </div>
  );
}

function CustomerModal({ customer, onClose, onSave }: { customer: Customer, onClose: () => void, onSave: () => void }) {
  const [formData, setFormData] = useState({
    name: customer.name,
    phone: customer.phone || '',
    address: customer.address || ''
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await fetch(`/api/customers/${customer.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(formData)
    });
    onSave();
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
        <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-emerald-600 text-white">
          <h3 className="text-xl font-bold">Edit Customer</h3>
          <button onClick={onClose} className="hover:bg-white/20 p-1 rounded-lg transition-colors"><X size={24} /></button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-bold text-gray-400 uppercase mb-1">Customer Name</label>
            <input required value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="w-full p-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none" />
          </div>
          <div>
            <label className="block text-xs font-bold text-gray-400 uppercase mb-1">Phone</label>
            <input value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})} className="w-full p-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none" />
          </div>
          <div>
            <label className="block text-xs font-bold text-gray-400 uppercase mb-1">Address</label>
            <input value={formData.address} onChange={e => setFormData({...formData, address: e.target.value})} className="w-full p-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none" />
          </div>
          <div className="pt-6 flex space-x-3">
            <button type="submit" className="flex-1 bg-emerald-600 text-white py-3 rounded-xl font-bold hover:bg-emerald-700 transition-colors">Update Customer</button>
            <button type="button" onClick={onClose} className="flex-1 bg-gray-100 text-gray-600 py-3 rounded-xl font-bold hover:bg-gray-200 transition-colors">Cancel</button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}

function SupplierModal({ supplier, onClose, onSave }: { supplier: Supplier, onClose: () => void, onSave: () => void }) {
  const [formData, setFormData] = useState({
    name: supplier.name,
    contact_person: supplier.contact_person || '',
    phone: supplier.phone || '',
    email: supplier.email || '',
    address: supplier.address || ''
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await fetch(`/api/suppliers/${supplier.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(formData)
    });
    onSave();
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden">
        <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-emerald-600 text-white">
          <h3 className="text-xl font-bold">Edit Supplier</h3>
          <button onClick={onClose} className="hover:bg-white/20 p-1 rounded-lg transition-colors"><X size={24} /></button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-bold text-gray-400 uppercase mb-1">Company Name</label>
            <input required value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="w-full p-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-gray-400 uppercase mb-1">Contact Person</label>
              <input value={formData.contact_person} onChange={e => setFormData({...formData, contact_person: e.target.value})} className="w-full p-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none" />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-400 uppercase mb-1">Phone</label>
              <input value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})} className="w-full p-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-bold text-gray-400 uppercase mb-1">Email</label>
            <input type="email" value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} className="w-full p-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none" />
          </div>
          <div>
            <label className="block text-xs font-bold text-gray-400 uppercase mb-1">Address</label>
            <textarea value={formData.address} onChange={e => setFormData({...formData, address: e.target.value})} className="w-full p-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none h-20" />
          </div>
          <div className="pt-6 flex space-x-3">
            <button type="submit" className="flex-1 bg-emerald-600 text-white py-3 rounded-xl font-bold hover:bg-emerald-700 transition-colors">Update Supplier</button>
            <button type="button" onClick={onClose} className="flex-1 bg-gray-100 text-gray-600 py-3 rounded-xl font-bold hover:bg-gray-200 transition-colors">Cancel</button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}
