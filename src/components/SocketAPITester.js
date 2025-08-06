import React, { useState } from 'react';
import AuthenticationTester from './socketTesters/AuthenticationTester';
import GameManagementTester from './socketTesters/GameManagementTester';
import TradingPhasesTester from './socketTesters/TradingPhasesTester';
import ProductionTester from './socketTesters/ProductionTester';
import AdministrationTester from './socketTesters/AdministrationTester';
import SystemTester from './socketTesters/SystemTester';
import ChatTester from './socketTesters/ChatTester';
import './SocketAPITester.css';

const SocketAPITester = ({ 
  socket, 
  isConnected, 
  addMessage, 
  serverUrl, 
  setServerUrl, 
  connectToSocket, 
  disconnectSocket 
}) => {
  const [activeTab, setActiveTab] = useState('auth');

  const tabs = [
    { id: 'auth', label: 'Authentication', component: AuthenticationTester },
    { id: 'game', label: 'Game Management', component: GameManagementTester },
    { id: 'trading', label: 'Trading Phases', component: TradingPhasesTester },
    { id: 'production', label: 'Production', component: ProductionTester },
    { id: 'admin', label: 'Administration', component: AdministrationTester },
    { id: 'system', label: 'System', component: SystemTester },
    { id: 'chat', label: 'Chat', component: ChatTester },
  ];

  const ActiveComponent = tabs.find(tab => tab.id === activeTab)?.component;

  return (
    <div className="socket-api-tester">
      <div className="tester-header">
        <h2>Socket API Tester</h2>
        <div className="connection-controls">
          <div className="server-input">
            <input
              type="text"
              value={serverUrl || 'ws://localhost:5001'}
              onChange={(e) => setServerUrl && setServerUrl(e.target.value)}
              placeholder="ws://localhost:5001"
              disabled={isConnected}
              className="server-url-input"
            />
          </div>
          <div className="control-buttons">
            <button
              onClick={connectToSocket}
              disabled={isConnected}
              className="connect-btn"
            >
              Connect
            </button>
            <button
              onClick={disconnectSocket}
              disabled={!isConnected}
              className="disconnect-btn"
            >
              Disconnect
            </button>
          </div>
          <div className="connection-status">
            <span className={`status-indicator ${isConnected ? 'connected' : 'disconnected'}`}>
              {isConnected ? '🟢 Connected' : '🔴 Disconnected'}
            </span>
          </div>
        </div>
      </div>

      <div className="tabs-container">
        <div className="tabs-nav">
          {tabs.map(tab => (
            <button
              key={tab.id}
              className={`tab ${activeTab === tab.id ? 'active' : ''}`}
              onClick={() => setActiveTab(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="tab-content">
          {ActiveComponent && (
            <ActiveComponent
              socket={socket}
              isConnected={isConnected}
              addMessage={addMessage}
            />
          )}
        </div>
      </div>
    </div>
  );
};

export default SocketAPITester;