import React, { useState } from 'react';

const SystemTester = ({ socket, isConnected, addMessage }) => {
  const [phaseStatusData, setPhaseStatusData] = useState({
    gameId: '',
    phaseId: '',
    status: ''
  });
  
  const [responses, setResponses] = useState({});

  const handleServerPing = () => {
    if (!socket || !isConnected) return;
    
    addMessage('Client', 'server/ping', 'sent');
    socket.emit('server/ping', (response) => {
      setResponses(prev => ({ ...prev, ping: response }));
      addMessage('Server', `Ping response: ${JSON.stringify(response, null, 2)}`, 'received');
    });
  };

  const handleServerReset = () => {
    if (!socket || !isConnected) return;
    
    addMessage('Client', 'server/reset', 'sent');
    socket.emit('server/reset', (response) => {
      setResponses(prev => ({ ...prev, reset: response }));
      addMessage('Server', `Reset response: ${JSON.stringify(response, null, 2)}`, 'received');
    });
  };

  const handleSetPhaseStatus = () => {
    if (!socket || !isConnected) return;
    
    const { gameId, phaseId, status } = phaseStatusData;
    if (!gameId || !phaseId || !status) {
      addMessage('System', 'Please fill in all phase status fields', 'error');
      return;
    }

    addMessage('Client', `server/setPhaseStatus: ${gameId}, ${phaseId}, ${status}`, 'sent');
    socket.emit('server/setPhaseStatus', gameId, phaseId, status, (response) => {
      setResponses(prev => ({ ...prev, phaseStatus: response }));
      addMessage('Server', `Phase status response: ${JSON.stringify(response, null, 2)}`, 'received');
    });
  };

  const handleSimulateGame = async () => {
    if (!socket || !isConnected) return;
    
    addMessage('System', '🎮 Starting game simulation with scenario 12034...', 'system');
    
    let simulationResult = {
      step: 'starting',
      adminUserId: null,
      edfUserId: null,
      cnrUserId: null,
      gameId: null,
      errors: []
    };
    
    try {
      // Step 1: Initialize admin session (RTE)
      addMessage('System', 'Step 1: Initializing admin (RTE) session...', 'system');
      await new Promise((resolve) => {
        socket.emit('game/init', {}, (response) => {
          if (response && response.userId) {
            simulationResult.adminUserId = response.userId;
            addMessage('System', `✅ Admin user created: ${response.userId}`, 'system');
            resolve();
          } else {
            simulationResult.errors.push('Failed to create admin user');
            resolve();
          }
        });
      });

      if (!simulationResult.adminUserId) {
        throw new Error('Failed to create admin user session');
      }

      // Step 2: Initialize EDF session 
      addMessage('System', 'Step 2: Initializing EDF actor session...', 'system');
      await new Promise((resolve) => {
        socket.emit('game/init', {}, (response) => {
          if (response && response.userId) {
            simulationResult.edfUserId = response.userId;
            addMessage('System', `✅ EDF user created: ${response.userId}`, 'system');
            resolve();
          } else {
            simulationResult.errors.push('Failed to create EDF user');
            resolve();
          }
        });
      });

      if (!simulationResult.edfUserId) {
        throw new Error('Failed to create EDF user session');
      }

      // Step 3: Initialize CNR session
      addMessage('System', 'Step 3: Initializing CNR actor session...', 'system');
      await new Promise((resolve) => {
        socket.emit('game/init', {}, (response) => {
          if (response && response.userId) {
            simulationResult.cnrUserId = response.userId;
            addMessage('System', `✅ CNR user created: ${response.userId}`, 'system');
            resolve();
          } else {
            simulationResult.errors.push('Failed to create CNR user');
            resolve();
          }
        });
      });

      if (!simulationResult.cnrUserId) {
        throw new Error('Failed to create CNR user session');
      }

      // Step 4: Create game with scenario 12034
      addMessage('System', 'Step 4: Creating game with scenario 12034...', 'system');
      await new Promise((resolve) => {
        socket.emit('game/create', '12034', 'Test Game - RTE vs EDF vs CNR', false, (response) => {
          if (response && response.status === 'success' && response.gameInfo) {
            simulationResult.gameId = response.gameInfo.gameId;
            addMessage('System', `✅ Game created: ${response.gameInfo.gameId}`, 'system');
            resolve();
          } else {
            simulationResult.errors.push('Failed to create game: ' + (response?.error || 'Unknown error'));
            resolve();
          }
        });
      });

      if (!simulationResult.gameId) {
        throw new Error('Failed to create game');
      }

      // Step 5: Admin joins as RTE (actor ID: '1')
      addMessage('System', 'Step 5: Admin joining as RTE actor...', 'system');
      await new Promise((resolve) => {
        socket.emit('game/join', simulationResult.gameId, simulationResult.adminUserId, '1', (response) => {
          if (response && response.status === 'success') {
            addMessage('System', '✅ Admin joined as RTE (actor 1)', 'system');
            resolve();
          } else {
            simulationResult.errors.push('Failed to join admin as RTE: ' + (response?.error || 'Unknown error'));
            resolve();
          }
        });
      });

      // Step 6: EDF user joins as EDF (actor ID: '2')
      addMessage('System', 'Step 6: EDF user joining as EDF actor...', 'system');
      await new Promise((resolve) => {
        socket.emit('game/join', simulationResult.gameId, simulationResult.edfUserId, '2', (response) => {
          if (response && response.status === 'success') {
            addMessage('System', '✅ EDF user joined as EDF (actor 2)', 'system');
            resolve();
          } else {
            simulationResult.errors.push('Failed to join EDF user: ' + (response?.error || 'Unknown error'));
            resolve();
          }
        });
      });

      // Step 7: CNR user joins as CNR (actor ID: '3')
      addMessage('System', 'Step 7: CNR user joining as CNR actor...', 'system');
      await new Promise((resolve) => {
        socket.emit('game/join', simulationResult.gameId, simulationResult.cnrUserId, '3', (response) => {
          if (response && response.status === 'success') {
            addMessage('System', '✅ CNR user joined as CNR (actor 3)', 'system');
            resolve();
          } else {
            simulationResult.errors.push('Failed to join CNR user: ' + (response?.error || 'Unknown error'));
            resolve();
          }
        });
      });

      // Step 8: Get final game state
      addMessage('System', 'Step 8: Retrieving final game state...', 'system');
      await new Promise((resolve) => {
        socket.emit('game/get', simulationResult.gameId, simulationResult.adminUserId, (gameState) => {
          simulationResult.finalGameState = {
            gameId: gameState.gameId,
            sessionName: gameState.sessionName,
            status: gameState.status,
            playerCount: Object.keys(gameState.players || {}).length,
            actors: Object.keys(gameState.actors || {}),
            scenario: gameState.scenario
          };
          resolve();
        });
      });

      simulationResult.step = 'completed';
      simulationResult.success = true;
      
      addMessage('System', '🎉 Game simulation completed successfully!', 'system');
      addMessage('System', `Game ID: ${simulationResult.gameId}`, 'system');
      addMessage('System', `Admin User: ${simulationResult.adminUserId} (RTE - Actor 1)`, 'system');
      addMessage('System', `EDF User: ${simulationResult.edfUserId} (EDF - Actor 2)`, 'system');
      addMessage('System', `CNR User: ${simulationResult.cnrUserId} (CNR - Actor 3)`, 'system');
      
    } catch (error) {
      simulationResult.step = 'failed';
      simulationResult.success = false;
      simulationResult.errors.push(error.message);
      addMessage('System', `❌ Simulation failed: ${error.message}`, 'error');
    }

    setResponses(prev => ({ ...prev, simulation: simulationResult }));
  };


  return (
    <div className="tester-section">
      <div className="info-box">
        <p>System management endpoints handle server-level operations including health checks, server reset, and manual phase control.</p>
      </div>
      
      <div className="warning-box">
        <p>⚠️ Server reset is a development-only feature that will clear all server state.</p>
      </div>

      {/* Server Ping */}
      <div className="endpoint-group">
        <div className="endpoint-header">
          <div className="endpoint-title">server/ping</div>
          <div className="endpoint-method">CLIENT→SERVER</div>
        </div>
        <div className="endpoint-body">
          <div className="endpoint-description">
            Health check endpoint to test server connectivity and response time.
          </div>
          
          <div className="button-group">
            <button className="test-button success" onClick={handleServerPing} disabled={!isConnected}>
              Ping Server
            </button>
          </div>
          
          {responses.ping && (
            <div className="response-section">
              <div className="response-label">Response:</div>
              <div className="response-content response-success">
                {JSON.stringify(responses.ping, null, 2)}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Server Reset */}
      <div className="endpoint-group">
        <div className="endpoint-header">
          <div className="endpoint-title">server/reset</div>
          <div className="endpoint-method">CLIENT→SERVER</div>
        </div>
        <div className="endpoint-body">
          <div className="endpoint-description">
            Resets server state (development only). This will clear all games and user sessions.
          </div>
          
          <div className="warning-box">
            <p>⚠️ This operation will reset all server data. Use with caution!</p>
          </div>
          
          <div className="button-group">
            <button className="test-button danger" onClick={handleServerReset} disabled={!isConnected}>
              Reset Server
            </button>
          </div>
          
          {responses.reset && (
            <div className="response-section">
              <div className="response-label">Response:</div>
              <div className="response-content response-success">
                {JSON.stringify(responses.reset, null, 2)}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Set Phase Status */}
      <div className="endpoint-group">
        <div className="endpoint-header">
          <div className="endpoint-title">server/setPhaseStatus</div>
          <div className="endpoint-method">CLIENT→SERVER</div>
        </div>
        <div className="endpoint-body">
          <div className="endpoint-description">
            Manually sets phase status (admin function). Requires RTE role.
          </div>
          
          <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '10px'}}>
            <input
              type="text"
              value={phaseStatusData.gameId}
              onChange={(e) => setPhaseStatusData(prev => ({ ...prev, gameId: e.target.value }))}
              placeholder="Game ID"
            />
            <input
              type="text"
              value={phaseStatusData.phaseId}
              onChange={(e) => setPhaseStatusData(prev => ({ ...prev, phaseId: e.target.value }))}
              placeholder="Phase ID"
            />
            <select
              value={phaseStatusData.status}
              onChange={(e) => setPhaseStatusData(prev => ({ ...prev, status: e.target.value }))}
            >
              <option value="">Select Status</option>
              <option value="waiting">Waiting</option>
              <option value="active">Active</option>
              <option value="completed">Completed</option>
              <option value="paused">Paused</option>
            </select>
          </div>
          
          <div className="button-group">
            <button className="test-button" onClick={handleSetPhaseStatus} disabled={!isConnected}>
              Set Phase Status
            </button>
          </div>
          
          {responses.phaseStatus && (
            <div className="response-section">
              <div className="response-label">Response:</div>
              <div className={`response-content ${responses.phaseStatus.status === 'success' ? 'response-success' : 'response-error'}`}>
                {JSON.stringify(responses.phaseStatus, null, 2)}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Game Simulation */}
      <div className="endpoint-group">
        <div className="endpoint-header">
          <div className="endpoint-title">🎮 Game Simulation - Scenario 12034</div>
          <div className="endpoint-method">DEVELOPMENT</div>
        </div>
        <div className="endpoint-body">
          <div className="endpoint-description">
            Automatically creates a complete test game with scenario 12034 ("scénario par default"), RTE admin, and three actors (RTE, EDF, CNR) for development testing.
          </div>
          
          <div className="info-box">
            <p><strong>Simulation Process:</strong></p>
            <ol style={{margin: '10px 0', paddingLeft: '20px', color: '#ccc'}}>
              <li>Initialize admin session (RTE role)</li>
              <li>Initialize EDF actor session</li>
              <li>Initialize CNR actor session</li>
              <li>Create game with scenario <strong>12034</strong> ("scénario par default")</li>
              <li>Admin joins game as <strong>RTE</strong> actor (ID: 1)</li>
              <li>EDF user joins game as <strong>EDF</strong> actor (ID: 2)</li>
              <li>CNR user joins game as <strong>CNR</strong> actor (ID: 3)</li>
              <li>Game is ready for testing with all three players</li>
            </ol>
          </div>
          
          <div className="warning-box">
            <p>⚠️ This creates real game sessions and users. Use "Reset Server" to clean up afterwards.</p>
          </div>
          
          <div className="button-group">
            <button 
              className="test-button success" 
              onClick={handleSimulateGame}
              disabled={!socket || !isConnected}
              style={{fontSize: '1.1em', padding: '12px 24px'}}
            >
              🎮 Create Test Game (Scenario 12034)
            </button>
            
            <button 
              className="test-button danger" 
              onClick={handleServerReset}
              disabled={!socket || !isConnected}
            >
              🗑️ Reset Server
            </button>
          </div>
          
          {responses.simulation && (
            <div className="response-section">
              <div className="response-label">Simulation Result:</div>
              <div className={`response-content ${responses.simulation.success ? 'response-success' : 'response-error'}`}>
                {JSON.stringify(responses.simulation, null, 2)}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Connection Info */}
      <div className="endpoint-group">
        <div className="endpoint-header">
          <div className="endpoint-title">Connection Information</div>
          <div className="endpoint-method">INFO</div>
        </div>
        <div className="endpoint-body">
          <div className="endpoint-description">
            Current connection status and socket information.
          </div>
          
          <div className="info-box">
            <p><strong>Connection Status:</strong> {isConnected ? '🟢 Connected' : '🔴 Disconnected'}</p>
            {socket && (
              <>
                <p><strong>Socket ID:</strong> {socket.id}</p>
                <p><strong>Connected:</strong> {socket.connected ? 'Yes' : 'No'}</p>
                <p><strong>Transport:</strong> {socket.io.engine.transport.name}</p>
              </>
            )}
          </div>
          
          <div className="button-group">
            <button 
              className="test-button" 
              onClick={() => {
                if (socket) {
                  addMessage('System', `Socket ID: ${socket.id}, Connected: ${socket.connected}, Transport: ${socket.io.engine.transport.name}`, 'system');
                }
              }}
              disabled={!socket}
            >
              Show Connection Details
            </button>
          </div>
        </div>
      </div>


      {/* Server Events Monitoring */}
      <div className="endpoint-group">
        <div className="endpoint-header">
          <div className="endpoint-title">Server Events Monitor</div>
          <div className="endpoint-method">SERVER→CLIENT</div>
        </div>
        <div className="endpoint-body">
          <div className="endpoint-description">
            Monitor incoming server events. This section shows information about server-to-client events that are automatically received.
          </div>
          
          <div className="info-box">
            <p><strong>Monitored Events:</strong></p>
            <ul style={{margin: '10px 0', paddingLeft: '20px', color: '#ccc'}}>
              <li>game/list/updated - Game list changes</li>
              <li>game/updated - Game state changes</li>
              <li>game/phase_otc/bids/updated - OTC bid updates</li>
              <li>game/phase_arenh/bids/updated - ARENH bid updates</li>
              <li>game/phase_spot_j_1/bids/updated - SPOT bid updates</li>
            </ul>
          </div>
          
          <div className="button-group">
            <button 
              className="test-button success" 
              onClick={() => {
                if (socket) {
                  // Set up event listeners for monitoring
                  const events = ['game/list/updated', 'game/updated', 'game/phase_otc/bids/updated', 'game/phase_arenh/bids/updated', 'game/phase_spot_j_1/bids/updated'];
                  
                  events.forEach(event => {
                    socket.on(event, (data) => {
                      addMessage('Server Event', `${event}: ${JSON.stringify(data, null, 2)}`, 'received');
                    });
                  });
                  
                  addMessage('System', `Started monitoring ${events.length} server events`, 'system');
                }
              }}
              disabled={!socket}
            >
              Start Event Monitoring
            </button>
            
            <button 
              className="test-button danger" 
              onClick={() => {
                if (socket) {
                  // Remove all listeners
                  socket.removeAllListeners('game/list/updated');
                  socket.removeAllListeners('game/updated');
                  socket.removeAllListeners('game/phase_otc/bids/updated');
                  socket.removeAllListeners('game/phase_arenh/bids/updated');
                  socket.removeAllListeners('game/phase_spot_j_1/bids/updated');
                  
                  addMessage('System', 'Stopped event monitoring', 'system');
                }
              }}
              disabled={!socket}
            >
              Stop Event Monitoring
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SystemTester;