import React, { useState } from 'react';

const ProductionTester = ({ socket, isConnected, addMessage }) => {
  const [productionData, setProductionData] = useState({
    gameId: '',
    actorId: '',
    unitId: '',
    plannedPower: '',
    started: false,
    predictedConsumption: '',
    isInMaintenance: false
  });
  
  const [enrData, setEnrData] = useState({
    gameId: '',
    actorId: '',
    unitId: '',
    started: false
  });
  
  const [maData, setMaData] = useState({
    gameId: '',
    actorId: '',
    unitId: '',
    upPrice: '',
    downPrice: ''
  });
  
  const [responses, setResponses] = useState({});

  const handleProductionUpdate = () => {
    if (!socket || !isConnected) return;
    
    const { gameId, actorId, unitId, plannedPower, started, predictedConsumption, isInMaintenance } = productionData;
    if (!gameId || !actorId || !unitId || !plannedPower) {
      addMessage('System', 'Please fill in required production fields', 'error');
      return;
    }

    const data = {
      unitId,
      planned_power: parseFloat(plannedPower),
      started,
      is_in_maintenance: isInMaintenance
    };

    if (predictedConsumption) {
      data.predicted_consumption = parseFloat(predictedConsumption);
    }

    addMessage('Client', `game/production/update: ${gameId}, ${actorId}`, 'sent');
    socket.emit('game/production/update', gameId, actorId, data, (response) => {
      setResponses(prev => ({ ...prev, production: response }));
      addMessage('Server', `Production update response: ${JSON.stringify(response, null, 2)}`, 'received');
    });
  };

  const handleEnrUpdate = () => {
    if (!socket || !isConnected) return;
    
    const { gameId, actorId, unitId, started } = enrData;
    if (!gameId || !actorId || !unitId) {
      addMessage('System', 'Please fill in all ENR fields', 'error');
      return;
    }

    addMessage('Client', `game/phase_enr/update: ${gameId}, ${actorId}, ${unitId}`, 'sent');
    socket.emit('game/phase_enr/update', gameId, actorId, unitId, started, (response) => {
      setResponses(prev => ({ ...prev, enr: response }));
      addMessage('Server', `ENR update response: ${JSON.stringify(response, null, 2)}`, 'received');
    });
  };

  const handleMaUpdate = () => {
    if (!socket || !isConnected) return;
    
    const { gameId, actorId, unitId, upPrice, downPrice } = maData;
    if (!gameId || !actorId || !unitId || !upPrice || !downPrice) {
      addMessage('System', 'Please fill in all MA fields', 'error');
      return;
    }

    const data = {
      unitId,
      up: { price: parseFloat(upPrice) },
      down: { price: parseFloat(downPrice) }
    };

    addMessage('Client', `game/phase_ma/update: ${gameId}, ${actorId}`, 'sent');
    socket.emit('game/phase_ma/update', gameId, actorId, data, (response) => {
      setResponses(prev => ({ ...prev, ma: response }));
      addMessage('Server', `MA update response: ${JSON.stringify(response, null, 2)}`, 'received');
    });
  };

  return (
    <div className="tester-section">
      <div className="info-box">
        <p>Production management endpoints handle production unit planning, renewable energy updates, and balancing market operations.</p>
      </div>

      {/* Production Update */}
      <div className="endpoint-group">
        <div className="endpoint-header">
          <div className="endpoint-title">game/production/update</div>
          <div className="endpoint-method">CLIENT→SERVER</div>
        </div>
        <div className="endpoint-body">
          <div className="endpoint-description">
            Updates production unit planning and status.
          </div>
          
          <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '15px'}}>
            <input
              type="text"
              value={productionData.gameId}
              onChange={(e) => setProductionData(prev => ({ ...prev, gameId: e.target.value }))}
              placeholder="Game ID"
            />
            <input
              type="text"
              value={productionData.actorId}
              onChange={(e) => setProductionData(prev => ({ ...prev, actorId: e.target.value }))}
              placeholder="Actor ID"
            />
            <input
              type="text"
              value={productionData.unitId}
              onChange={(e) => setProductionData(prev => ({ ...prev, unitId: e.target.value }))}
              placeholder="Unit ID"
            />
            <input
              type="number"
              value={productionData.plannedPower}
              onChange={(e) => setProductionData(prev => ({ ...prev, plannedPower: e.target.value }))}
              placeholder="Planned Power"
            />
            <input
              type="number"
              value={productionData.predictedConsumption}
              onChange={(e) => setProductionData(prev => ({ ...prev, predictedConsumption: e.target.value }))}
              placeholder="Predicted Consumption (optional)"
            />
          </div>
          
          <div style={{marginBottom: '15px'}}>
            <label>
              <input
                type="checkbox"
                checked={productionData.started}
                onChange={(e) => setProductionData(prev => ({ ...prev, started: e.target.checked }))}
              />
              Unit Started
            </label>
          </div>
          
          <div style={{marginBottom: '15px'}}>
            <label>
              <input
                type="checkbox"
                checked={productionData.isInMaintenance}
                onChange={(e) => setProductionData(prev => ({ ...prev, isInMaintenance: e.target.checked }))}
              />
              In Maintenance
            </label>
          </div>
          
          <div className="button-group">
            <button className="test-button" onClick={handleProductionUpdate} disabled={!isConnected}>
              Update Production
            </button>
          </div>
          
          {responses.production && (
            <div className="response-section">
              <div className="response-label">Response:</div>
              <div className={`response-content ${responses.production.status === 'success' ? 'response-success' : 'response-error'}`}>
                {JSON.stringify(responses.production, null, 2)}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ENR Update */}
      <div className="endpoint-group">
        <div className="endpoint-header">
          <div className="endpoint-title">game/phase_enr/update</div>
          <div className="endpoint-method">CLIENT→SERVER</div>
        </div>
        <div className="endpoint-body">
          <div className="endpoint-description">
            Updates renewable energy unit status.
          </div>
          
          <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '10px', marginBottom: '15px'}}>
            <input
              type="text"
              value={enrData.gameId}
              onChange={(e) => setEnrData(prev => ({ ...prev, gameId: e.target.value }))}
              placeholder="Game ID"
            />
            <input
              type="text"
              value={enrData.actorId}
              onChange={(e) => setEnrData(prev => ({ ...prev, actorId: e.target.value }))}
              placeholder="Actor ID"
            />
            <input
              type="text"
              value={enrData.unitId}
              onChange={(e) => setEnrData(prev => ({ ...prev, unitId: e.target.value }))}
              placeholder="Unit ID"
            />
          </div>
          
          <div style={{marginBottom: '15px'}}>
            <label>
              <input
                type="checkbox"
                checked={enrData.started}
                onChange={(e) => setEnrData(prev => ({ ...prev, started: e.target.checked }))}
              />
              Start Renewable Unit
            </label>
          </div>
          
          <div className="button-group">
            <button className="test-button" onClick={handleEnrUpdate} disabled={!isConnected}>
              Update ENR
            </button>
          </div>
          
          {responses.enr && (
            <div className="response-section">
              <div className="response-label">Response:</div>
              <div className={`response-content ${responses.enr.status === 'success' ? 'response-success' : 'response-error'}`}>
                {JSON.stringify(responses.enr, null, 2)}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Balancing Market Update */}
      <div className="endpoint-group">
        <div className="endpoint-header">
          <div className="endpoint-title">game/phase_ma/update</div>
          <div className="endpoint-method">CLIENT→SERVER</div>
        </div>
        <div className="endpoint-body">
          <div className="endpoint-description">
            Updates balancing market production offers.
          </div>
          
          <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '15px'}}>
            <input
              type="text"
              value={maData.gameId}
              onChange={(e) => setMaData(prev => ({ ...prev, gameId: e.target.value }))}
              placeholder="Game ID"
            />
            <input
              type="text"
              value={maData.actorId}
              onChange={(e) => setMaData(prev => ({ ...prev, actorId: e.target.value }))}
              placeholder="Actor ID"
            />
            <input
              type="text"
              value={maData.unitId}
              onChange={(e) => setMaData(prev => ({ ...prev, unitId: e.target.value }))}
              placeholder="Unit ID"
            />
            <input
              type="number"
              value={maData.upPrice}
              onChange={(e) => setMaData(prev => ({ ...prev, upPrice: e.target.value }))}
              placeholder="Up Price"
            />
            <input
              type="number"
              value={maData.downPrice}
              onChange={(e) => setMaData(prev => ({ ...prev, downPrice: e.target.value }))}
              placeholder="Down Price"
            />
          </div>
          
          <div className="button-group">
            <button className="test-button" onClick={handleMaUpdate} disabled={!isConnected}>
              Update Balancing Market
            </button>
          </div>
          
          {responses.ma && (
            <div className="response-section">
              <div className="response-label">Response:</div>
              <div className={`response-content ${responses.ma.status === 'success' ? 'response-success' : 'response-error'}`}>
                {JSON.stringify(responses.ma, null, 2)}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ProductionTester;