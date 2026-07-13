import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import MapView from '../components/MapView';
import type { MapMarker } from '../components/MapView';
import { LogOut, Truck, Activity, TrendingUp, RefreshCw, BarChart2, Compass } from 'lucide-react';

interface RiderStat {
  id: string;
  name: string;
  vehicle: string;
  battery: number;
  status: 'DELIVERING' | 'IDLE' | 'OFFLINE';
  lastLat: number;
  lastLng: number;
}

const AdminDashboard: React.FC = () => {
  const { user, logout } = useAuth();
  const [activeTab, setActiveTab] = useState<'map' | 'traffic' | 'clusters'>('map');
  const [loading, setLoading] = useState(false);

  // System Stats
  const stats = [
    { name: 'Active Orders', value: '42', change: '+12% from last hour', icon: Activity, color: 'text-blue-600 bg-blue-100' },
    { name: 'Riders Online', value: '18 / 24', change: '8 Currently on route', icon: Truck, color: 'text-emerald-600 bg-emerald-100' },
    { name: 'Carbon Saved (CO2)', value: '142.8 kg', change: 'Electric vehicle mileage', icon: TrendingUp, color: 'text-purple-600 bg-purple-100' },
    { name: 'Demand Predictions', value: 'High', change: 'Koramangala/Indiranagar', icon: BarChart2, color: 'text-amber-600 bg-amber-100' },
  ];

  // Mock Rider Positions
  const riders: RiderStat[] = [
    { id: 'RD-01', name: 'Rohan Sharma', vehicle: 'E-Scooter', battery: 84, status: 'DELIVERING', lastLat: 12.9820, lastLng: 77.6080 },
    { id: 'RD-02', name: 'Kartik Iyer', vehicle: 'E-Bike', battery: 92, status: 'IDLE', lastLat: 12.9680, lastLng: 77.6350 },
    { id: 'RD-03', name: 'Zeeshan Ali', vehicle: 'Electric Van', battery: 61, status: 'DELIVERING', lastLat: 12.9420, lastLng: 77.6180 },
    { id: 'RD-04', name: 'Sneha Reddy', vehicle: 'E-Scooter', battery: 42, status: 'OFFLINE', lastLat: 13.0150, lastLng: 77.5890 },
  ];

  // Coordinates matching Indiranagar Hub, Bangalore North Hub, Koramangala Hub
  const defaultWarehousePos1: [number, number] = [12.9719, 77.6412];
  const defaultWarehousePos2: [number, number] = [13.0280, 77.5900];
  const defaultWarehousePos3: [number, number] = [12.9352, 77.6245];

  // Compile Map Markers
  const getMapMarkers = (): MapMarker[] => {
    const list: MapMarker[] = [
      { id: 'wh-1', position: defaultWarehousePos1, type: 'warehouse', label: 'Indiranagar Central Hub', info: 'Inventory: 420 items' },
      { id: 'wh-2', position: defaultWarehousePos2, type: 'warehouse', label: 'Bangalore North Hub', info: 'Inventory: 280 items' },
      { id: 'wh-3', position: defaultWarehousePos3, type: 'warehouse', label: 'Koramangala South Hub', info: 'Inventory: 510 items' },
    ];

    // Add online riders to map
    riders.forEach(r => {
      if (r.status !== 'OFFLINE') {
        list.push({
          id: `rider-${r.id}`,
          position: [r.lastLat, r.lastLng],
          type: 'rider',
          label: `${r.name} (${r.vehicle})`,
          info: `Battery/Fuel: ${r.battery}% | Status: ${r.status}`
        });
      }
    });

    if (activeTab === 'clusters') {
      // Add cluster centers as delivery markers
      list.push(
        { id: 'c-1', position: [12.9520, 77.6150], type: 'delivery', label: 'K-Means Cluster 1 Center', info: 'Density: High | 14 deliveries' },
        { id: 'c-2', position: [12.9910, 77.6320], type: 'delivery', label: 'K-Means Cluster 2 Center', info: 'Density: Medium | 8 deliveries' }
      );
    }

    if (activeTab === 'traffic') {
      // Add congestion locations
      list.push(
        { id: 'tr-1', position: [12.9680, 77.6210], type: 'pickup', label: 'Traffic Node: Domlur Flyover', info: 'Status: HIGH CONGESTION (1.8x delay)' },
        { id: 'tr-2', position: [12.9780, 77.5950], type: 'pickup', label: 'Traffic Node: MG Road', info: 'Status: MODERATE (1.2x delay)' }
      );
    }

    return list;
  };

  const getRoutePath = (): [number, number][] => {
    // If visualizing clusters or traffic, show routing links
    if (activeTab === 'traffic') {
      return [
        defaultWarehousePos1, // Indiranagar
        [12.9680, 77.6210],    // Traffic node
        defaultWarehousePos3, // Koramangala
      ];
    }
    if (activeTab === 'clusters') {
      return [
        defaultWarehousePos1,
        [12.9520, 77.6150],
        defaultWarehousePos3,
      ];
    }
    return [];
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
              <div key={i} className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-sm flex items-center justify-between">
                <div className="space-y-1">
                  <span className="text-xs text-slate-500 font-semibold uppercase tracking-wider">{stat.name}</span>
                  <p className="text-2xl font-bold text-slate-800">{stat.value}</p>
                  <span className="text-[10px] text-slate-400 font-medium block">{stat.change}</span>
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
          {/* Side Table Panel (Rider lists) (4/12 grid span) */}
          <div className="lg:col-span-4 bg-white border border-slate-200/80 rounded-2xl shadow-sm p-5 flex flex-col h-full overflow-hidden">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider">Riders Deployment</h2>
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
                      <span className="text-[9px] text-slate-400 font-semibold uppercase">{r.id}</span>
                    </div>
                    <p className="text-[10px] text-slate-500 font-medium flex items-center gap-1">
                      {r.vehicle} • {r.battery}% Battery
                    </p>
                  </div>
                  <span className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider
                    ${r.status === 'DELIVERING' ? 'bg-indigo-50 text-indigo-700 border border-indigo-100' : ''}
                    ${r.status === 'IDLE' ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' : ''}
                    ${r.status === 'OFFLINE' ? 'bg-slate-100 text-slate-500 border border-slate-200' : ''}
                  `}>
                    {r.status}
                  </span>
                </div>
              ))}
            </div>

            <button
              onClick={() => alert('Add Rider Interface: Create Rider account schema integration.')}
              className="w-full mt-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-semibold cursor-pointer transition-all text-center"
            >
              Add New Rider Account
            </button>
          </div>

          {/* Map Analytics Panel (8/12 grid span) */}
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
    </div>
  );
};

export default AdminDashboard;
