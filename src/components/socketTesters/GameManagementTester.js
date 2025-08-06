import React, { useState } from 'react';

const GameManagementTester = ({ socket, isConnected, addMessage }) => {
  const [initData, setInitData] = useState({ userId: '' });
  const [createGameData, setCreateGameData] = useState({ 
    scenario: '', 
    sessionName: '', 
    interconnection: false 
  });
  const [joinGameData, setJoinGameData] = useState({ 
    gameId: '', 
    userId: '', 
    actorId: '' 
  });
  const [kickData, setKickData] = useState({ gameId: '', actorId: '' });
  const [getGameData, setGetGameData] = useState({ gameId: '', userId: '' });
  const [stopGameData, setStopGameData] = useState({ gameId: '', actorId: '' });
  const [statusUpdateData, setStatusUpdateData] = useState({
    gameId: '',
    userId: '',
    statusBeforStart: 'NOT_READY'
  });
  
  const [responses, setResponses] = useState({});

  const handleGameInit = () => {
    if (!socket || !isConnected) return;
    
    const payload = initData.userId ? { userId: initData.userId } : {};
    addMessage('Client', `game/init: ${JSON.stringify(payload)}`, 'sent');
    
    socket.emit('game/init', payload, (response) => {
      setResponses(prev => ({ ...prev, init: response }));
      addMessage('Server', `Game init response: ${JSON.stringify(response, null, 2)}`, 'received');
    });
  };

  const handleCreateGame = () => {
    if (!socket || !isConnected) return;
    
    const { scenario, sessionName, interconnection } = createGameData;
    if (!scenario || !sessionName) {
      addMessage('System', 'Please fill in scenario and session name', 'error');
      return;
    }

    addMessage('Client', `game/create: ${scenario}, ${sessionName}, ${interconnection}`, 'sent');
    socket.emit('game/create', scenario, sessionName, interconnection, (response) => {
      setResponses(prev => ({ ...prev, create: response }));
      addMessage('Server', `Create game response: ${JSON.stringify(response, null, 2)}`, 'received');
    });
  };

  const handleJoinGame = () => {
    if (!socket || !isConnected) return;
    
    const { gameId, userId, actorId } = joinGameData;
    if (!gameId || !userId || !actorId) {
      addMessage('System', 'Please fill in all join game fields', 'error');
      return;
    }

    addMessage('Client', `game/join: ${gameId}, ${userId}, ${actorId}`, 'sent');
    socket.emit('game/join', gameId, userId, actorId, (response) => {
      setResponses(prev => ({ ...prev, join: response }));
      addMessage('Server', `Join game response: ${JSON.stringify(response, null, 2)}`, 'received');
    });
  };

  const handleKickPlayer = () => {
    if (!socket || !isConnected) return;
    
    const { gameId, actorId } = kickData;
    if (!gameId || !actorId) {
      addMessage('System', 'Please fill in game ID and actor ID', 'error');
      return;
    }

    addMessage('Client', `game/kick: ${gameId}, ${actorId}`, 'sent');
    socket.emit('game/kick', gameId, actorId, (response) => {
      setResponses(prev => ({ ...prev, kick: response }));
      addMessage('Server', `Kick player response: ${JSON.stringify(response, null, 2)}`, 'received');
    });
  };

  const handleGetGame = () => {
    if (!socket || !isConnected) return;
    
    const { gameId, userId } = getGameData;
    if (!gameId || !userId) {
      addMessage('System', 'Please fill in game ID and user ID', 'error');
      return;
    }

    addMessage('Client', `game/get: ${gameId}, ${userId}`, 'sent');
    socket.emit('game/get', gameId, userId, (response) => {
      setResponses(prev => ({ ...prev, get: response }));
      addMessage('Server', `Get game response: Game state received`, 'received');
    });
  };

  const handleListGames = () => {
    if (!socket || !isConnected) return;
    
    addMessage('Client', 'game/list', 'sent');
    socket.emit('game/list', (response) => {
      setResponses(prev => ({ ...prev, list: response }));
      addMessage('Server', `List games response: ${response.length} games found`, 'received');
    });
  };

  const handleSubscribeToGameList = () => {
    if (!socket || !isConnected) return;
    
    addMessage('Client', 'game/list/subscribe', 'sent');
    socket.emit('game/list/subscribe');
    addMessage('System', 'Subscribed to game list updates', 'system');
  };

  const handleUnsubscribeFromGameList = () => {
    if (!socket || !isConnected) return;
    
    addMessage('Client', 'game/list/unsubscribe', 'sent');
    socket.emit('game/list/unsubscribe');
    addMessage('System', 'Unsubscribed from game list updates', 'system');
  };

  const handleGetScenarios = () => {
    if (!socket || !isConnected) return;
    
    addMessage('Client', 'game/scenario/list', 'sent');
    socket.emit('game/scenario/list', (response) => {
      setResponses(prev => ({ ...prev, scenarios: response }));
      addMessage('Server', `Scenarios response: ${JSON.stringify(response, null, 2)}`, 'received');
    });
  };

  const handleStopGame = () => {
    if (!socket || !isConnected) return;
    
    const { gameId, actorId } = stopGameData;
    if (!gameId || !actorId) {
      addMessage('System', 'Please fill in game ID and actor ID', 'error');
      return;
    }

    addMessage('Client', `game/stop: ${gameId}, ${actorId}`, 'sent');
    socket.emit('game/stop', gameId, actorId, (response) => {
      setResponses(prev => ({ ...prev, stop: response }));
      addMessage('Server', `Stop game response: ${JSON.stringify(response, null, 2)}`, 'received');
    });
  };

  const handleUpdateStatusBeforeStart = () => {
    if (!socket || !isConnected) return;
    
    const { gameId, userId, statusBeforStart } = statusUpdateData;
    if (!gameId || !userId) {
      addMessage('System', 'Please fill in game ID and user ID', 'error');
      return;
    }

    addMessage('Client', `/game/statusBeforStartGame/update: ${gameId}, ${userId}, ${statusBeforStart}`, 'sent');
    socket.emit('/game/statusBeforStartGame/update', gameId, userId, statusBeforStart, (response) => {
      setResponses(prev => ({ ...prev, statusUpdate: response }));
      addMessage('Server', `Status update response: ${JSON.stringify(response, null, 2)}`, 'received');
    });
  };

  return (
    <div className="tester-section">
      <div className="info-box">
        <p>Game management endpoints handle game creation, joining, listing, and basic game operations. Most require session authentication.</p>
      </div>

      {/* Game Init */}
      <div className="endpoint-group">
        <div className="endpoint-header">
          <div className="endpoint-title">game/init</div>
          <div className="endpoint-method">CLIENT→SERVER</div>
        </div>
        <div className="endpoint-body">
          <div className="endpoint-description">
            Initializes user session and returns assigned user ID.
          </div>
          
          <div className="form-group">
            <label>User ID (optional):</label>
            <input
              type="text"
              value={initData.userId}
              onChange={(e) => setInitData({ userId: e.target.value })}
              placeholder="Optional existing user ID"
            />
          </div>
          
          <div className="button-group">
            <button className="test-button" onClick={handleGameInit} disabled={!isConnected}>
              Initialize Game
            </button>
          </div>
          
          {responses.init && (
            <div className="response-section">
              <div className="response-label">Response:</div>
              <div className="response-content response-success">
                {JSON.stringify(responses.init, null, 2)}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Create Game */}
      <div className="endpoint-group">
        <div className="endpoint-header">
          <div className="endpoint-title">game/create</div>
          <div className="endpoint-method">CLIENT→SERVER</div>
        </div>
        <div className="endpoint-body">
          <div className="endpoint-description">
            Creates a new game session with specified parameters.
          </div>
          
          <div className="form-group">
            <label>Scenario:</label>
            <input
              type="text"
              value={createGameData.scenario}
              onChange={(e) => setCreateGameData(prev => ({ ...prev, scenario: e.target.value }))}
              placeholder="Scenario ID"
            />
          </div>
          
          <div className="form-group">
            <label>Session Name:</label>
            <input
              type="text"
              value={createGameData.sessionName}
              onChange={(e) => setCreateGameData(prev => ({ ...prev, sessionName: e.target.value }))}
              placeholder="My Game Session"
            />
          </div>
          
          <div className="form-group">
            <label>
              <input
                type="checkbox"
                checked={createGameData.interconnection}
                onChange={(e) => setCreateGameData(prev => ({ ...prev, interconnection: e.target.checked }))}
              />
              Enable Interconnection
            </label>
          </div>
          
          <div className="button-group">
            <button className="test-button" onClick={handleCreateGame} disabled={!isConnected}>
              Create Game
            </button>
          </div>
          
          {responses.create && (
            <div className="response-section">
              <div className="response-label">Response:</div>
              <div className={`response-content ${responses.create.status === 'success' ? 'response-success' : 'response-error'}`}>
                {JSON.stringify(responses.create, null, 2)}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Game List Operations */}
      <div className="endpoint-group">
        <div className="endpoint-header">
          <div className="endpoint-title">Game List Operations</div>
          <div className="endpoint-method">CLIENT→SERVER</div>
        </div>
        <div className="endpoint-body">
          <div className="endpoint-description">
            List games, subscribe to updates, and unsubscribe.
          </div>
          
          <div className="button-group">
            <button className="test-button" onClick={handleListGames} disabled={!isConnected}>
              List Games
            </button>
            <button className="test-button success" onClick={handleSubscribeToGameList} disabled={!isConnected}>
              Subscribe to Updates
            </button>
            <button className="test-button danger" onClick={handleUnsubscribeFromGameList} disabled={!isConnected}>
              Unsubscribe
            </button>
            <button className="test-button" onClick={handleGetScenarios} disabled={!isConnected}>
              Get Scenarios
            </button>
          </div>
          
          {(responses.list || responses.scenarios) && (
            <div className="response-section">
              <div className="response-label">Latest Response:</div>
              <div className="response-content response-success">
                {JSON.stringify(responses.list || responses.scenarios, null, 2)}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Join Game */}
      <div className="endpoint-group">
        <div className="endpoint-header">
          <div className="endpoint-title">game/join</div>
          <div className="endpoint-method">CLIENT→SERVER</div>
        </div>
        <div className="endpoint-body">
          <div className="endpoint-description">
            Joins user to a game as specified actor.
          </div>
          
          <div style={{display: 'flex', gap: '10px', marginBottom: '15px'}}>
            <input
              type="text"
              value={joinGameData.gameId}
              onChange={(e) => setJoinGameData(prev => ({ ...prev, gameId: e.target.value }))}
              placeholder="Game ID"
              style={{flex: 1}}
            />
            <input
              type="text"
              value={joinGameData.userId}
              onChange={(e) => setJoinGameData(prev => ({ ...prev, userId: e.target.value }))}
              placeholder="User ID"
              style={{flex: 1}}
            />
            <input
              type="text"
              value={joinGameData.actorId}
              onChange={(e) => setJoinGameData(prev => ({ ...prev, actorId: e.target.value }))}
              placeholder="Actor ID"
              style={{flex: 1}}
            />
          </div>
          
          <div className="button-group">
            <button className="test-button" onClick={handleJoinGame} disabled={!isConnected}>
              Join Game
            </button>
          </div>
          
          {responses.join && (
            <div className="response-section">
              <div className="response-label">Response:</div>
              <div className={`response-content ${responses.join.status === 'success' ? 'response-success' : 'response-error'}`}>
                {JSON.stringify(responses.join, null, 2)}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Additional Operations */}
      <div className="endpoint-group">
        <div className="endpoint-header">
          <div className="endpoint-title">Additional Game Operations</div>
          <div className="endpoint-method">CLIENT→SERVER</div>
        </div>
        <div className="endpoint-body">
          
          {/* Get Game */}
          <div className="form-group">
            <label>Get Game State:</label>
            <div style={{display: 'flex', gap: '10px', marginBottom: '10px'}}>
              <input
                type="text"
                value={getGameData.gameId}
                onChange={(e) => setGetGameData(prev => ({ ...prev, gameId: e.target.value }))}
                placeholder="Game ID"
                style={{flex: 1}}
              />
              <input
                type="text"
                value={getGameData.userId}
                onChange={(e) => setGetGameData(prev => ({ ...prev, userId: e.target.value }))}
                placeholder="User ID"
                style={{flex: 1}}
              />
              <button className="test-button" onClick={handleGetGame} disabled={!isConnected}>
                Get Game
              </button>
            </div>
          </div>

          {/* Kick Player */}
          <div className="form-group">
            <label>Kick Player:</label>
            <div style={{display: 'flex', gap: '10px', marginBottom: '10px'}}>
              <input
                type="text"
                value={kickData.gameId}
                onChange={(e) => setKickData(prev => ({ ...prev, gameId: e.target.value }))}
                placeholder="Game ID"
                style={{flex: 1}}
              />
              <input
                type="text"
                value={kickData.actorId}
                onChange={(e) => setKickData(prev => ({ ...prev, actorId: e.target.value }))}
                placeholder="Actor ID"
                style={{flex: 1}}
              />
              <button className="test-button danger" onClick={handleKickPlayer} disabled={!isConnected}>
                Kick
              </button>
            </div>
          </div>

          {/* Stop Game */}
          <div className="form-group">
            <label>Stop Game:</label>
            <div style={{display: 'flex', gap: '10px', marginBottom: '10px'}}>
              <input
                type="text"
                value={stopGameData.gameId}
                onChange={(e) => setStopGameData(prev => ({ ...prev, gameId: e.target.value }))}
                placeholder="Game ID"
                style={{flex: 1}}
              />
              <input
                type="text"
                value={stopGameData.actorId}
                onChange={(e) => setStopGameData(prev => ({ ...prev, actorId: e.target.value }))}
                placeholder="Actor ID"
                style={{flex: 1}}
              />
              <button className="test-button danger" onClick={handleStopGame} disabled={!isConnected}>
                Stop Game
              </button>
            </div>
          </div>

          {/* Status Update */}
          <div className="form-group">
            <label>Update Status Before Start:</label>
            <div style={{display: 'flex', gap: '10px', marginBottom: '10px'}}>
              <input
                type="text"
                value={statusUpdateData.gameId}
                onChange={(e) => setStatusUpdateData(prev => ({ ...prev, gameId: e.target.value }))}
                placeholder="Game ID"
                style={{flex: 1}}
              />
              <input
                type="text"
                value={statusUpdateData.userId}
                onChange={(e) => setStatusUpdateData(prev => ({ ...prev, userId: e.target.value }))}
                placeholder="User ID"
                style={{flex: 1}}
              />
              <select
                value={statusUpdateData.statusBeforStart}
                onChange={(e) => setStatusUpdateData(prev => ({ ...prev, statusBeforStart: e.target.value }))}
                style={{flex: 1}}
              >
                <option value="NOT_READY">NOT_READY</option>
                <option value="READY">READY</option>
              </select>
              <button className="test-button" onClick={handleUpdateStatusBeforeStart} disabled={!isConnected}>
                Update Status
              </button>
            </div>
          </div>
          
          {/* Response Display */}
          {(responses.get || responses.kick || responses.stop || responses.statusUpdate) && (
            <div className="response-section">
              <div className="response-label">Latest Response:</div>
              <div className="response-content">
                {JSON.stringify(responses.get || responses.kick || responses.stop || responses.statusUpdate, null, 2)}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default GameManagementTester;