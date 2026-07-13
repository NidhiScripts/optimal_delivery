import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useLogistics } from '../context/LogisticsContext';
import MapView from '../components/MapView';
import type { MapMarker } from '../components/MapView';
import { LogOut, Package, MapPin, Navigation, Clock, CreditCard, CheckCircle, Compass, Zap, Award } from 'lucide-react';

const ComparisonBar: React.FC<{ 
  label: string; 
  aiValue: string | number; 
  legacyValue: string | number; 
  unit: string;
  isLowerBetter?: boolean;
  pctDifference: number;
  metricType?: 'time' | 'carbon' | 'safety' | 'fuel';
}> = ({ label, aiValue, legacyValue, unit, isLowerBetter = true, pctDifference }) => {
  const diffColor = 'text-emerald-500';
  
  return (
    <div className="bg-slate-50 border border-slate-100/80 rounded-xl p-3.5 space-y-2">
      <div className="flex justify-between items-center text-xs">
        <span className="font-bold text-slate-700 uppercase tracking-wide">{label}</span>
        <span className={`font-extrabold ${diffColor} text-[11px] bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-100/50`}>
          {pctDifference}% {isLowerBetter ? 'Reduced' : 'Improved'}
        </span>
      </div>

      <div className="space-y-1.5">
        {/* AI Optimized Stat */}
        <div className="space-y-0.5">
          <div className="flex justify-between text-[11px]">
            <span className="font-semibold text-blue-600 flex items-center gap-1">
              <Zap className="w-3 h-3 animate-pulse" /> IntelliRoute AI
            </span>
            <span className="font-bold text-slate-800">{aiValue} {unit}</span>
          </div>
          <div className="w-full bg-slate-200/60 h-2 rounded-full overflow-hidden">
            <div 
              className="bg-blue-500 h-full rounded-full transition-all duration-500" 
              style={{ width: `${Math.min(100, Math.max(10, (Number(aiValue) / Math.max(1, Number(legacyValue))) * 100))}%` }}
            />
          </div>
        </div>

        {/* Legacy Stat */}
        <div className="space-y-0.5">
          <div className="flex justify-between text-[11px]">
            <span className="text-slate-400 font-medium">Standard Legacy Route</span>
            <span className="font-bold text-slate-500">{legacyValue} {unit}</span>
          </div>
          <div className="w-full bg-slate-200/60 h-2 rounded-full overflow-hidden">
            <div className="bg-slate-400 h-full rounded-full" style={{ width: '100%' }} />
          </div>
        </div>
      </div>
    </div>
  );
};

