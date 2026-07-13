import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useLogistics } from '../context/LogisticsContext';
import MapView from '../components/MapView';
import type { MapMarker } from '../components/MapView';
import { LogOut, ShieldAlert, Sparkles, Fuel, ToggleLeft, ToggleRight, Coffee, Compass } from 'lucide-react';

const RiderDashboard: React.FC = () => {
  const { user, logout } = useAuth();
  const { 
    orders, 
    riders, 
    updateRiderStatus, 
    completeOrder, 
    triggerRerouteSim, 
    resetRerouteSim 
  } = useLogistics();

  const [breakStatus, setBreakStatus] = useState(false);
  const [safetyMode, setSafetyMode] = useState(false);

  // Match the logged-in user to a rider record in our context, fallback to the first rider
  const currentRider = riders.find(r => r.name.toLowerCase().includes(user?.name.toLowerCase() || '')) || riders[0];
  
  // Get active order assigned to this rider (assigned or picked up)
  const activeOrder = orders.find(o => 
    o.riderId === currentRider.id && 
    o.status !== 'DELIVERED' && 
    o.status !== 'CANCELLED'
  );



  const handleComplete = () => {
    if (activeOrder) {
      completeOrder(activeOrder.id);
      logSim('LOGISTICS: Delivery successfully completed.');
    }
  };

  const handleSOS = () => {
    alert('🚨 EMERGENCY SIGNAL DISPATCHED! Dispatch center and police notified with your current coordinates: [' + currentRider.lat + ', ' + currentRider.lng + ']. Stay in place.');
  };

  // Sim logs local viewer fallback if no logs on order yet
  const [localLogs, setLocalLogs] = useState<string[]>([
    '[SYSTEM] Simulation Engine Ready.',
    '[SYSTEM] Accept an order to trigger reroutes.'
  ]);

  const logSim = (msg: string) => {
    setLocalLogs(prev => [...prev.slice(-6), `[${new Date().toLocaleTimeString()}] ${msg}`]);
  };

  const handleTriggerSim = (type: string) => {
    if (!activeOrder) return;
    
    if (type === 'TRAFFIC') {
      const trafficRoute: [number, number][] = [
        [currentRider.lat, currentRider.lng],
        [activeOrder.pickupLoc[0] + 0.004, activeOrder.pickupLoc[1] - 0.004],
        activeOrder.pickupLoc,
        activeOrder.deliveryLoc
      ];
      triggerRerouteSim(activeOrder.id, 'TRAFFIC', [
        `[${new Date().toLocaleTimeString()}] CONGESTION: Gridlock detected on primary road.`,
        `[${new Date().toLocaleTimeString()}] AI Decision: Computing A* traffic bypass.`,
        `[${new Date().toLocaleTimeString()}] PATH UPDATE: Traffic detoured successfully.`
      ], trafficRoute, activeOrder.comparison.ai.eta + 4);
    } else if (type === 'ACCIDENT') {
      const accidentRoute: [number, number][] = [
        [currentRider.lat, currentRider.lng],
        activeOrder.pickupLoc,
        [activeOrder.pickupLoc[0] + (activeOrder.deliveryLoc[0] - activeOrder.pickupLoc[0])/2 + 0.008, activeOrder.pickupLoc[1] + (activeOrder.deliveryLoc[1] - activeOrder.pickupLoc[1])/2 + 0.008],
        activeOrder.deliveryLoc
      ];
      triggerRerouteSim(activeOrder.id, 'ACCIDENT', [
        `[${new Date().toLocaleTimeString()}] ROAD BLOCK: Collision reported at Halasuru corridor.`,
        `[${new Date().toLocaleTimeString()}] AI Decision: Bypassing roadblock area.`,
        `[${new Date().toLocaleTimeString()}] PATH UPDATE: Emergency detour loaded.`
      ], accidentRoute, activeOrder.comparison.ai.eta + 6);
    } else if (type === 'RAIN') {
      const rainRoute = activeOrder.routePath || [
        [currentRider.lat, currentRider.lng],
        activeOrder.pickupLoc,
        activeOrder.deliveryLoc
      ];
      triggerRerouteSim(activeOrder.id, 'RAIN', [
        `[${new Date().toLocaleTimeString()}] WEATHER: Sudden downpour warning.`,
        `[${new Date().toLocaleTimeString()}] AI Decision: Speed multiplier set to 0.6x.`,
        `[${new Date().toLocaleTimeString()}] Warning: Roads slippery. ETA +8 mins.`
      ], rainRoute, activeOrder.comparison.ai.eta + 8);
    } else if (type === 'NEW_ORDER') {
      const waypointRoute: [number, number][] = [
        [currentRider.lat, currentRider.lng],
        activeOrder.pickupLoc,
        [12.9680, 77.6350], // Waypoint
        activeOrder.deliveryLoc
      ];
      triggerRerouteSim(activeOrder.id, 'NEW_ORDER', [
        `[${new Date().toLocaleTimeString()}] ORDER ASSIGNED: Waypoint parcel insert.`,
        `[${new Date().toLocaleTimeString()}] AI Decision: Optimizing TSP multi-stop sequence.`,
        `[${new Date().toLocaleTimeString()}] PATH UPDATE: Waypoint loaded.`
      ], waypointRoute, activeOrder.comparison.ai.eta + 5);
    }
  };

  const handleResetSim = () => {
    if (!activeOrder) return;
    resetRerouteSim(activeOrder.id, 'Restored original routing.');
  };

  // Compile Map Markers
  const getMapMarkers = (): MapMarker[] => {
    const list: MapMarker[] = [
      {
        id: 'rider-self',
        position: [currentRider.lat, currentRider.lng],
        type: 'rider',
        label: `${currentRider.name} (You)`,
        info: `Vehicle: ${currentRider.vehicleType} | Fuel: ${currentRider.fuel}L`
      }
    ];

    if (activeOrder) {
      list.push({
        id: 'job-pickup',
        position: activeOrder.pickupLoc,
        type: 'pickup',
        label: 'Pickup Hub',
        info: activeOrder.pickupAddress
      });
      list.push({
        id: 'job-delivery',
        position: activeOrder.deliveryLoc,
        type: 'delivery',
        label: 'Customer Dropoff',
        info: activeOrder.deliveryAddress
      });

      if (activeOrder.simEvent === 'ACCIDENT') {
        list.push({
          id: 'sim-accident',
          position: [12.9690, 77.6220],
          type: 'delivery',
          label: '🚨 ROAD BLOCK: Accident',
          info: 'Bypass active'
        });
      }

      if (activeOrder.simEvent === 'NEW_ORDER') {
        list.push({
          id: 'sim-new-order',
          position: [12.9680, 77.6350],
          type: 'pickup',
          label: '📦 Extra Waypoint (Multi-Stop)',
          info: 'Added package hub'
        });
      }
    }

    return list;
  };

  const getRoutePath = (): [number, number][] => {
    if (!activeOrder || !activeOrder.routePath) return [];
    return activeOrder.routePath;
  };

  const logsToRender = activeOrder?.simLogs || localLogs;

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
            <p className="text-sm font-semibold text-white">{currentRider.name}</p>
            <p className="text-xs text-slate-400">{currentRider.vehicleType} Partner</p>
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
          <div className="bg-slate-950 border border-slate-800 rounded-2xl p-6 space-y-4 shrink-0">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-400">Status Console</h2>
              <span className={`h-3 w-3 rounded-full animate-pulse
                ${currentRider.status === 'AVAILABLE' ? 'bg-emerald-500' : ''}
                ${currentRider.status === 'BUSY' ? 'bg-amber-500' : ''}
                ${currentRider.status === 'OFFLINE' ? 'bg-rose-500' : ''}
              `} />
            </div>

            <div className="grid grid-cols-3 gap-2">
              {(['AVAILABLE', 'BUSY', 'OFFLINE'] as const).map(s => (
                <button
                  key={s}
                  onClick={() => updateRiderStatus(currentRider.id, s)}
                  className={`py-2 px-1 rounded-xl text-xs font-semibold border transition-all cursor-pointer text-center
                    ${currentRider.status === s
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
                <span className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider">Current Battery</span>
                <span className="text-lg font-bold text-white mt-1 flex items-center gap-1.5">
                  <Fuel className="w-4 h-4 text-emerald-400" />
                  {currentRider.battery}%
                </span>
                <span className="text-[9px] text-slate-400 mt-1 font-semibold">Fuel: {currentRider.fuel} Liters</span>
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
          {activeOrder ? (
            <div className="bg-slate-950 border border-slate-800 rounded-2xl p-6 space-y-4 shrink-0">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-400">Order: {activeOrder.id}</span>
                <span className="px-2 py-0.5 bg-blue-500/10 text-blue-400 text-[10px] font-bold rounded border border-blue-500/20">
                  {activeOrder.comparison.ai.distance} km trip
                </span>
              </div>

              <div>
                <h3 className="text-white font-bold text-base">Assigned Dispatch</h3>
                <p className="text-xs text-slate-400 mt-1">Pickup: <span className="text-slate-300 font-medium">{activeOrder.pickupAddress}</span></p>
                <p className="text-xs text-slate-400 mt-1">Delivery: <span className="text-slate-300 font-medium">{activeOrder.deliveryAddress}</span></p>
              </div>

              <div className="space-y-3 pt-2">
                <div className="p-3 bg-slate-900 border border-slate-800 rounded-xl space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Payout:</span>
                    <span className="font-bold text-emerald-400">₹{activeOrder.price}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Weight:</span>
                    <span className="font-semibold text-slate-200">{activeOrder.weight} kg</span>
                  </div>
                </div>

                <button
                  onClick={handleComplete}
                  className="w-full py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl font-semibold text-xs cursor-pointer shadow-lg shadow-blue-600/10 transition-all text-center"
                >
                  Complete Delivery
                </button>
              </div>
            </div>
          ) : (
            <div className="bg-slate-950 border border-slate-800 rounded-2xl p-6 text-center py-8 shrink-0">
              <p className="text-sm text-slate-400 font-display">Waiting for next dispatch assignment...</p>
              <div className="w-6 h-6 border-2 border-slate-800 border-t-emerald-500 rounded-full animate-spin mx-auto mt-4" />
            </div>
          )}

          {/* Safety & SOS Panel */}
          <div className="bg-slate-950 border border-slate-800 rounded-2xl p-6 space-y-4 shrink-0">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-400">Safety Center</h2>
              <ShieldAlert className="w-5 h-5 text-rose-500 animate-pulse" />
            </div>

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
          <div className="bg-slate-950 border border-slate-800 rounded-2xl p-6 space-y-4 shrink-0">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-400">AI Routing Simulator</h2>
            
            <div className="grid grid-cols-2 gap-2 text-xs">
              <button
                type="button"
                disabled={!activeOrder}
                onClick={() => handleTriggerSim('TRAFFIC')}
                className={`py-2 rounded-lg font-bold border transition-colors cursor-pointer text-center disabled:opacity-50 disabled:cursor-not-allowed
                  ${activeOrder && activeOrder.simEvent === 'TRAFFIC' ? 'bg-amber-600/20 text-amber-400 border-amber-500/30' : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'}`}
              >
                Traffic Jam
              </button>
              <button
                type="button"
                disabled={!activeOrder}
                onClick={() => handleTriggerSim('ACCIDENT')}
                className={`py-2 rounded-lg font-bold border transition-colors cursor-pointer text-center disabled:opacity-50 disabled:cursor-not-allowed
                  ${activeOrder && activeOrder.simEvent === 'ACCIDENT' ? 'bg-rose-600/20 text-rose-400 border-rose-500/30' : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'}`}
              >
                Road Accident
              </button>
              <button
                type="button"
                disabled={!activeOrder}
                onClick={() => handleTriggerSim('RAIN')}
                className={`py-2 rounded-lg font-bold border transition-colors cursor-pointer text-center disabled:opacity-50 disabled:cursor-not-allowed
                  ${activeOrder && activeOrder.simEvent === 'RAIN' ? 'bg-blue-600/20 text-blue-400 border-blue-500/30' : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'}`}
              >
                Downpour (Rain)
              </button>
              <button
                type="button"
                disabled={!activeOrder}
                onClick={() => handleTriggerSim('NEW_ORDER')}
                className={`py-2 rounded-lg font-bold border transition-colors cursor-pointer text-center disabled:opacity-50 disabled:cursor-not-allowed
                  ${activeOrder && activeOrder.simEvent === 'NEW_ORDER' ? 'bg-emerald-600/20 text-emerald-400 border-emerald-500/30' : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'}`}
              >
                New Waypoint
              </button>
            </div>

            {activeOrder && activeOrder.simEvent && (
              <button
                onClick={handleResetSim}
                className="w-full py-2 bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-xl text-xs font-bold text-slate-300 transition-all cursor-pointer text-center"
              >
                Reset Event
              </button>
            )}

            {/* Terminal log output */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 h-36 font-mono text-[10px] text-emerald-400 overflow-y-auto space-y-1 scrollbar-thin">
              {logsToRender.map((log, i) => (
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
