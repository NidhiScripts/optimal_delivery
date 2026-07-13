import React, { createContext, useContext, useState } from 'react';

export interface OrderComparison {
  eta: number;     // minutes
  carbon: number;  // kg CO2
  fuel: number;    // Liters
  safety: number;  // score 0-100
  distance: number;// km
}

export interface Order {
  id: string;
  status: 'PENDING' | 'ASSIGNED' | 'PICKED_UP' | 'DELIVERED' | 'CANCELLED';
  pickupAddress: string;
  deliveryAddress: string;
  pickupLoc: [number, number];
  deliveryLoc: [number, number];
  weight: number;
  price: number;
  eta: number; // current minutes remaining
  riderId?: string;
  riderName?: string;
  riderLocation?: [number, number];
  routePath?: [number, number][];
  simEvent?: string | null;
  simLogs?: string[];
  createdAt: string;
  comparison: {
    legacy: OrderComparison;
    ai: OrderComparison;
  };
}

export interface Rider {
  id: string;
  name: string;
  vehicleType: 'BIKE' | 'SCOOTER' | 'VAN';
  status: 'AVAILABLE' | 'BUSY' | 'OFFLINE';
  lat: number;
  lng: number;
  battery: number; // percentage
  mileage: number; // km per liter
  fuel: number;    // current capacity
}

interface LogisticsContextType {
  orders: Order[];
  riders: Rider[];
  placeOrder: (pickup: string, delivery: string, weight: number) => void;
  cancelOrder: (orderId: string) => void;
  completeOrder: (orderId: string) => void;
  addRider: (name: string, vehicleType: 'BIKE' | 'SCOOTER' | 'VAN', lat: number, lng: number) => void;
  updateRiderStatus: (riderId: string, status: 'AVAILABLE' | 'BUSY' | 'OFFLINE') => void;
  triggerRerouteSim: (orderId: string, eventType: string, logs: string[], route: [number, number][], newEta?: number) => void;
  resetRerouteSim: (orderId: string, logMsg: string) => void;
}

const LogisticsContext = createContext<LogisticsContextType | undefined>(undefined);

// Geocoding dictionary for Bengaluru
const BENGALURU_COORDINATES: { [key: string]: [number, number] } = {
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
  'bangalore': [12.9716, 77.5946],
  'bengaluru': [12.9716, 77.5946]
};

const getCoordinates = (address: string): [number, number] => {
  const clean = address.toLowerCase().trim();
  if (BENGALURU_COORDINATES[clean]) return BENGALURU_COORDINATES[clean];
  for (const key of Object.keys(BENGALURU_COORDINATES)) {
    if (clean.includes(key) || key.includes(clean)) {
      return BENGALURU_COORDINATES[key];
    }
  }
  // Safe default: offset slightly from Bangalore center to avoid complete stacking
  return [
    12.9716 + (Math.random() - 0.5) * 0.05,
    77.5946 + (Math.random() - 0.5) * 0.05
  ];
};

export const LogisticsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Pre-seed mock riders
  const [riders, setRiders] = useState<Rider[]>([
    {
      id: 'RD-01',
      name: 'Rohan Sharma',
      vehicleType: 'SCOOTER',
      status: 'AVAILABLE',
      lat: 12.9820,
      lng: 77.6080,
      battery: 84,
      mileage: 42.0,
      fuel: 5.2
    },
    {
      id: 'RD-02',
      name: 'Kartik Iyer',
      vehicleType: 'BIKE',
      status: 'AVAILABLE',
      lat: 12.9680,
      lng: 77.6350,
      battery: 92,
      mileage: 50.0,
      fuel: 6.0
    },
    {
      id: 'RD-03',
      name: 'Zeeshan Ali',
      vehicleType: 'VAN',
      status: 'AVAILABLE',
      lat: 12.9420,
      lng: 77.6180,
      battery: 61,
      mileage: 18.0,
      fuel: 14.5
    }
  ]);

  const [orders, setOrders] = useState<Order[]>([]);

  // Add Custom Rider
  const addRider = (name: string, vehicleType: 'BIKE' | 'SCOOTER' | 'VAN', lat: number, lng: number) => {
    const newRider: Rider = {
      id: `RD-${Math.floor(10 + Math.random() * 90)}`,
      name,
      vehicleType,
      status: 'AVAILABLE',
      lat,
      lng,
      battery: 100,
      mileage: vehicleType === 'BIKE' ? 50.0 : vehicleType === 'SCOOTER' ? 42.0 : 18.0,
      fuel: vehicleType === 'VAN' ? 15.0 : 5.0
    };
    setRiders(prev => [...prev, newRider]);
  };

  const updateRiderStatus = (riderId: string, status: 'AVAILABLE' | 'BUSY' | 'OFFLINE') => {
    setRiders(prev => prev.map(r => r.id === riderId ? { ...r, status } : r));
  };

  // Place order + nearest rider assignment (Hungarian mock) + Legacy routing comparison
  const placeOrder = (pickup: string, delivery: string, weight: number) => {
    const pLoc = getCoordinates(pickup);
    const dLoc = getCoordinates(delivery);

    // Calculate rough Euclidean distance in km
    const latDiff = dLoc[0] - pLoc[0];
    const lngDiff = dLoc[1] - pLoc[1];
    const baseDistance = Math.sqrt(latDiff * latDiff + lngDiff * lngDiff) * 111.32; // km per lat/lng deg
    const tripDistance = baseDistance > 0.5 ? baseDistance : 3.5; // default fallback

    // Dynamic Comparison Metrics Generation
    // Legacy ICE Shortest Route
    const distanceLegacy = tripDistance * 1.25;
    const legacyStats: OrderComparison = {
      distance: parseFloat(distanceLegacy.toFixed(1)),
      eta: Math.round(distanceLegacy / 22 * 60 + 6), // 22 km/h avg speed + traffic delays
      carbon: parseFloat((distanceLegacy * 0.142).toFixed(2)), // 142g CO2/km for petrol bike
      fuel: parseFloat((distanceLegacy / 35).toFixed(2)), // 35 km/L mileage
      safety: Math.round(62 + Math.random() * 12) // average safety rating
    };

    // AI Multi-Objective Route
    const distanceAI = tripDistance * 1.1; // optimized spatial search path
    const aiStats: OrderComparison = {
      distance: parseFloat(distanceAI.toFixed(1)),
      eta: Math.round(distanceAI / 32 * 60), // 32 km/h optimized speed avoiding congestion hotspots
      carbon: parseFloat((distanceAI * 0.015).toFixed(2)), // 15g CO2/km equivalent for electric vehicle
      fuel: 0.0, // Electric, zero fuel consumption!
      safety: Math.round(94 + Math.random() * 5) // high streetlights, low crime density score
    };

    // Hungarian logic: find nearest ONLINE rider
    let assignedRider: Rider | undefined;
    let minDistance = Infinity;

    riders.forEach(r => {
      if (r.status !== 'OFFLINE') {
        const rLatDiff = pLoc[0] - r.lat;
        const rLngDiff = pLoc[1] - r.lng;
        const dist = Math.sqrt(rLatDiff * rLatDiff + rLngDiff * rLngDiff);
        if (dist < minDistance) {
          minDistance = dist;
          assignedRider = r;
        }
      }
    });

    const newOrder: Order = {
      id: `ORD-${Math.floor(1000 + Math.random() * 9000)}`,
      status: assignedRider ? 'ASSIGNED' : 'PENDING',
      pickupAddress: pickup,
      deliveryAddress: delivery,
      pickupLoc: pLoc,
      deliveryLoc: dLoc,
      weight,
      price: parseFloat((45 + tripDistance * 12).toFixed(2)),
      eta: aiStats.eta,
      createdAt: new Date().toLocaleTimeString(),
      comparison: {
        legacy: legacyStats,
        ai: aiStats
      }
    };

    if (assignedRider) {
      newOrder.riderId = assignedRider.id;
      newOrder.riderName = assignedRider.name;
      newOrder.riderLocation = [assignedRider.lat, assignedRider.lng];
      newOrder.routePath = [
        [assignedRider.lat, assignedRider.lng],
        pLoc,
        dLoc
      ];

      // Update rider status to BUSY
      setRiders(prev => prev.map(r => r.id === assignedRider?.id ? { ...r, status: 'BUSY' } : r));
    }

    setOrders(prev => [newOrder, ...prev]);
  };

  const cancelOrder = (orderId: string) => {
    const order = orders.find(o => o.id === orderId);
    if (order && order.riderId) {
      // Find remaining active dispatches for this rider (excluding the one being cancelled)
      const otherJobs = orders.filter(o => 
        o.riderId === order.riderId && 
        o.status !== 'DELIVERED' && 
        o.status !== 'CANCELLED' && 
        o.id !== orderId
      );
      if (otherJobs.length === 0) {
        setRiders(prev => prev.map(r => r.id === order.riderId ? { ...r, status: 'AVAILABLE' } : r));
      }
    }
    setOrders(prev => prev.map(o => o.id === orderId ? { ...o, status: 'CANCELLED' } : o));
  };

  const completeOrder = (orderId: string) => {
    const order = orders.find(o => o.id === orderId);
    if (order && order.riderId) {
      // Find remaining active dispatches for this rider (excluding the one being completed)
      const otherJobs = orders.filter(o => 
        o.riderId === order.riderId && 
        o.status !== 'DELIVERED' && 
        o.status !== 'CANCELLED' && 
        o.id !== orderId
      );

      setRiders(prev => prev.map(r => {
        if (r.id === order.riderId) {
          const fuelUsed = (order.comparison.ai.distance / r.mileage);
          return {
            ...r,
            status: otherJobs.length === 0 ? 'AVAILABLE' : 'BUSY',
            fuel: parseFloat(Math.max(0.2, r.fuel - fuelUsed).toFixed(2)),
            lat: order.deliveryLoc[0], // rider is now at the delivery dropoff coordinates!
            lng: order.deliveryLoc[1]
          };
        }
        return r;
      }));
    }
    setOrders(prev => prev.map(o => o.id === orderId ? { ...o, status: 'DELIVERED', eta: 0 } : o));
  };

  const triggerRerouteSim = (orderId: string, eventType: string, logs: string[], route: [number, number][], newEta?: number) => {
    setOrders(prev => prev.map(o => {
      if (o.id === orderId) {
        return {
          ...o,
          simEvent: eventType,
          simLogs: logs,
          routePath: route,
          eta: newEta !== undefined ? newEta : o.eta
        };
      }
      return o;
    }));
  };

  const resetRerouteSim = (orderId: string, logMsg: string) => {
    setOrders(prev => prev.map(o => {
      if (o.id === orderId) {
        const defaultPath: [number, number][] = o.riderLocation 
          ? [o.riderLocation, o.pickupLoc, o.deliveryLoc] 
          : [o.pickupLoc, o.deliveryLoc];
          
        return {
          ...o,
          simEvent: null,
          simLogs: [...(o.simLogs || []), `[${new Date().toLocaleTimeString()}] ${logMsg}`],
          routePath: defaultPath,
          eta: o.comparison.ai.eta
        };
      }
      return o;
    }));
  };

  return (
    <LogisticsContext.Provider
      value={{
        orders,
        riders,
        placeOrder,
        cancelOrder,
        completeOrder,
        addRider,
        updateRiderStatus,
        triggerRerouteSim,
        resetRerouteSim
      }}
    >
      {children}
    </LogisticsContext.Provider>
  );
};

export const useLogistics = () => {
  const context = useContext(LogisticsContext);
  if (context === undefined) {
    throw new Error('useLogistics must be used within a LogisticsProvider');
  }
  return context;
};
