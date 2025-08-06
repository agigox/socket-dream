import React, { useState } from 'react';

const AdministrationTester = ({ socket, isConnected, addMessage }) => {
  const [gameId, setGameId] = useState('');
  const [botData, setBotData] = useState({ gameId: '', userId: '', botType: '' });
  const [hazardData, setHazardData] = useState({ gameId: '', hazardConfig: '{}' });
  const [deleteHazardData, setDeleteHazardData] = useState({ gameId: '', hazardId: '' });
  const [scenarioUpdateData, setScenarioUpdateData] = useState({ gameId: '', updateData: '{}' });
  
  const [responses, setResponses] = useState({});

  const handleGameStart = () => {
    if (!socket || !isConnected) return;
    
    if (!gameId) {
      addMessage('System', 'Please enter game ID', 'error');
      return;
    }

    addMessage('Client', `game/admin/start: ${gameId}`, 'sent');
    socket.emit('game/admin/start', gameId, (response) => {
      setResponses(prev => ({ ...prev, start: response }));
      addMessage('Server', `Game start response: ${JSON.stringify(response, null, 2)}`, 'received');
    });
  };

  const handleTimerPause = () => {
    if (!socket || !isConnected) return;
    
    if (!gameId) {
      addMessage('System', 'Please enter game ID', 'error');
      return;
    }

    addMessage('Client', `game/admin/timer_pause: ${gameId}`, 'sent');
    socket.emit('game/admin/timer_pause', gameId, (response) => {
      setResponses(prev => ({ ...prev, timerPause: response }));
      addMessage('Server', `Timer pause response: ${JSON.stringify(response, null, 2)}`, 'received');
    });
  };

  const handleTimerStart = () => {
    if (!socket || !isConnected) return;
    
    if (!gameId) {
      addMessage('System', 'Please enter game ID', 'error');
      return;
    }

    addMessage('Client', `game/admin/timer_start: ${gameId}`, 'sent');
    socket.emit('game/admin/timer_start', gameId, (response) => {
      setResponses(prev => ({ ...prev, timerStart: response }));
      addMessage('Server', `Timer start response: ${JSON.stringify(response, null, 2)}`, 'received');
    });
  };

  const handleGamePause = () => {
    if (!socket || !isConnected) return;
    
    if (!gameId) {
      addMessage('System', 'Please enter game ID', 'error');
      return;
    }

    addMessage('Client', `game/admin/game_pause: ${gameId}`, 'sent');
    socket.emit('game/admin/game_pause', gameId, (response) => {
      setResponses(prev => ({ ...prev, gamePause: response }));
      addMessage('Server', `Game pause response: ${JSON.stringify(response, null, 2)}`, 'received');
    });
  };

  const handleGameUnpause = () => {
    if (!socket || !isConnected) return;
    
    if (!gameId) {
      addMessage('System', 'Please enter game ID', 'error');
      return;
    }

    addMessage('Client', `game/admin/game_unpause: ${gameId}`, 'sent');
    socket.emit('game/admin/game_unpause', gameId, (response) => {
      setResponses(prev => ({ ...prev, gameUnpause: response }));
      addMessage('Server', `Game unpause response: ${JSON.stringify(response, null, 2)}`, 'received');
    });
  };

  const handleBotJoin = () => {
    if (!socket || !isConnected) return;
    
    const { gameId, userId, botType } = botData;
    if (!gameId || !userId || !botType) {
      addMessage('System', 'Please fill in all bot join fields', 'error');
      return;
    }

    addMessage('Client', `game/admin/bot_join: ${gameId}, ${userId}, ${botType}`, 'sent');
    socket.emit('game/admin/bot_join', gameId, userId, botType, (response) => {
      setResponses(prev => ({ ...prev, botJoin: response }));
      addMessage('Server', `Bot join response: ${JSON.stringify(response, null, 2)}`, 'received');
    });
  };

  const handleGetHazards = () => {
    if (!socket || !isConnected) return;
    
    if (!hazardData.gameId) {
      addMessage('System', 'Please enter game ID for hazards', 'error');
      return;
    }

    addMessage('Client', `game/admin/hazards: ${hazardData.gameId}`, 'sent');
    socket.emit('game/admin/hazards', hazardData.gameId, {}, (response) => {
      setResponses(prev => ({ ...prev, hazards: response }));
      addMessage('Server', `Hazards response: ${JSON.stringify(response, null, 2)}`, 'received');
    });
  };

  const handleCreateHazard = () => {
    if (!socket || !isConnected) return;
    
    const { gameId, hazardConfig } = hazardData;
    if (!gameId || !hazardConfig) {
      addMessage('System', 'Please fill in game ID and hazard config', 'error');
      return;
    }

    try {
      const parsedConfig = JSON.parse(hazardConfig);
      addMessage('Client', `game/admin/createHazard: ${gameId}`, 'sent');
      socket.emit('game/admin/createHazard', gameId, parsedConfig, (response) => {
        setResponses(prev => ({ ...prev, createHazard: response }));
        addMessage('Server', `Create hazard response: ${JSON.stringify(response, null, 2)}`, 'received');
      });
    } catch (error) {
      addMessage('System', 'Invalid JSON in hazard config', 'error');
    }
  };

  const handleDeleteHazard = () => {
    if (!socket || !isConnected) return;
    
    const { gameId, hazardId } = deleteHazardData;
    if (!gameId || !hazardId) {
      addMessage('System', 'Please fill in game ID and hazard ID', 'error');
      return;
    }

    addMessage('Client', `game/admin/deleteHazard: ${gameId}, ${hazardId}`, 'sent');
    socket.emit('game/admin/deleteHazard', gameId, hazardId, (response) => {
      setResponses(prev => ({ ...prev, deleteHazard: response }));
      addMessage('Server', `Delete hazard response: ${JSON.stringify(response, null, 2)}`, 'received');
    });
  };

  const handleUpdateScenario = () => {
    if (!socket || !isConnected) return;
    
    const { gameId, updateData } = scenarioUpdateData;
    if (!gameId || !updateData) {
      addMessage('System', 'Please fill in game ID and update data', 'error');
      return;
    }

    try {
      const parsedData = JSON.parse(updateData);
      addMessage('Client', `game/scenario/update: ${gameId}`, 'sent');
      socket.emit('game/scenario/update', gameId, parsedData, (response) => {
        setResponses(prev => ({ ...prev, scenarioUpdate: response }));
        addMessage('Server', `Scenario update response: ${JSON.stringify(response, null, 2)}`, 'received');
      });
    } catch (error) {
      addMessage('System', 'Invalid JSON in update data', 'error');
    }
  };

  return (
    <div className="tester-section">
      <div className="info-box">
        <p>Administration endpoints require RTE role and handle game control operations like starting/stopping games, managing bots, and hazard management.</p>
      </div>
      
      <div className="warning-box">
        <p>⚠️ These operations require RTE (administrator) privileges and may affect game state for all players.</p>
      </div>

      {/* Game Control */}
      <div className="endpoint-group">
        <div className="endpoint-header">
          <div className="endpoint-title">Game Control Operations</div>
          <div className="endpoint-method">CLIENT→SERVER</div>
        </div>
        <div className="endpoint-body">
          <div className="endpoint-description">
            Start, pause, and control game timing operations.
          </div>
          
          <div className="form-group">
            <label>Game ID:</label>
            <input
              type="text"
              value={gameId}
              onChange={(e) => setGameId(e.target.value)}
              placeholder="Game ID for control operations"
            />
          </div>
          
          <div className="button-group">
            <button className="test-button success" onClick={handleGameStart} disabled={!isConnected}>
              Start Game
            </button>
            <button className="test-button" onClick={handleTimerPause} disabled={!isConnected}>
              Pause Timer
            </button>
            <button className="test-button" onClick={handleTimerStart} disabled={!isConnected}>
              Resume Timer
            </button>
            <button className="test-button danger" onClick={handleGamePause} disabled={!isConnected}>
              Pause Game
            </button>
            <button className="test-button success" onClick={handleGameUnpause} disabled={!isConnected}>
              Resume Game
            </button>
          </div>
          
          {(responses.start || responses.timerPause || responses.timerStart || responses.gamePause || responses.gameUnpause) && (
            <div className="response-section">
              <div className="response-label">Latest Response:</div>
              <div className="response-content">
                {JSON.stringify(responses.start || responses.timerPause || responses.timerStart || responses.gamePause || responses.gameUnpause, null, 2)}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Bot Management */}
      <div className="endpoint-group">
        <div className="endpoint-header">
          <div className="endpoint-title">game/admin/bot_join</div>
          <div className="endpoint-method">CLIENT→SERVER</div>
        </div>
        <div className="endpoint-body">
          <div className="endpoint-description">
            Adds a bot player to the game.
          </div>
          
          <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '10px'}}>
            <input
              type="text"
              value={botData.gameId}
              onChange={(e) => setBotData(prev => ({ ...prev, gameId: e.target.value }))}
              placeholder="Game ID"
            />
            <input
              type="text"
              value={botData.userId}
              onChange={(e) => setBotData(prev => ({ ...prev, userId: e.target.value }))}
              placeholder="User ID"
            />
            <input
              type="text"
              value={botData.botType}
              onChange={(e) => setBotData(prev => ({ ...prev, botType: e.target.value }))}
              placeholder="Bot Type"
            />
          </div>
          
          <div className="button-group">
            <button className="test-button" onClick={handleBotJoin} disabled={!isConnected}>
              Add Bot
            </button>
          </div>
          
          {responses.botJoin && (
            <div className="response-section">
              <div className="response-label">Response:</div>
              <div className={`response-content ${responses.botJoin.status === 'success' ? 'response-success' : 'response-error'}`}>
                {JSON.stringify(responses.botJoin, null, 2)}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Hazard Management */}
      <div className="endpoint-group">
        <div className="endpoint-header">
          <div className="endpoint-title">Hazard Management</div>
          <div className="endpoint-method">CLIENT→SERVER</div>
        </div>
        <div className="endpoint-body">
          <div className="endpoint-description">
            Manage hazard events in the game.
          </div>
          
          {/* Get Hazards */}
          <div className="form-group">
            <label>Get Hazards:</label>
            <div style={{display: 'flex', gap: '10px'}}>
              <input
                type="text"
                value={hazardData.gameId}
                onChange={(e) => setHazardData(prev => ({ ...prev, gameId: e.target.value }))}
                placeholder="Game ID"
                style={{flex: 1}}
              />
              <button className="test-button" onClick={handleGetHazards} disabled={!isConnected}>
                Get Hazards
              </button>
            </div>
          </div>

          {/* Create Hazard */}
          <div className="form-group">
            <label>Create Hazard:</label>
            <textarea
              className="json-input"
              value={hazardData.hazardConfig}
              onChange={(e) => setHazardData(prev => ({ ...prev, hazardConfig: e.target.value }))}
              placeholder='{"type": "example", "severity": 1}'
            />
            <button className="test-button" onClick={handleCreateHazard} disabled={!isConnected}>
              Create Hazard
            </button>
          </div>

          {/* Delete Hazard */}
          <div className="form-group">
            <label>Delete Hazard:</label>
            <div style={{display: 'flex', gap: '10px'}}>
              <input
                type="text"
                value={deleteHazardData.gameId}
                onChange={(e) => setDeleteHazardData(prev => ({ ...prev, gameId: e.target.value }))}
                placeholder="Game ID"
                style={{flex: 1}}
              />
              <input
                type="text"
                value={deleteHazardData.hazardId}
                onChange={(e) => setDeleteHazardData(prev => ({ ...prev, hazardId: e.target.value }))}
                placeholder="Hazard ID"
                style={{flex: 1}}
              />
              <button className="test-button danger" onClick={handleDeleteHazard} disabled={!isConnected}>
                Delete Hazard
              </button>
            </div>
          </div>
          
          {(responses.hazards || responses.createHazard || responses.deleteHazard) && (
            <div className="response-section">
              <div className="response-label">Hazard Response:</div>
              <div className="response-content">
                {JSON.stringify(responses.hazards || responses.createHazard || responses.deleteHazard, null, 2)}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Scenario Update */}
      <div className="endpoint-group">
        <div className="endpoint-header">
          <div className="endpoint-title">game/scenario/update</div>
          <div className="endpoint-method">CLIENT→SERVER</div>
        </div>
        <div className="endpoint-body">
          <div className="endpoint-description">
            Updates scenario parameters for a game.
          </div>
          
          <div className="form-group">
            <label>Game ID:</label>
            <input
              type="text"
              value={scenarioUpdateData.gameId}
              onChange={(e) => setScenarioUpdateData(prev => ({ ...prev, gameId: e.target.value }))}
              placeholder="Game ID"
            />
          </div>
          
          <div className="form-group">
            <label>Update Data (JSON):</label>
            <textarea
              className="json-input"
              value={scenarioUpdateData.updateData}
              onChange={(e) => setScenarioUpdateData(prev => ({ ...prev, updateData: e.target.value }))}
              placeholder='{"parameter": "value"}'
            />
          </div>
          
          <div className="button-group">
            <button className="test-button" onClick={handleUpdateScenario} disabled={!isConnected}>
              Update Scenario
            </button>
          </div>
          
          {responses.scenarioUpdate && (
            <div className="response-section">
              <div className="response-label">Response:</div>
              <div className={`response-content ${responses.scenarioUpdate.status === 'success' ? 'response-success' : 'response-error'}`}>
                {JSON.stringify(responses.scenarioUpdate, null, 2)}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdministrationTester;