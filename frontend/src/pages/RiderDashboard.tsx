import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import MapView from '../components/MapView';
import type { MapMarker } from '../components/MapView';
import { LogOut, Check, X, ShieldAlert, Sparkles, Fuel, ToggleLeft, ToggleRight, PhoneCall, Coffee, Compass } from 'lucide-react';

interface MockJob {
  id: string;
  customerName: string;
  phone: string;
  pickup: string;
  delivery: string;
  price: number;
  distance: number; // km
  status: 'PENDING' | 'ACCEPTED' | 'DELIVERED';
}

const RiderDashboard: React.FC = () => {
  const { user, logout } = useAuth();
  
  // Rider Profile States
  const [riderStatus, setRiderStatus] = useState<'AVAILABLE' | 'BUSY' | 'OFFLINE'>('AVAILABLE');
  const [fuel, setFuel] = useState(4.2); // Liters
  const [safetyMode, setSafetyMode] = useState(false);
  const [breakStatus, setBreakStatus] = useState(false);

  // Simulation States
  const [simEvent, setSimEvent] = useState<string | null>(null);
  const [simLogs, setSimLogs] = useState<string[]>([
    '[SYSTEM] Simulation Engine Ready.',
    '[SYSTEM] Choose a dynamic trigger to recalculate routes.'
  ]);

  const logSim = (msg: string) => {
    setSimLogs(prev => [...prev.slice(-8), `[${new Date().toLocaleTimeString()}] ${msg}`]);
  };

  const handleTriggerSim = (type: string) => {
    setSimEvent(type);
    if (type === 'TRAFFIC') {
      logSim('CONGESTION: Heavy gridlock on primary road.');
      logSim('AI DECISION: Running A* reroute to bypass traffic.');
      logSim('PATH UPDATE: Traffic detoured successfully.');
    } else if (type === 'ACCIDENT') {
      logSim('COLLISION: Road block reported at Halasuru corridor.');
      logSim('AI DECISION: Detouring route around roadblock.');
      logSim('PATH UPDATE: Detour computed. Safety index priority: ON.');
    } else if (type === 'RAIN') {
      logSim('WEATHER: Sudden heavy downpour warning.');
      logSim('AI DECISION: Throttle speeds to 0.6x. Fuel usage +20%.');
      logSim('SYSTEM ALERT: Increased road hazards. Stay safe.');
    } else if (type === 'NEW_ORDER') {
      logSim('ORDER ASSIGNED: Secondary dropoff waypoint insert.');
      logSim('AI DECISION: Dynamic TSP path insertion via Indiranagar.');
      logSim('PATH UPDATE: Waypoint active. Multi-stop path loaded.');
    }
  };

  const handleResetSim = () => {
    setSimEvent(null);
    logSim('SYSTEM: Restored original direct delivery route.');
  };

  // Active Job Offer State
  const [activeJob, setActiveJob] = useState<MockJob | null>({
    id: 'DEL-4903',
    customerName: 'Shashi Kiran',
    phone: '+91 99887 76655',
    pickup: 'Indiranagar Warehouse Hub',
    delivery: 'RMZ Millenia, Halasuru, Bangalore',
    price: 180.00,
    distance: 4.8,
    status: 'PENDING'
  });

  const handleAccept = () => {
    if (activeJob) {
      setActiveJob({ ...activeJob, status: 'ACCEPTED' });
      setRiderStatus('BUSY');
    }
  };

  const handleReject = () => {
    setActiveJob(null);
    setRiderStatus('AVAILABLE');
  };

  const handleComplete = () => {
    if (activeJob) {
      // Calculate fuel deduction
      // fuel used = distance / mileage * traffic factor (assume mileage is 40 km/L, traffic factor 1.25)
      const fuelUsed = (activeJob.distance / 40) * 1.25;
      setFuel(prev => Math.max(0.1, parseFloat((prev - fuelUsed).toFixed(2))));
      setActiveJob(null);
      setRiderStatus('AVAILABLE');
    }
  };

  const handleRefuel = () => {
    setFuel(7.5); // Refuel to capacity
  };

  const handleSOS = () => {
    alert('🚨 EMERGENCY ALREADY DETECTED! Police & dispatch notified, sharing live coordinates. Stay calm.');
  };

  // Coordinates matching Indiranagar Warehouse, Halasuru Destination, and Rider current pos
  const defaultRiderPos: [number, number] = [12.9610, 77.6120];
  const defaultWarehousePos: [number, number] = [12.9719, 77.6412]; // Indiranagar
  const defaultDeliveryPos: [number, number] = [12.9750, 77.6250]; // Halasuru

  // Map Markers
  const getMapMarkers = (): MapMarker[] => {
    const list: MapMarker[] = [
      {
        id: 'rider-self',
        position: defaultRiderPos,
        type: 'rider',
        label: `${user?.name || 'Rider'} (You)`,
        info: `Status: ${riderStatus} | Fuel: ${fuel}L`
      }
    ];

    if (activeJob) {
      list.push({
        id: 'job-pickup',
        position: defaultWarehousePos,
        type: 'pickup',
        label: 'Pickup Hub',
        info: activeJob.pickup
      });
      list.push({
        id: 'job-delivery',
        position: defaultDeliveryPos,
        type: 'delivery',
        label: 'Customer Dropoff',
        info: activeJob.delivery
      });

      if (simEvent === 'ACCIDENT') {
        list.push({
          id: 'sim-accident',
          position: [12.9690, 77.6220],
          type: 'delivery',
          label: '🚨 ROAD BLOCK: Accident',
          info: 'Detour active'
        });
      }

      if (simEvent === 'NEW_ORDER') {
        list.push({
          id: 'sim-new-order',
          position: [12.9680, 77.6350],
          type: 'pickup',
          label: '📦 Extra Waypoint (Multi-Stop)',
          info: 'High demand dispatch'
        });
      }
    }

    return list;
  };

  const getRoutePath = (): [number, number][] => {
    if (!activeJob || activeJob.status !== 'ACCEPTED') return [];
    
    if (simEvent === 'TRAFFIC') {
      return [
        defaultRiderPos,
        [12.9650, 77.6200],
        [12.9730, 77.6350],
        defaultWarehousePos,
        defaultDeliveryPos
      ];
    }
    
    if (simEvent === 'ACCIDENT') {
      return [
        defaultRiderPos,
        [12.9600, 77.6250],
        [12.9700, 77.6450],
        defaultWarehousePos,
        defaultDeliveryPos
      ];
    }
    
    if (simEvent === 'NEW_ORDER') {
      return [
        defaultRiderPos,
        defaultWarehousePos,
        [12.9680, 77.6350],
        defaultDeliveryPos
      ];
    }

    return [
      defaultRiderPos,
      defaultWarehousePos,
      defaultDeliveryPos
    ];
  };

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col">
      {/* Header */}
      <header className="bg-slate-950 border-b border-slate-800 px-6 py-4 flex items-center justify-between sticky top-0 z-50">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-emerald-600 rounded-xl flex items-center justify-center text-white shadow-lg shadow-emerald-500/10">
            <Compass className="w-5 h-5 animate-spin-slow" />
          </div>
          <div>
            <h1 className="heading-font text-xl font-bold text-white leading-none">IntelliRoute AI</h1>
            <span className="text-xs font-semibold text-emerald-500 uppercase tracking-wide">Rider Dashboard</span>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="text-right hidden sm:block">
            <p className="text-sm font-semibold text-white">{user?.name}</p>
            <p className="text-xs text-slate-400">ID: {user?.id.substring(0, 8)}</p>
          </div>
          <button
            onClick={logout}
            className="flex items-center gap-2 px-3 py-2 border border-slate-800 rounded-xl hover:bg-slate-900 text-slate-400 hover:text-white transition-all text-sm cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            Logout
          </button>
        </div>
      </header>

      {/* Grid */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 p-6 h-[calc(100vh-73px)]">
        {/* Left Column (Rider Controls) */}
        <div className="lg:col-span-4 flex flex-col gap-6 overflow-y-auto pr-2">
          {/* Status & Diagnostic Card */}
          <div className="bg-slate-950 border border-slate-800 rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-400">Status Console</h2>
              <span className={`h-3 w-3 rounded-full animate-pulse
                ${riderStatus === 'AVAILABLE' ? 'bg-emerald-500' : ''}
                ${riderStatus === 'BUSY' ? 'bg-amber-500' : ''}
                ${riderStatus === 'OFFLINE' ? 'bg-rose-500' : ''}
              `} />
            </div>

            <div className="grid grid-cols-3 gap-2">
              {(['AVAILABLE', 'BUSY', 'OFFLINE'] as const).map(s => (
                <button
                  key={s}
                  onClick={() => setRiderStatus(s)}
                  className={`py-2 px-1 rounded-xl text-xs font-semibold border transition-all cursor-pointer text-center
                    ${riderStatus === s
                      ? 'bg-emerald-600/10 border-emerald-500 text-emerald-400'
                      : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                >
                  {s.charAt(0) + s.slice(1).toLowerCase()}
                </button>
              ))}
            </div>

            {/* Diagnostics Stats */}
            <div className="grid grid-cols-2 gap-4 pt-2">
              <div className="bg-slate-900 border border-slate-800/80 rounded-xl p-3.5 flex flex-col">
                <span className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider">Current Fuel</span>
                <span className="text-lg font-bold text-white mt-1 flex items-center gap-1.5">
                  <Fuel className="w-4 h-4 text-emerald-400" />
                  {fuel} L
                </span>
                <button
                  onClick={handleRefuel}
                  className="text-[10px] text-emerald-400 hover:underline mt-2 self-start font-semibold cursor-pointer"
                >
                  Refuel Tank
                </button>
              </div>

              <div className="bg-slate-900 border border-slate-800/80 rounded-xl p-3.5 flex flex-col justify-between">
                <span className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider">Break Timer</span>
                <button
                  onClick={() => setBreakStatus(!breakStatus)}
                  className={`mt-2 py-1.5 px-3 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer
                    ${breakStatus
                      ? 'bg-amber-600/20 text-amber-400 border border-amber-500/30'
                      : 'bg-slate-800 text-slate-300 border border-slate-700/50 hover:bg-slate-700'
                    }`}
                >
                  <Coffee className="w-3.5 h-3.5" />
                  {breakStatus ? 'On Break' : 'Request Break'}
                </button>
              </div>
            </div>
          </div>

          {/* Active Job Panel */}
          {activeJob ? (
            <div className="bg-slate-950 border border-slate-800 rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-400">Order: {activeJob.id}</span>
                <span className="px-2 py-0.5 bg-blue-500/10 text-blue-400 text-[10px] font-bold rounded border border-blue-500/20">
                  {activeJob.distance} km trip
                </span>
              </div>

              <div>
                <h3 className="text-white font-bold text-base">New Job Offer</h3>
                <p className="text-xs text-slate-400 mt-1">Pickup: <span className="text-slate-300 font-medium">{activeJob.pickup}</span></p>
                <p className="text-xs text-slate-400 mt-1">Delivery: <span className="text-slate-300 font-medium">{activeJob.delivery}</span></p>
              </div>

              {activeJob.status === 'PENDING' ? (
                <div className="grid grid-cols-2 gap-3 pt-2">
                  <button
                    onClick={handleAccept}
                    className="py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-semibold text-xs flex items-center justify-center gap-1.5 cursor-pointer shadow-md shadow-emerald-600/10"
                  >
                    <Check className="w-4 h-4" /> Accept Job
                  </button>
                  <button
                    onClick={handleReject}
                    className="py-2.5 bg-slate-900 border border-slate-800 text-slate-400 hover:bg-slate-800 rounded-xl font-semibold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <X className="w-4 h-4" /> Reject Job
                  </button>
                </div>
              ) : (
                <div className="space-y-4 pt-2">
                  <div className="p-3 bg-slate-900 border border-slate-800 rounded-xl space-y-2 text-xs">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Customer:</span>
                      <span className="font-semibold text-white">{activeJob.customerName}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-slate-400">Phone:</span>
                      <a href={`tel:${activeJob.phone}`} className="text-emerald-400 font-semibold flex items-center gap-1 hover:underline">
                        <PhoneCall className="w-3.5 h-3.5" /> Call Customer
                      </a>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Payout:</span>
                      <span className="font-bold text-emerald-400">₹{activeJob.price}</span>
                    </div>
                  </div>

                  <button
                    onClick={handleComplete}
                    className="w-full py-3 bg-blue-600 hover:bg-blue-500 text-white rounded-xl font-semibold text-sm cursor-pointer shadow-lg shadow-blue-600/10 transition-all text-center"
                  >
                    Complete Delivery
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="bg-slate-950 border border-slate-800 rounded-2xl p-6 text-center py-8">
              <p className="text-sm text-slate-400">Waiting for next AI assignment...</p>
              <div className="w-6 h-6 border-2 border-slate-800 border-t-emerald-500 rounded-full animate-spin mx-auto mt-4" />
            </div>
          )}

          {/* Safety & SOS Panel */}
          <div className="bg-slate-950 border border-slate-800 rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-400">Safety Center</h2>
              <ShieldAlert className="w-5 h-5 text-rose-500 animate-pulse" />
            </div>

            {/* Women Safety Mode Toggle */}
            <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl flex items-center justify-between">
              <div>
                <h3 className="text-xs font-bold text-white flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                  Women Safety Mode
                </h3>
                <p className="text-[10px] text-slate-500 mt-1 max-w-[170px]">Reroutes paths through highly illuminated, crowd-dense, & low-crime paths.</p>
              </div>
              <button
                onClick={() => setSafetyMode(!safetyMode)}
                className="text-slate-400 hover:text-white transition-colors cursor-pointer"
              >
                {safetyMode ? (
                  <ToggleRight className="w-10 h-10 text-emerald-500" />
                ) : (
                  <ToggleLeft className="w-10 h-10 text-slate-500" />
                )}
              </button>
            </div>

            <button
              onClick={handleSOS}
              className="w-full py-3 bg-red-600 hover:bg-red-500 text-white font-extrabold rounded-xl text-sm shadow-lg shadow-red-600/20 cursor-pointer transition-all border border-red-500 text-center tracking-wide"
            >
              🚨 ACTIVATE RIDER SOS
            </button>
          </div>

          {/* AI Routing Simulator Console */}
          <div className="bg-slate-950 border border-slate-800 rounded-2xl p-6 space-y-4">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-400">AI Routing Simulator</h2>
            
            <div className="grid grid-cols-2 gap-2 text-xs">
              <button
                onClick={() => handleTriggerSim('TRAFFIC')}
                className={`py-2 rounded-lg font-bold border transition-colors cursor-pointer text-center
                  ${simEvent === 'TRAFFIC' ? 'bg-amber-600/20 text-amber-400 border-amber-500/30' : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'}`}
              >
                Traffic Jam
              </button>
              <button
                onClick={() => handleTriggerSim('ACCIDENT')}
                className={`py-2 rounded-lg font-bold border transition-colors cursor-pointer text-center
                  ${simEvent === 'ACCIDENT' ? 'bg-rose-600/20 text-rose-400 border-rose-500/30' : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'}`}
              >
                Road Accident
              </button>
              <button
                onClick={() => handleTriggerSim('RAIN')}
                className={`py-2 rounded-lg font-bold border transition-colors cursor-pointer text-center
                  ${simEvent === 'RAIN' ? 'bg-blue-600/20 text-blue-400 border-blue-500/30' : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'}`}
              >
                Downpour (Rain)
              </button>
              <button
                onClick={() => handleTriggerSim('NEW_ORDER')}
                className={`py-2 rounded-lg font-bold border transition-colors cursor-pointer text-center
                  ${simEvent === 'NEW_ORDER' ? 'bg-emerald-600/20 text-emerald-400 border-emerald-500/30' : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'}`}
              >
                New Waypoint
              </button>
            </div>

            {simEvent && (
              <button
                onClick={handleResetSim}
                className="w-full py-2 bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-xl text-xs font-bold text-slate-300 transition-all cursor-pointer text-center"
              >
                Reset Event
              </button>
            )}

            {/* Terminal log output */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 h-36 font-mono text-[10px] text-emerald-400 overflow-y-auto space-y-1 scrollbar-thin">
              {simLogs.map((log, i) => (
                <div key={i} className="leading-relaxed whitespace-pre-wrap">{log}</div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: Live Map Navigation */}
        <div className="lg:col-span-8 bg-slate-950 border border-slate-800 rounded-2xl p-2 flex flex-col h-full">
          <div className="px-4 py-2 border-b border-slate-800 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-white">Interactive Rider Route Guidance</h2>
              <p className="text-[11px] text-slate-500 mt-0.5">Rider tracking & multi-objective route visualization</p>
            </div>
            {safetyMode && (
              <span className="text-xs text-emerald-400 font-semibold flex items-center gap-1 bg-emerald-500/10 border border-emerald-500/25 px-2 py-0.5 rounded-lg animate-pulse">
                Safety Priority Active
              </span>
            )}
          </div>
          <div className="flex-1 mt-2">
            <MapView
              markers={getMapMarkers()}
              routePath={getRoutePath()}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default RiderDashboard;
