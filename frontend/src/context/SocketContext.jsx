import React, { createContext, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { getMarketIndices } from '../services/api';

const SocketContext = createContext();

const DEFAULT_INDICES = {
  nifty50: {
    symbol: 'NIFTY 50',
    exchange: 'NSE',
    price: 25450.90,
    previousClose: 25800.60,
    change: -349.70,
    pChange: -1.36,
    high: 25992.60,
    low: 25401.20,
    lastUpdated: new Date().toISOString(),
  },
  sensex: {
    symbol: 'SENSEX',
    exchange: 'BSE',
    price: 82639.69,
    previousClose: 83919.71,
    change: -1280.02,
    pChange: -1.53,
    high: 84662.96,
    low: 82593.40,
    lastUpdated: new Date().toISOString(),
  },
  bankNifty: {
    symbol: 'BANK NIFTY',
    exchange: 'NSE',
    price: 63003.60,
    previousClose: 64635.20,
    change: -1631.60,
    pChange: -2.52,
    high: 65193.40,
    low: 62842.60,
    lastUpdated: new Date().toISOString(),
  },
};

export const SocketProvider = ({ children }) => {
  const [socket, setSocket] = useState(null);
  const [isConnected, setIsConnected] = useState(false);
  const [latestTicks, setLatestTicks] = useState({});
  const [liveIndices, setLiveIndices] = useState(DEFAULT_INDICES);
  const [liveAlerts, setLiveAlerts] = useState([]);
  const [marketStatus, setMarketStatus] = useState(null);

  useEffect(() => {
    // Initial fetch of live indices via REST
    getMarketIndices()
      .then((res) => {
        if (res.data?.data) {
          setLiveIndices(prev => ({
            ...prev,
            ...res.data.data,
          }));
        }
      })
      .catch((err) => {
        console.warn('Initial indices fetch fallback to defaults:', err.message);
      });

    // Connect directly to backend WebSocket in development to bypass dev proxy drops
    const socketUrl =
      import.meta.env.VITE_WS_URL ||
      (window.location.hostname === 'localhost' ? 'http://localhost:5001' : window.location.origin);

    const socketInstance = io(socketUrl, {
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
      timeout: 10000,
    });

    socketInstance.on('connect', () => {
      setIsConnected(true);
      console.log('[WebSocket] Connected to market stream:', socketInstance.id);
    });

    socketInstance.on('disconnect', () => {
      setIsConnected(false);
      console.log('[WebSocket] Disconnected from market stream');
    });

    socketInstance.on('market:indices', (indicesData) => {
      if (indicesData) {
        setLiveIndices(prev => ({
          ...prev,
          ...indicesData,
        }));
      }
    });

    socketInstance.on('stock:tick', (tick) => {
      if (tick && tick.symbol) {
        setLatestTicks(prev => ({
          ...prev,
          [tick.symbol]: tick,
        }));
      }
    });

    socketInstance.on('market:tick', (data) => {
      if (data && data.sample) {
        setLatestTicks(prev => {
          const updated = { ...prev };
          data.sample.forEach(item => {
            updated[item.symbol] = item;
          });
          return updated;
        });
      }
    });

    socketInstance.on('alert:triggered', (alertData) => {
      setLiveAlerts(prev => [alertData, ...prev.slice(0, 19)]);
    });

    socketInstance.on('market:status', (statusData) => {
      if (statusData) {
        setMarketStatus(statusData);
      }
    });

    setSocket(socketInstance);

    return () => {
      socketInstance.disconnect();
    };
  }, []);

  const subscribeToStock = (symbol) => {
    if (socket && isConnected) {
      socket.emit('subscribe:stock', symbol);
    }
  };

  const unsubscribeFromStock = (symbol) => {
    if (socket && isConnected) {
      socket.emit('unsubscribe:stock', symbol);
    }
  };

  return (
    <SocketContext.Provider
      value={{
        socket,
        isConnected,
        liveIndices,
        latestTicks,
        liveAlerts,
        marketStatus,
        subscribeToStock,
        unsubscribeFromStock,
      }}
    >
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => useContext(SocketContext);
