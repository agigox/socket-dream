import React, { useState } from 'react';

const TradingPhasesTester = ({ socket, isConnected, addMessage }) => {
  const [otcBidData, setOtcBidData] = useState({
    gameId: '', actorId: '', bidType: 'buy', bidTarget: '', volume: '', price: ''
  });
  const [ijBidData, setIjBidData] = useState({
    gameId: '', actorId: '', bidType: 'buy', volume: '', price: ''
  });
  const [spotBidData, setSpotBidData] = useState({
    gameId: '', actorId: '', bidType: 'buy', volume: '', price: ''
  });
  const [arenhBidData, setArenhBidData] = useState({
    gameId: '', actorId: '', bidType: 'buy', volume: '', price: ''
  });
  const [rpBidData, setRpBidData] = useState({
    gameId: '', actorId: '', volume: '', price: ''
  });
  const [deleteBidData, setDeleteBidData] = useState({ gameId: '', bidId: '' });
  
  const [responses, setResponses] = useState({});

  const handleOTCBid = () => {
    if (!socket || !isConnected) return;
    
    const { gameId, actorId, bidType, bidTarget, volume, price } = otcBidData;
    if (!gameId || !actorId || !bidTarget || !volume || !price) {
      addMessage('System', 'Please fill in all OTC bid fields', 'error');
      return;
    }

    const data = {
      bid_type: bidType,
      bid_target: bidTarget,
      bid_volume: parseFloat(volume),
      bid_price: parseFloat(price)
    };

    addMessage('Client', `game/phase_otc/bid_upsert: ${gameId}`, 'sent');
    socket.emit('game/phase_otc/bid_upsert', gameId, actorId, data, (response) => {
      setResponses(prev => ({ ...prev, otc: response }));
      addMessage('Server', `OTC Bid response: ${JSON.stringify(response, null, 2)}`, 'received');
    });
  };

  const handleIJBid = () => {
    if (!socket || !isConnected) return;
    
    const { gameId, actorId, bidType, volume, price } = ijBidData;
    if (!gameId || !actorId || !volume || !price) {
      addMessage('System', 'Please fill in all IJ bid fields', 'error');
      return;
    }

    const data = {
      bid_type: bidType,
      volume: parseFloat(volume),
      price: parseFloat(price)
    };

    addMessage('Client', `game/phase_ij/bid_upsert: ${gameId}`, 'sent');
    socket.emit('game/phase_ij/bid_upsert', gameId, actorId, data, (response) => {
      setResponses(prev => ({ ...prev, ij: response }));
      addMessage('Server', `IJ Bid response: ${JSON.stringify(response, null, 2)}`, 'received');
    });
  };

  const handleSpotBid = () => {
    if (!socket || !isConnected) return;
    
    const { gameId, actorId, bidType, volume, price } = spotBidData;
    if (!gameId || !actorId || !volume || !price) {
      addMessage('System', 'Please fill in all SPOT bid fields', 'error');
      return;
    }

    const data = {
      bid_type: bidType,
      bid_volume: parseFloat(volume),
      bid_price: parseFloat(price)
    };

    addMessage('Client', `game/phase_spot_j_1/bid_upsert: ${gameId}`, 'sent');
    socket.emit('game/phase_spot_j_1/bid_upsert', gameId, actorId, data, (response) => {
      setResponses(prev => ({ ...prev, spot: response }));
      addMessage('Server', `SPOT Bid response: ${JSON.stringify(response, null, 2)}`, 'received');
    });
  };

  const handleArenhBid = () => {
    if (!socket || !isConnected) return;
    
    const { gameId, actorId, bidType, volume, price } = arenhBidData;
    if (!gameId || !actorId || !volume || !price) {
      addMessage('System', 'Please fill in all ARENH bid fields', 'error');
      return;
    }

    const data = {
      bid_type: bidType,
      bid_volume: parseFloat(volume),
      bid_price: parseFloat(price)
    };

    addMessage('Client', `game/phase_arenh/bid: ${gameId}`, 'sent');
    socket.emit('game/phase_arenh/bid', gameId, actorId, data, (response) => {
      setResponses(prev => ({ ...prev, arenh: response }));
      addMessage('Server', `ARENH Bid response: ${JSON.stringify(response, null, 2)}`, 'received');
    });
  };

  const handleRPBid = () => {
    if (!socket || !isConnected) return;
    
    const { gameId, actorId, volume, price } = rpBidData;
    if (!gameId || !actorId || !volume || !price) {
      addMessage('System', 'Please fill in all RP bid fields', 'error');
      return;
    }

    const data = {
      volume: parseFloat(volume),
      price: parseFloat(price)
    };

    addMessage('Client', `game/phase_rp/bid_create: ${gameId}`, 'sent');
    socket.emit('game/phase_rp/bid_create', gameId, actorId, data, (response) => {
      setResponses(prev => ({ ...prev, rp: response }));
      addMessage('Server', `RP Bid response: ${JSON.stringify(response, null, 2)}`, 'received');
    });
  };

  const handleDeleteBid = (endpoint) => {
    if (!socket || !isConnected) return;
    
    const { gameId, bidId } = deleteBidData;
    if (!gameId || !bidId) {
      addMessage('System', 'Please fill in game ID and bid ID', 'error');
      return;
    }

    addMessage('Client', `${endpoint}: ${gameId}, ${bidId}`, 'sent');
    socket.emit(endpoint, gameId, bidId, (response) => {
      setResponses(prev => ({ ...prev, delete: response }));
      addMessage('Server', `Delete response: ${JSON.stringify(response, null, 2)}`, 'received');
    });
  };

  return (
    <div className="tester-section">
      <div className="info-box">
        <p>Trading phase endpoints handle bid operations across different market phases: OTC, Intraday (IJ), Day-Ahead (SPOT), ARENH, and Loss Compensation (RP).</p>
      </div>

      {/* OTC Trading */}
      <div className="endpoint-group">
        <div className="endpoint-header">
          <div className="endpoint-title">OTC Trading - game/phase_otc/bid_upsert</div>
          <div className="endpoint-method">CLIENT→SERVER</div>
        </div>
        <div className="endpoint-body">
          <div className="endpoint-description">
            Creates or updates an Over-The-Counter bid between actors.
          </div>
          
          <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px'}}>
            <input
              type="text"
              value={otcBidData.gameId}
              onChange={(e) => setOtcBidData(prev => ({ ...prev, gameId: e.target.value }))}
              placeholder="Game ID"
            />
            <input
              type="text"
              value={otcBidData.actorId}
              onChange={(e) => setOtcBidData(prev => ({ ...prev, actorId: e.target.value }))}
              placeholder="Actor ID"
            />
            <select
              value={otcBidData.bidType}
              onChange={(e) => setOtcBidData(prev => ({ ...prev, bidType: e.target.value }))}
            >
              <option value="buy">Buy</option>
              <option value="sell">Sell</option>
            </select>
            <input
              type="text"
              value={otcBidData.bidTarget}
              onChange={(e) => setOtcBidData(prev => ({ ...prev, bidTarget: e.target.value }))}
              placeholder="Target Actor ID"
            />
            <input
              type="number"
              value={otcBidData.volume}
              onChange={(e) => setOtcBidData(prev => ({ ...prev, volume: e.target.value }))}
              placeholder="Volume"
            />
            <input
              type="number"
              value={otcBidData.price}
              onChange={(e) => setOtcBidData(prev => ({ ...prev, price: e.target.value }))}
              placeholder="Price"
            />
          </div>
          
          <div className="button-group">
            <button className="test-button" onClick={handleOTCBid} disabled={!isConnected}>
              Create OTC Bid
            </button>
          </div>
          
          {responses.otc && (
            <div className="response-section">
              <div className="response-label">Response:</div>
              <div className={`response-content ${responses.otc.status === 'success' ? 'response-success' : 'response-error'}`}>
                {JSON.stringify(responses.otc, null, 2)}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Intraday Market */}
      <div className="endpoint-group">
        <div className="endpoint-header">
          <div className="endpoint-title">Intraday Market - game/phase_ij/bid_upsert</div>
          <div className="endpoint-method">CLIENT→SERVER</div>
        </div>
        <div className="endpoint-body">
          <div className="endpoint-description">
            Creates or updates an intraday market bid.
          </div>
          
          <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px'}}>
            <input
              type="text"
              value={ijBidData.gameId}
              onChange={(e) => setIjBidData(prev => ({ ...prev, gameId: e.target.value }))}
              placeholder="Game ID"
            />
            <input
              type="text"
              value={ijBidData.actorId}
              onChange={(e) => setIjBidData(prev => ({ ...prev, actorId: e.target.value }))}
              placeholder="Actor ID"
            />
            <select
              value={ijBidData.bidType}
              onChange={(e) => setIjBidData(prev => ({ ...prev, bidType: e.target.value }))}
            >
              <option value="buy">Buy</option>
              <option value="sell">Sell</option>
            </select>
            <input
              type="number"
              value={ijBidData.volume}
              onChange={(e) => setIjBidData(prev => ({ ...prev, volume: e.target.value }))}
              placeholder="Volume"
            />
            <input
              type="number"
              value={ijBidData.price}
              onChange={(e) => setIjBidData(prev => ({ ...prev, price: e.target.value }))}
              placeholder="Price"
            />
          </div>
          
          <div className="button-group">
            <button className="test-button" onClick={handleIJBid} disabled={!isConnected}>
              Create IJ Bid
            </button>
          </div>
          
          {responses.ij && (
            <div className="response-section">
              <div className="response-label">Response:</div>
              <div className={`response-content ${responses.ij.status === 'success' ? 'response-success' : 'response-error'}`}>
                {JSON.stringify(responses.ij, null, 2)}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Day-Ahead Market */}
      <div className="endpoint-group">
        <div className="endpoint-header">
          <div className="endpoint-title">Day-Ahead Market - game/phase_spot_j_1/bid_upsert</div>
          <div className="endpoint-method">CLIENT→SERVER</div>
        </div>
        <div className="endpoint-body">
          <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px'}}>
            <input
              type="text"
              value={spotBidData.gameId}
              onChange={(e) => setSpotBidData(prev => ({ ...prev, gameId: e.target.value }))}
              placeholder="Game ID"
            />
            <input
              type="text"
              value={spotBidData.actorId}
              onChange={(e) => setSpotBidData(prev => ({ ...prev, actorId: e.target.value }))}
              placeholder="Actor ID"
            />
            <select
              value={spotBidData.bidType}
              onChange={(e) => setSpotBidData(prev => ({ ...prev, bidType: e.target.value }))}
            >
              <option value="buy">Buy</option>
              <option value="sell">Sell</option>
            </select>
            <input
              type="number"
              value={spotBidData.volume}
              onChange={(e) => setSpotBidData(prev => ({ ...prev, volume: e.target.value }))}
              placeholder="Volume"
            />
            <input
              type="number"
              value={spotBidData.price}
              onChange={(e) => setSpotBidData(prev => ({ ...prev, price: e.target.value }))}
              placeholder="Price"
            />
          </div>
          
          <div className="button-group">
            <button className="test-button" onClick={handleSpotBid} disabled={!isConnected}>
              Create SPOT Bid
            </button>
          </div>
          
          {responses.spot && (
            <div className="response-section">
              <div className="response-label">Response:</div>
              <div className={`response-content ${responses.spot.status === 'success' ? 'response-success' : 'response-error'}`}>
                {JSON.stringify(responses.spot, null, 2)}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ARENH */}
      <div className="endpoint-group">
        <div className="endpoint-header">
          <div className="endpoint-title">ARENH - game/phase_arenh/bid</div>
          <div className="endpoint-method">CLIENT→SERVER</div>
        </div>
        <div className="endpoint-body">
          <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px'}}>
            <input
              type="text"
              value={arenhBidData.gameId}
              onChange={(e) => setArenhBidData(prev => ({ ...prev, gameId: e.target.value }))}
              placeholder="Game ID"
            />
            <input
              type="text"
              value={arenhBidData.actorId}
              onChange={(e) => setArenhBidData(prev => ({ ...prev, actorId: e.target.value }))}
              placeholder="Actor ID"
            />
            <select
              value={arenhBidData.bidType}
              onChange={(e) => setArenhBidData(prev => ({ ...prev, bidType: e.target.value }))}
            >
              <option value="buy">Buy</option>
              <option value="sell">Sell</option>
            </select>
            <input
              type="number"
              value={arenhBidData.volume}
              onChange={(e) => setArenhBidData(prev => ({ ...prev, volume: e.target.value }))}
              placeholder="Volume"
            />
            <input
              type="number"
              value={arenhBidData.price}
              onChange={(e) => setArenhBidData(prev => ({ ...prev, price: e.target.value }))}
              placeholder="Price"
            />
          </div>
          
          <div className="button-group">
            <button className="test-button" onClick={handleArenhBid} disabled={!isConnected}>
              Create ARENH Bid
            </button>
          </div>
          
          {responses.arenh && (
            <div className="response-section">
              <div className="response-label">Response:</div>
              <div className={`response-content ${responses.arenh.status === 'success' ? 'response-success' : 'response-error'}`}>
                {JSON.stringify(responses.arenh, null, 2)}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Loss Compensation */}
      <div className="endpoint-group">
        <div className="endpoint-header">
          <div className="endpoint-title">Loss Compensation - game/phase_rp/bid_create</div>
          <div className="endpoint-method">CLIENT→SERVER</div>
        </div>
        <div className="endpoint-body">
          <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px'}}>
            <input
              type="text"
              value={rpBidData.gameId}
              onChange={(e) => setRpBidData(prev => ({ ...prev, gameId: e.target.value }))}
              placeholder="Game ID"
            />
            <input
              type="text"
              value={rpBidData.actorId}
              onChange={(e) => setRpBidData(prev => ({ ...prev, actorId: e.target.value }))}
              placeholder="Actor ID"
            />
            <input
              type="number"
              value={rpBidData.volume}
              onChange={(e) => setRpBidData(prev => ({ ...prev, volume: e.target.value }))}
              placeholder="Volume"
            />
            <input
              type="number"
              value={rpBidData.price}
              onChange={(e) => setRpBidData(prev => ({ ...prev, price: e.target.value }))}
              placeholder="Price"
            />
          </div>
          
          <div className="button-group">
            <button className="test-button" onClick={handleRPBid} disabled={!isConnected}>
              Create RP Bid
            </button>
          </div>
          
          {responses.rp && (
            <div className="response-section">
              <div className="response-label">Response:</div>
              <div className={`response-content ${responses.rp.status === 'success' ? 'response-success' : 'response-error'}`}>
                {JSON.stringify(responses.rp, null, 2)}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Delete Bids */}
      <div className="endpoint-group">
        <div className="endpoint-header">
          <div className="endpoint-title">Delete Bids</div>
          <div className="endpoint-method">CLIENT→SERVER</div>
        </div>
        <div className="endpoint-body">
          <div className="endpoint-description">
            Delete bids from various trading phases.
          </div>
          
          <div style={{display: 'flex', gap: '10px', marginBottom: '15px'}}>
            <input
              type="text"
              value={deleteBidData.gameId}
              onChange={(e) => setDeleteBidData(prev => ({ ...prev, gameId: e.target.value }))}
              placeholder="Game ID"
              style={{flex: 1}}
            />
            <input
              type="text"
              value={deleteBidData.bidId}
              onChange={(e) => setDeleteBidData(prev => ({ ...prev, bidId: e.target.value }))}
              placeholder="Bid ID"
              style={{flex: 1}}
            />
          </div>
          
          <div className="button-group">
            <button className="test-button danger" onClick={() => handleDeleteBid('game/phase_otc/bid_delete')} disabled={!isConnected}>
              Delete OTC Bid
            </button>
            <button className="test-button danger" onClick={() => handleDeleteBid('game/phase_ij/bid_delete')} disabled={!isConnected}>
              Delete IJ Bid
            </button>
            <button className="test-button danger" onClick={() => handleDeleteBid('game/phase_spot_j_1/bid_delete')} disabled={!isConnected}>
              Delete SPOT Bid
            </button>
            <button className="test-button danger" onClick={() => handleDeleteBid('game/phase_rp/bid_delete')} disabled={!isConnected}>
              Delete RP Bid
            </button>
          </div>
          
          {responses.delete && (
            <div className="response-section">
              <div className="response-label">Delete Response:</div>
              <div className={`response-content ${responses.delete.status === 'success' ? 'response-success' : 'response-error'}`}>
                {JSON.stringify(responses.delete, null, 2)}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default TradingPhasesTester;