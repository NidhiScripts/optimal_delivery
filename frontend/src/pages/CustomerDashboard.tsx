import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import MapView from '../components/MapView';
import type { MapMarker } from '../components/MapView';
import { LogOut, Package, MapPin, Navigation, Clock, CreditCard, CheckCircle, Compass } from 'lucide-react';

interface MockOrder {
  id: string;
  status: 'PENDING' | 'ASSIGNED' | 'PICKED_UP' | 'DELIVERED';
  pickup: string;
  delivery: string;
  pickupLoc?: [number, number];
  deliveryLoc?: [number, number];
  weight: number;
  price: number;
  eta: number; // minutes
  riderName?: string;
  riderLocation?: [number, number];
}

const MOCK_COORDINATES: { [key: string]: [number, number] } = {
  'gopalan mall': [12.9932, 77.6602],
  'gopalan signature mall': [12.9932, 77.6602],
  'gopalan innovation mall': [12.9150, 77.6000],
  'rv college of engineering': [12.9230, 77.4980],
  'rvce': [12.9230, 77.4980],
  'indiranagar': [12.9719, 77.6412],
  'indiranagar warehouse': [12.9719, 77.6412],
  'indiranagar warehouse hub, bangalore': [12.9719, 77.6412],
  '80 feet rd, koramangala, bangalore': [12.9352, 77.6245],
  'koramangala': [12.9352, 77.6245],
  'koramangala warehouse': [12.9352, 77.6245],
  'hsr layout': [12.9100, 77.6400],
  'hsr layout sector 4': [12.9100, 77.6400],
  'halasuru': [12.9750, 77.6250],
  'rmz millenia, halasuru, bangalore': [12.9750, 77.6250],
  'hebbal': [13.0350, 77.5970],
  'hebbal warehouse': [13.0350, 77.5970],
  'malleshwaram': [12.9980, 77.5700],
  'malleshwaram 15th cross': [12.9980, 77.5700],
};

const getCoordinatesForAddress = (address: string): [number, number] => {
  const clean = address.toLowerCase().trim();
  
  if (MOCK_COORDINATES[clean]) {
    return MOCK_COORDINATES[clean];
  }
  
  for (const key of Object.keys(MOCK_COORDINATES)) {
    if (clean.includes(key) || key.includes(clean)) {
      return MOCK_COORDINATES[key];
    }
  }
  
  return [12.9716, 77.5946]; // Bangalore center fallback
};