const CustomerDashboard: React.FC = () => {
  const { user, logout } = useAuth();
  const { orders, placeOrder, cancelOrder } = useLogistics();
  
  // Placement State
  const [pickupAddress, setPickupAddress] = useState('Indiranagar Warehouse, Bangalore');
  const [deliveryAddress, setDeliveryAddress] = useState('gopalan mall');
  const [weight, setWeight] = useState(2.5);
  const [placing, setPlacing] = useState(false);
  
  // Selected tracking state
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);

  // Active user's orders filter (exclude cancelled/delivered from main tracking view if desired, but here we list all user orders)
  const activeOrdersList = orders.filter(o => o.status !== 'CANCELLED');
  const trackingOrder = orders.find(o => o.id === (selectedOrderId || (activeOrdersList[0]?.id)));

  const handlePlaceOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pickupAddress || !deliveryAddress) return;
    setPlacing(true);
    
    setTimeout(() => {
      placeOrder(pickupAddress, deliveryAddress, weight);
      setPlacing(false);
    }, 800);
  };

  // Compile Map Markers for all active orders
  const getMapMarkers = (): MapMarker[] => {
    const list: MapMarker[] = [
      {
        id: 'wh-north',
        position: [13.0280, 77.5900],
        type: 'warehouse',
        label: 'Bangalore North Hub',
        info: 'Active logistics hub'
      },
      {
        id: 'wh-indiranagar',
        position: [12.9719, 77.6412],
        type: 'warehouse',
        label: 'Indiranagar Hub (Central)',
        info: 'Standard dispatch hub'
      },
      {
        id: 'wh-koramangala',
        position: [12.9352, 77.6245],
        type: 'warehouse',
        label: 'Koramangala Hub (South)',
        info: 'Logistics center'
      }
    ];

    // Plot all active orders
    activeOrdersList.forEach((order) => {
      const isSelected = trackingOrder?.id === order.id;
      const suffix = isSelected ? ' (Selected)' : '';

      list.push({
        id: `order-pickup-${order.id}`,
        position: order.pickupLoc,
        type: 'pickup',
        label: `Pickup ${order.id}${suffix}`,
        info: order.pickupAddress
      });
      list.push({
        id: `order-delivery-${order.id}`,
        position: order.deliveryLoc,
        type: 'delivery',
        label: `Dropoff ${order.id}${suffix}`,
        info: order.deliveryAddress
      });

      if (order.riderLocation) {
        list.push({
          id: `order-rider-${order.id}`,
          position: order.riderLocation,
          type: 'rider',
          label: `${order.riderName || 'Rider'} for ${order.id}`,
          info: `Speed Optimized | ETA: ${order.eta} mins`
        });
      }
    });

    return list;
  };

  const getRoutePath = (): [number, number][] => {
    if (!trackingOrder || !trackingOrder.routePath) return [];
    return trackingOrder.routePath;
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Top Header */}
      <header className="bg-white border-b border-slate-200/80 px-6 py-4 flex items-center justify-between sticky top-0 z-50">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center text-white shadow-md shadow-blue-600/10">
            <Compass className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <h1 className="heading-font text-xl font-bold text-slate-800 leading-none">IntelliRoute AI</h1>
            <span className="text-xs font-semibold text-blue-600 uppercase tracking-wide">Customer Dashboard</span>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="text-right hidden sm:block">
            <p className="text-sm font-semibold text-slate-800">{user?.name}</p>
            <p className="text-xs text-slate-500">{user?.email}</p>
          </div>
          <button
            onClick={logout}
            className="flex items-center gap-2 px-3 py-2 border border-slate-200 rounded-xl hover:bg-slate-50 text-slate-600 hover:text-slate-900 transition-all text-sm cursor-pointer font-medium font-display"
          >
            <LogOut className="w-4 h-4" />
            Logout
          </button>
        </div>
      </header>

      {/* Main Grid Content */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 p-6 h-[calc(100vh-73px)]">
        {/* Left Column (Actions & Order list) */}
        <div className="lg:col-span-4 flex flex-col gap-6 overflow-y-auto pr-2">
          {/* Booking Form (Always Open) */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm shrink-0">
            <div className="flex items-center gap-2 mb-4">
              <Package className="w-5 h-5 text-blue-600" />
              <h2 className="text-base font-bold text-slate-800">Place Delivery Order</h2>
            </div>

            <form onSubmit={handlePlaceOrder} className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Pickup Hub / Address</label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
                    <MapPin className="w-4 h-4" />
                  </span>
                  <input
                    type="text"
                    value={pickupAddress}
                    onChange={(e) => setPickupAddress(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 pl-9 pr-4 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-blue-500"
                    placeholder="e.g. Indiranagar Hub"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Delivery Destination</label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
                    <Navigation className="w-4 h-4" />
                  </span>
                  <input
                    type="text"
                    value={deliveryAddress}
                    onChange={(e) => setDeliveryAddress(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 pl-9 pr-4 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-blue-500"
                    placeholder="e.g. RV College or Gopalan Mall"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Weight (kg)</label>
                  <input
                    type="number"
                    value={weight}
                    onChange={(e) => setWeight(parseFloat(e.target.value))}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl py-1.5 px-3 text-xs text-slate-800 focus:outline-none focus:border-blue-500"
                    step="0.1"
                    min="0.1"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Estimated Cost</label>
                  <div className="w-full bg-slate-100/50 border border-slate-200 rounded-xl py-1.5 px-3 text-xs font-bold text-slate-700 flex items-center">
                    ₹{(45 + weight * 12).toFixed(2)}
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={placing}
                className="w-full py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl font-bold text-xs shadow-sm transition-all cursor-pointer disabled:opacity-50"
              >
                {placing ? 'AI Dispatching Rider...' : 'Place Order & Pay'}
              </button>
            </form>
          </div>

          {/* Active Orders List */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm shrink-0">
            <h2 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-3">Active Deliveries ({activeOrdersList.length})</h2>
            
            {activeOrdersList.length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-4">No active orders. Place one above to track!</p>
            ) : (
              <div className="space-y-2.5 max-h-56 overflow-y-auto pr-1">
                {activeOrdersList.map((o) => {
                  const isSelected = trackingOrder?.id === o.id;
                  return (
                    <button
                      key={o.id}
                      onClick={() => setSelectedOrderId(o.id)}
                      className={`w-full flex items-center justify-between p-3 border rounded-xl transition-all text-left cursor-pointer
                        ${isSelected
                          ? 'border-blue-500 bg-blue-50/20 shadow-sm'
                          : 'border-slate-100 bg-slate-50/50 hover:bg-slate-50'
                        }`}
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-xs text-slate-800">{o.id}</span>
                          <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider
                            ${o.status === 'ASSIGNED' ? 'bg-blue-50 text-blue-700' : ''}
                            ${o.status === 'PICKED_UP' ? 'bg-amber-50 text-amber-700' : ''}
                            ${o.status === 'PENDING' ? 'bg-slate-100 text-slate-500 animate-pulse' : ''}
                          `}>
                            {o.status}
                          </span>
                        </div>
                        <p className="text-[10px] text-slate-500 truncate max-w-[170px]">Dropoff: {o.deliveryAddress}</p>
                      </div>
                      <div className="text-right">
                        <span className="text-xs font-bold text-slate-700">₹{o.price}</span>
                        <p className="text-[9px] text-slate-400 mt-0.5">{o.riderName || 'Searching...'}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Tracking Card for Selected Order */}
          {trackingOrder && (
            <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm space-y-4 shrink-0">
              <div className="flex items-center justify-between">
                <span className="px-2 py-0.5 bg-blue-100 text-blue-700 text-[10px] font-bold rounded-lg uppercase tracking-wide">
                  {trackingOrder.status}
                </span>
                <span className="text-xs font-bold text-slate-500">{trackingOrder.id}</span>
              </div>

              <div>
                <h3 className="text-slate-800 font-extrabold text-sm">{trackingOrder.riderName || 'Matching Online Rider...'}</h3>
                {trackingOrder.status !== 'PENDING' && (
                  <p className="text-xs text-slate-500 flex items-center gap-1 mt-1">
                    <Clock className="w-3.5 h-3.5 text-blue-500" />
                    ETA: <span className="font-bold text-slate-700">{trackingOrder.eta} minutes</span> (A* Search Path)
                  </p>
                )}
              </div>

              {/* Stepper */}
              <div className="relative py-2">
                <div className="absolute top-1/2 left-0 right-0 h-0.5 bg-slate-100 -translate-y-1/2 z-0" />
                <div 
                  className="absolute top-1/2 left-0 h-0.5 bg-blue-500 -translate-y-1/2 z-0 transition-all duration-300" 
                  style={{ width: trackingOrder.status === 'PICKED_UP' ? '50%' : trackingOrder.status === 'ASSIGNED' ? '25%' : '0%' }}
                />
                <div className="flex justify-between relative z-10">
                  <div className={`w-5 h-5 rounded-full border-4 border-white shadow flex items-center justify-center text-[8px] font-bold text-white
                    ${trackingOrder.status !== 'PENDING' ? 'bg-blue-500' : 'bg-slate-200'}`}>1</div>
                  <div className={`w-5 h-5 rounded-full border-4 border-white shadow flex items-center justify-center text-[8px] font-bold text-white
                    ${trackingOrder.status === 'PICKED_UP' ? 'bg-blue-500 animate-pulse' : 'bg-slate-200'}`}>2</div>
                  <div className={`w-5 h-5 rounded-full border-4 border-white shadow flex items-center justify-center text-[8px] font-bold text-white bg-slate-200`}>3</div>
                </div>
                <div className="flex justify-between text-[9px] font-semibold text-slate-400 mt-2 px-1">
                  <span>Assigned</span>
                  <span>Picked Up</span>
                  <span>Delivered</span>
                </div>
              </div>

              <div className="p-3 bg-slate-50 border border-slate-100 rounded-xl text-xs space-y-1.5">
                <div className="flex justify-between text-slate-500">
                  <span>Pickup:</span>
                  <span className="font-semibold text-slate-800">{trackingOrder.pickupAddress}</span>
                </div>
                <div className="flex justify-between text-slate-500">
                  <span>Dropoff:</span>
                  <span className="font-semibold text-slate-800">{trackingOrder.deliveryAddress}</span>
                </div>
                <div className="flex justify-between pt-1.5 border-t border-slate-200/50">
                  <span className="text-slate-500">Payment:</span>
                  <span className="text-emerald-600 font-bold flex items-center gap-1">
                    <CreditCard className="w-3.5 h-3.5" /> ₹{trackingOrder.price} Paid
                  </span>
                </div>
              </div>

              <button
                onClick={() => cancelOrder(trackingOrder.id)}
                className="w-full py-2 border border-red-200 hover:bg-red-50 text-red-600 hover:border-red-300 rounded-xl text-xs font-semibold cursor-pointer transition-colors text-center"
              >
                Cancel Delivery
              </button>
            </div>
          )}
        </div>

        {/* Right Column: Map & Analytics Comparison */}
        <div className="lg:col-span-8 flex flex-col gap-6 h-full overflow-y-auto">
          {/* Map Card */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-2 flex flex-col h-[60%] shrink-0">
            <div className="px-4 py-2.5 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-slate-800">Live Logistics Routing Map</h2>
                <p className="text-[11px] text-slate-400 mt-0.5">Real-time GPS nodes & spatial routing</p>
              </div>
              {trackingOrder && (
                <span className="text-[10px] text-blue-500 font-bold flex items-center gap-1 bg-blue-50 px-2 py-0.5 rounded border border-blue-100 animate-pulse">
                  <CheckCircle className="w-3.5 h-3.5 animate-spin-slow" /> Tracking {trackingOrder.id}
                </span>
              )}
            </div>
            <div className="flex-1 mt-2 min-h-[300px]">
              <MapView
                markers={getMapMarkers()}
                routePath={getRoutePath()}
              />
            </div>
          </div>

          {/* AI vs Legacy Routing Analytics (Only rendered if order is active) */}
          {trackingOrder && (
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 space-y-4 shrink-0">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <Award className="w-5 h-5 text-blue-600" />
                  <h2 className="text-sm font-bold text-slate-800">AI Routing Multi-Objective Optimization Report</h2>
                </div>
                <span className="text-[10px] font-bold text-blue-600 bg-blue-50 border border-blue-100 px-2 py-0.5 rounded-full uppercase tracking-wider">
                  Active Comparison
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Speed Comparison */}
                <ComparisonBar
                  label="Speed (Delivery Time)"
                  aiValue={trackingOrder.eta}
                  legacyValue={trackingOrder.comparison.legacy.eta}
                  unit="mins"
                  pctDifference={Math.round(((trackingOrder.comparison.legacy.eta - trackingOrder.eta) / trackingOrder.comparison.legacy.eta) * 100)}
                  metricType="time"
                />

                {/* Carbon Comparison */}
                <ComparisonBar
                  label="Carbon Footprint"
                  aiValue={trackingOrder.comparison.ai.carbon}
                  legacyValue={trackingOrder.comparison.legacy.carbon}
                  unit="kg CO2"
                  pctDifference={Math.round(((trackingOrder.comparison.legacy.carbon - trackingOrder.comparison.ai.carbon) / trackingOrder.comparison.legacy.carbon) * 100)}
                  metricType="carbon"
                />

                {/* Safety Comparison */}
                <ComparisonBar
                  label="Safety Index"
                  aiValue={trackingOrder.comparison.ai.safety}
                  legacyValue={trackingOrder.comparison.legacy.safety}
                  unit="%"
                  isLowerBetter={false}
                  pctDifference={Math.round(((trackingOrder.comparison.ai.safety - trackingOrder.comparison.legacy.safety) / trackingOrder.comparison.legacy.safety) * 100)}
                  metricType="safety"
                />

                {/* Fuel Comparison */}
                <ComparisonBar
                  label="Fuel Consumption"
                  aiValue={trackingOrder.comparison.ai.fuel}
                  legacyValue={trackingOrder.comparison.legacy.fuel}
                  unit="L"
                  pctDifference={trackingOrder.comparison.ai.fuel === 0 ? 100 : Math.round(((trackingOrder.comparison.legacy.fuel - trackingOrder.comparison.ai.fuel) / trackingOrder.comparison.legacy.fuel) * 100)}
                  metricType="fuel"
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default CustomerDashboard;
