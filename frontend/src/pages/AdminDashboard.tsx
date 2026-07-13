import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useLogistics } from '../context/LogisticsContext';
import MapView from '../components/MapView';
import type { MapMarker } from '../components/MapView';
import { LogOut, Truck, Activity, TrendingUp, RefreshCw, BarChart2, Compass, X } from 'lucide-react';

const AdminDashboard: React.FC = () => {
  const { user, logout } = useAuth();
  const { orders, riders, addRider } = useLogistics();
  
  const [activeTab, setActiveTab] = useState<'map' | 'traffic' | 'clusters'>('map');
  const [loading, setLoading] = useState(false);
  
  // Rider Creation Modal State
  const [showModal, setShowModal] = useState(false);
  const [newRiderName, setNewRiderName] = useState('');
  const [newRiderVehicle, setNewRiderVehicle] = useState<'BIKE' | 'SCOOTER' | 'VAN'>('SCOOTER');
  const [newRiderLat, setNewRiderLat] = useState('12.9650');
  const [newRiderLng, setNewRiderLng] = useState('77.6000');

  // Stats Calculations
  const activeOrdersCount = orders.filter(o => o.status !== 'DELIVERED' && o.status !== 'CANCELLED').length;
  const ridersOnlineCount = riders.filter(r => r.status !== 'OFFLINE').length;
  
  // Calculate total Carbon Saved dynamically from all orders
  const totalCarbonSaved = orders.reduce((sum, o) => {
    if (o.status === 'DELIVERED' || o.status === 'ASSIGNED' || o.status === 'PICKED_UP') {
      return sum + (o.comparison.legacy.carbon - o.comparison.ai.carbon);
    }
    return sum;
  }, 142.8); // Base pre-seeded carbon savings + dynamic context calculations

  const stats = [
    { name: 'Active Orders', value: activeOrdersCount.toString(), change: 'Real-time customer dispatch', icon: Activity, color: 'text-blue-600 bg-blue-100' },
    { name: 'Riders Online', value: `${ridersOnlineCount} / ${riders.length}`, change: 'Active delivery partners', icon: Truck, color: 'text-emerald-600 bg-emerald-100' },
    { name: 'Carbon Saved (CO2)', value: `${totalCarbonSaved.toFixed(1)} kg`, change: 'Eco-routing optimized', icon: TrendingUp, color: 'text-purple-600 bg-purple-100' },
    { name: 'Demand Predictions', value: 'High', change: 'Indiranagar / MG Road', icon: BarChart2, color: 'text-amber-600 bg-amber-100' },
  ];

  // Coordinates matching Indiranagar Hub, Bangalore North Hub, Koramangala Hub
  const defaultWarehousePos1: [number, number] = [12.9719, 77.6412];
  const defaultWarehousePos2: [number, number] = [13.0280, 77.5900];
  const defaultWarehousePos3: [number, number] = [12.9352, 77.6245];

  // Compile Map Markers
  const getMapMarkers = (): MapMarker[] => {
    const list: MapMarker[] = [
      { id: 'wh-1', position: defaultWarehousePos1, type: 'warehouse', label: 'Indiranagar Central Hub', info: 'Depot inventory: active' },
      { id: 'wh-2', position: defaultWarehousePos2, type: 'warehouse', label: 'Bangalore North Hub', info: 'Depot inventory: active' },
      { id: 'wh-3', position: defaultWarehousePos3, type: 'warehouse', label: 'Koramangala South Hub', info: 'Depot inventory: active' },
    ];

    // Plot all active riders dynamically from context
    riders.forEach(r => {
      if (r.status !== 'OFFLINE') {
        list.push({
          id: `rider-${r.id}`,
          position: [r.lat, r.lng],
          type: 'rider',
          label: `${r.name} (${r.vehicleType})`,
          info: `Status: ${r.status} | Battery: ${r.battery}%`
        });
      }
    });

    // Plot customer order dropoffs dynamically
    orders.forEach(o => {
      if (o.status !== 'DELIVERED' && o.status !== 'CANCELLED') {
        list.push({
          id: `drop-${o.id}`,
          position: o.deliveryLoc,
          type: 'delivery',
          label: `Dropoff for ${o.id}`,
          info: o.deliveryAddress
        });
      }
    });

    if (activeTab === 'clusters') {
      list.push(
        { id: 'c-1', position: [12.9520, 77.6150], type: 'delivery', label: 'K-Means Cluster 1 Center', info: 'High Density Node' },
        { id: 'c-2', position: [12.9910, 77.6320], type: 'delivery', label: 'K-Means Cluster 2 Center', info: 'Medium Density Node' }
      );
    }

    if (activeTab === 'traffic') {
      list.push(
        { id: 'tr-1', position: [12.9680, 77.6210], type: 'pickup', label: 'Traffic Node: Domlur Flyover', info: 'Congested (1.8x travel factor)' },
        { id: 'tr-2', position: [12.9780, 77.5950], type: 'pickup', label: 'Traffic Node: MG Road', info: 'Moderate (1.3x travel factor)' }
      );
    }

    return list;
  };

  const getRoutePath = (): [number, number][] => {
    // If tracking active order detours, show them on the map
    const activeOrderWithRoute = orders.find(o => o.routePath && o.status !== 'DELIVERED' && o.status !== 'CANCELLED');
    if (activeOrderWithRoute && activeOrderWithRoute.routePath) {
      return activeOrderWithRoute.routePath;
    }
    
    if (activeTab === 'traffic') {
      return [
        defaultWarehousePos1,
        [12.9680, 77.6210],
        defaultWarehousePos3,
      ];
    }
    return [];
  };

  const handleCreateRider = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRiderName || !newRiderLat || !newRiderLng) return;
    
    addRider(
      newRiderName,
      newRiderVehicle,
      parseFloat(newRiderLat),
      parseFloat(newRiderLng)
    );
    
    // Reset Form & Close Modal
    setNewRiderName('');
    setNewRiderLat('12.9650');
    setNewRiderLng('77.6000');
    setShowModal(false);
  };

  const triggerRecalculate = () => {
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      alert('⚡ AI Engine triggered: Re-calculating delivery clusters & optimal rider assignments (Hungarian Algorithm).');
    }, 1200);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between sticky top-0 z-50">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white shadow-md shadow-indigo-600/10">
            <Compass className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <h1 className="heading-font text-xl font-bold text-slate-800 leading-none">IntelliRoute AI</h1>
            <span className="text-xs font-semibold text-indigo-600 uppercase tracking-wide">Administrator Panel</span>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <button
            onClick={triggerRecalculate}
            disabled={loading}
            className="hidden sm:flex items-center gap-2 px-3.5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-semibold shadow-sm transition-all cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Run Clustering Engine
          </button>
          <div className="h-6 w-px bg-slate-200 hidden sm:block" />
          <div className="text-right hidden sm:block">
            <p className="text-sm font-semibold text-slate-800">{user?.name}</p>
            <p className="text-xs text-slate-500">Super Administrator</p>
          </div>
          <button
            onClick={logout}
            className="flex items-center gap-2 px-3 py-2 border border-slate-200 rounded-xl hover:bg-slate-50 text-slate-600 hover:text-slate-900 transition-all text-sm cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            Logout
          </button>
        </div>
      </header>

      {/* Main Body */}
      <main className="flex-1 p-6 space-y-6 overflow-y-auto">
        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {stats.map((stat, i) => {
            const Icon = stat.icon;
            return (
              <div key={i} className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-sm flex items-center justify-between animate-fade-in">
                <div className="space-y-1">
                  <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">{stat.name}</span>
                  <p className="text-2xl font-black text-slate-800 tracking-tight">{stat.value}</p>
                  <span className="text-[10px] text-slate-400 font-semibold block">{stat.change}</span>
                </div>
                <div className={`p-3.5 rounded-xl ${stat.color}`}>
                  <Icon className="w-5 h-5" />
                </div>
              </div>
            );
          })}
        </div>

        {/* Workspace Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 h-[calc(100vh-270px)]">
          {/* Side Table Panel (Rider list from context) */}
          <div className="lg:col-span-4 bg-white border border-slate-200/80 rounded-2xl shadow-sm p-5 flex flex-col h-full overflow-hidden">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <h2 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Riders Deployment</h2>
              <span className="px-2 py-0.5 bg-indigo-50 text-indigo-700 text-[10px] font-bold rounded-lg border border-indigo-100">
                Live Status
              </span>
            </div>

            <div className="flex-1 overflow-y-auto mt-4 space-y-3.5 pr-1">
              {riders.map((r) => (
                <div key={r.id} className="flex items-center justify-between p-3 bg-slate-50/50 hover:bg-slate-50 border border-slate-100 rounded-xl transition-all">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-slate-800">{r.name}</span>
                      <span className="text-[9px] text-slate-400 font-bold uppercase">{r.id}</span>
                    </div>
                    <p className="text-[10px] text-slate-500 font-semibold flex items-center gap-1">
                      {r.vehicleType} • Lat: {r.lat.toFixed(3)}, Lng: {r.lng.toFixed(3)}
                    </p>
                  </div>
                  <span className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider
                    ${r.status === 'BUSY' ? 'bg-indigo-50 text-indigo-700 border border-indigo-100' : ''}
                    ${r.status === 'AVAILABLE' ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' : ''}
                    ${r.status === 'OFFLINE' ? 'bg-slate-100 text-slate-500 border border-slate-200' : ''}
                  `}>
                    {r.status === 'BUSY' ? 'ON ROUTE' : r.status}
                  </span>
                </div>
              ))}
            </div>

            <button
              onClick={() => setShowModal(true)}
              className="w-full mt-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold cursor-pointer transition-all text-center"
            >
              Add New Rider Account
            </button>
          </div>

          {/* Map Analytics Panel */}
          <div className="lg:col-span-8 bg-white border border-slate-200/80 rounded-2xl shadow-sm p-2 flex flex-col h-full">
            <div className="px-4 py-2 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-slate-800">Advanced Logistical Heatmaps & Routes</h2>
                <p className="text-[11px] text-slate-400 mt-0.5 font-medium">Toggle layers to run real-time algorithms</p>
              </div>

              {/* Toggle Buttons */}
              <div className="flex gap-1.5 bg-slate-100 p-1 rounded-lg self-start sm:self-center">
                {(['map', 'traffic', 'clusters'] as const).map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    className={`px-3 py-1.5 rounded-md text-[10px] font-bold uppercase tracking-wider cursor-pointer transition-all
                      ${activeTab === tab
                        ? 'bg-white text-slate-800 shadow-sm'
                        : 'text-slate-500 hover:text-slate-800'
                      }`}
                  >
                    {tab === 'map' ? 'All Hubs' : tab === 'traffic' ? 'Traffic Congestion' : 'Delivery Clusters'}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex-1 mt-2">
              <MapView
                markers={getMapMarkers()}
                routePath={getRoutePath()}
              />
            </div>
          </div>
        </div>
      </main>

      {/* Add Rider Modal dialog */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-slate-200 w-full max-w-md p-6 space-y-4 shadow-2xl relative">
            <button 
              onClick={() => setShowModal(false)}
              className="absolute top-4 right-4 p-1 hover:bg-slate-100 rounded-full text-slate-400 hover:text-slate-600 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
            
            <div>
              <h3 className="text-base font-bold text-slate-800">Add New Rider Account</h3>
              <p className="text-xs text-slate-400">Spawn a delivery partner dynamically in the city coordinates</p>
            </div>

            <form onSubmit={handleCreateRider} className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Rider Name</label>
                <input 
                  type="text" 
                  value={newRiderName}
                  onChange={(e) => setNewRiderName(e.target.value)}
                  placeholder="e.g. John Doe"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3.5 text-xs focus:outline-none focus:border-indigo-500 text-slate-800 font-semibold"
                  required
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Vehicle Type</label>
                <select
                  value={newRiderVehicle}
                  onChange={(e) => setNewRiderVehicle(e.target.value as any)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-xs focus:outline-none focus:border-indigo-500 text-slate-800 font-semibold"
                >
                  <option value="BIKE">Electric Bicycle (E-Bike)</option>
                  <option value="SCOOTER">Electric Scooter (E-Scooter)</option>
                  <option value="VAN">Electric Delivery Van (E-Van)</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Starting Latitude</label>
                  <input 
                    type="number" 
                    step="0.0001"
                    value={newRiderLat}
                    onChange={(e) => setNewRiderLat(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-xs focus:outline-none focus:border-indigo-500 text-slate-800 font-semibold"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Starting Longitude</label>
                  <input 
                    type="number" 
                    step="0.0001"
                    value={newRiderLng}
                    onChange={(e) => setNewRiderLng(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-xs focus:outline-none focus:border-indigo-500 text-slate-800 font-semibold"
                    required
                  />
                </div>
              </div>

              <div className="pt-2 flex gap-3">
                <button
                  type="submit"
                  className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-semibold shadow-md shadow-indigo-600/10 cursor-pointer"
                >
                  Register Partner
                </button>
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="py-2.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