const CustomerDashboard: React.FC = () => {
  const { user, logout } = useAuth();
  
  // Placement State
  const [pickupAddress, setPickupAddress] = useState('Indiranagar Warehouse, Bangalore');
  const [deliveryAddress, setDeliveryAddress] = useState('80 Feet Rd, Koramangala, Bangalore');
  const [weight, setWeight] = useState(2.5);
  const [placing, setPlacing] = useState(false);
  
  // Order States
  const [activeOrder, setActiveOrder] = useState<MockOrder | null>(null);
  const [history] = useState<MockOrder[]>([
    {
      id: 'ORD-9821',
      status: 'DELIVERED',
      pickup: 'Koramangala Warehouse',
      delivery: 'HSR Layout Sector 4',
      weight: 1.2,
      price: 120.00,
      eta: 0,
      riderName: 'Vikram Singh'
    },
    {
      id: 'ORD-4402',
      status: 'DELIVERED',
      pickup: 'Hebbal Warehouse',
      delivery: 'Malleshwaram 15th Cross',
      weight: 5.0,
      price: 310.50,
      eta: 0,
      riderName: 'Amit Patel'
    }
  ]);

  // Coordinates matching Indiranagar Warehouse and Koramangala Delivery
  const defaultWarehousePos: [number, number] = [12.9719, 77.6412]; // Indiranagar WH
  const defaultDeliveryPos: [number, number] = [12.9352, 77.6245]; // Koramangala
  const defaultRiderPos: [number, number] = [12.9550, 77.6320]; // Mid point

  const handlePlaceOrder = (e: React.FormEvent) => {
    e.preventDefault();
    setPlacing(true);
    
    setTimeout(() => {
      const pLoc = getCoordinatesForAddress(pickupAddress);
      const dLoc = getCoordinatesForAddress(deliveryAddress);
      const rLoc: [number, number] = [
        (pLoc[0] + dLoc[0]) / 2,
        (pLoc[1] + dLoc[1]) / 2
      ];

      const price = 50 + (weight * 15) + (5 * 10); // Base fee + weight factor + distance factor
      const newOrder: MockOrder = {
        id: `ORD-${Math.floor(1000 + Math.random() * 9000)}`,
        status: 'ASSIGNED',
        pickup: pickupAddress,
        delivery: deliveryAddress,
        pickupLoc: pLoc,
        deliveryLoc: dLoc,
        weight: weight,
        price: parseFloat(price.toFixed(2)),
        eta: 24,
        riderName: 'Rahul Kumar (AI Assigned)',
        riderLocation: rLoc,
      };
      
      setActiveOrder(newOrder);
      setPlacing(false);
    }, 1000);
  };

  const handleCancelOrder = () => {
    if (activeOrder) {
      setActiveOrder(null);
    }
  };

  // Compile Map Markers
  const getMapMarkers = (): MapMarker[] => {
    const list: MapMarker[] = [
      {
        id: 'wh-north',
        position: [13.0280, 77.5900],
        type: 'warehouse',
        label: 'Bangalore North Hub',
        info: 'Active logistics node'
      },
      {
        id: 'wh-indiranagar',
        position: defaultWarehousePos,
        type: 'warehouse',
        label: 'Indiranagar Hub (Central)',
        info: 'High demand area'
      },
      {
        id: 'wh-koramangala',
        position: defaultDeliveryPos,
        type: 'warehouse',
        label: 'Koramangala Hub (South)',
        info: 'Standard dispatch hub'
      }
    ];

    if (activeOrder) {
      list.push({
        id: 'order-pickup',
        position: activeOrder.pickupLoc || defaultWarehousePos,
        type: 'pickup',
        label: 'Pickup Location',
        info: activeOrder.pickup
      });
      list.push({
        id: 'order-delivery',
        position: activeOrder.deliveryLoc || defaultDeliveryPos,
        type: 'delivery',
        label: 'Delivery Destination',
        info: activeOrder.delivery
      });
      if (activeOrder.riderLocation) {
        list.push({
          id: 'order-rider',
          position: activeOrder.riderLocation,
          type: 'rider',
          label: activeOrder.riderName || 'Rider',
          info: `ETA: ${activeOrder.eta} mins remaining`
        });
      }
    }

    return list;
  };

  const getRoutePath = (): [number, number][] => {
    if (!activeOrder) return [];
    return [
      activeOrder.pickupLoc || defaultWarehousePos,
      activeOrder.riderLocation || defaultRiderPos,
      activeOrder.deliveryLoc || defaultDeliveryPos
    ];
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
            className="flex items-center gap-2 px-3 py-2 border border-slate-200 rounded-xl hover:bg-slate-50 text-slate-600 hover:text-slate-900 transition-all text-sm cursor-pointer font-medium"
          >
            <LogOut className="w-4 h-4" />
            Logout
          </button>
        </div>
      </header>

      {/* Main Grid Content */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 p-6 h-[calc(100vh-73px)]">
        {/* Left Column: Actions & Status (4/12 grid span) */}
        <div className="lg:col-span-4 flex flex-col gap-6 overflow-y-auto pr-2">
          {/* Order Placement Form */}
          {!activeOrder ? (
            <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm">
              <div className="flex items-center gap-2 mb-4">
                <Package className="w-5 h-5 text-blue-600" />
                <h2 className="text-lg font-bold text-slate-800">Place Delivery Order</h2>
              </div>

              <form onSubmit={handlePlaceOrder} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">Pickup Hub / Address</label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
                      <MapPin className="w-4 h-4" />
                    </span>
                    <input
                      type="text"
                      value={pickupAddress}
                      onChange={(e) => setPickupAddress(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 pl-9 pr-4 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-blue-500"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">Delivery Destination</label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
                      <Navigation className="w-4 h-4" />
                    </span>
                    <input
                      type="text"
                      value={deliveryAddress}
                      onChange={(e) => setDeliveryAddress(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 pl-9 pr-4 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-blue-500"
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">Weight (kg)</label>
                    <input
                      type="number"
                      value={weight}
                      onChange={(e) => setWeight(parseFloat(e.target.value))}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-sm text-slate-800 focus:outline-none focus:border-blue-500"
                      step="0.1"
                      min="0.1"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">Estimated Cost</label>
                    <div className="w-full bg-slate-100/50 border border-slate-200 rounded-xl py-2 px-3 text-sm font-semibold text-slate-700 flex items-center">
                      ₹{(50 + weight * 15 + 50).toFixed(2)}
                    </div>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={placing}
                  className="w-full py-3 bg-blue-600 hover:bg-blue-500 text-white rounded-xl font-semibold text-sm shadow-md shadow-blue-600/10 cursor-pointer transition-all disabled:opacity-50"
                >
                  {placing ? 'AI Dispatching Rider...' : 'Place Order & Pay'}
                </button>
              </form>
            </div>
          ) : (
            /* Active Order Panel */
            <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <span className="px-2.5 py-1 bg-blue-100 text-blue-700 text-xs font-bold rounded-lg uppercase tracking-wide">
                  {activeOrder.status}
                </span>
                <span className="text-xs font-semibold text-slate-500">{activeOrder.id}</span>
              </div>

              <div>
                <h3 className="text-slate-800 font-bold text-base">Rahul Kumar (AI Rider)</h3>
                <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                  <Clock className="w-3.5 h-3.5 text-blue-500" />
                  ETA: <span className="font-semibold text-slate-700">{activeOrder.eta} minutes</span> (Dynamic Routing Enabled)
                </p>
              </div>

              {/* Progress Stepper */}
              <div className="relative py-2">
                <div className="absolute top-1/2 left-0 right-0 h-0.5 bg-slate-100 -translate-y-1/2 z-0" />
                <div className="absolute top-1/2 left-0 w-1/3 h-0.5 bg-blue-500 -translate-y-1/2 z-0" />
                <div className="flex justify-between relative z-10">
                  <div className="w-6 h-6 rounded-full bg-blue-500 border-4 border-white shadow flex items-center justify-center text-[10px] text-white font-bold">1</div>
                  <div className="w-6 h-6 rounded-full bg-blue-500 border-4 border-white shadow flex items-center justify-center text-[10px] text-white font-bold animate-ping">2</div>
                  <div className="w-6 h-6 rounded-full bg-slate-200 border-4 border-white shadow flex items-center justify-center text-[10px] text-slate-500 font-bold">3</div>
                </div>
                <div className="flex justify-between text-[10px] font-semibold text-slate-500 mt-2 px-1">
                  <span>Assigned</span>
                  <span>Picked Up</span>
                  <span>Delivered</span>
                </div>
              </div>

              <div className="p-3.5 bg-slate-50 rounded-xl text-xs space-y-2 border border-slate-100">
                <div className="flex justify-between text-slate-500">
                  <span>Pickup:</span>
                  <span className="font-medium text-slate-800">{activeOrder.pickup}</span>
                </div>
                <div className="flex justify-between text-slate-500">
                  <span>Delivery:</span>
                  <span className="font-medium text-slate-800">{activeOrder.delivery}</span>
                </div>
                <div className="flex justify-between text-slate-500 pt-1 border-t border-slate-200/50">
                  <span>Payment status:</span>
                  <span className="text-emerald-600 font-bold flex items-center gap-1">
                    <CreditCard className="w-3.5 h-3.5" /> PAID (₹{activeOrder.price})
                  </span>
                </div>
              </div>

              <button
                onClick={handleCancelOrder}
                className="w-full py-2.5 border border-red-200 text-red-600 hover:bg-red-50 hover:border-red-300 rounded-xl text-xs font-semibold cursor-pointer transition-all text-center"
              >
                Cancel Delivery
              </button>
            </div>
          )}

          {/* History / Recent Activity */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm flex-1">
            <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider mb-4 text-slate-400">Delivery History</h2>
            
            <div className="space-y-3">
              {history.map((h) => (
                <div key={h.id} className="flex items-center justify-between p-3 border border-slate-100 hover:bg-slate-50 rounded-xl transition-colors">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-1.5">
                      <span className="font-semibold text-xs text-slate-800">{h.id}</span>
                      <span className="px-1.5 py-0.5 bg-emerald-50 text-emerald-700 text-[10px] font-bold rounded">Delivered</span>
                    </div>
                    <p className="text-[11px] text-slate-500 truncate max-w-[200px]">{h.delivery}</p>
                  </div>
                  <div className="text-right">
                    <span className="text-xs font-bold text-slate-700">₹{h.price}</span>
                    <p className="text-[10px] text-slate-400 mt-0.5">{h.riderName}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: Leaflet Map (8/12 grid span) */}
        <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200/80 shadow-sm p-2 flex flex-col h-full">
          <div className="px-4 py-2 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-slate-800">Live Logistics Routing Map</h2>
              <p className="text-[11px] text-slate-400 mt-0.5">Real-time GPS nodes & spatial routing</p>
            </div>
            {activeOrder && (
              <span className="text-xs text-blue-500 font-semibold flex items-center gap-1 animate-pulse">
                <CheckCircle className="w-3.5 h-3.5" /> Visualizing route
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

export default CustomerDashboard;
