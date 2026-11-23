import React, { createContext, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';

const SocketContext = createContext();

export const SocketProvider = ({ children }) => {
  const [socket, setSocket] = useState(null);
  const [isConnected, setIsConnected] = useState(false);
  const [latestTicks, setLatestTicks] = useState({});
  const [liveAlerts, setLiveAlerts] = useState([]);

  useEffect(() => {
    // Connect to WebSocket server via window location or fallback
    const socketUrl = window.location.origin;
    const socketInstance = io(socketUrl, {
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 5,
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
        latestTicks,
        liveAlerts,
        subscribeToStock,
        unsubscribeFromStock,
      }}
    >
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => useContext(SocketContext);
