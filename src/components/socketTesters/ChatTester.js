import React, { useState } from 'react';

const ChatTester = ({ socket, isConnected, addMessage }) => {
  const [chatData, setChatData] = useState({
    gameId: '',
    actorId: '',
    to: '',
    content: ''
  });
  
  const [messageSeenData, setMessageSeenData] = useState({
    gameId: '',
    actorId: '',
    messageId: ''
  });
  
  const [responses, setResponses] = useState({});

  const handleSendMessage = () => {
    if (!socket || !isConnected) return;
    
    const { gameId, actorId, to, content } = chatData;
    if (!gameId || !actorId || !to || !content) {
      addMessage('System', 'Please fill in all chat fields', 'error');
      return;
    }

    const data = { to, content };

    addMessage('Client', `game/chat_message: ${gameId}, from ${actorId} to ${to}`, 'sent');
    socket.emit('game/chat_message', gameId, actorId, data, (response) => {
      setResponses(prev => ({ ...prev, chat: response }));
      addMessage('Server', `Chat response: ${JSON.stringify(response, null, 2)}`, 'received');
    });
  };

  const handleMarkMessageSeen = () => {
    if (!socket || !isConnected) return;
    
    const { gameId, actorId, messageId } = messageSeenData;
    if (!gameId || !actorId || !messageId) {
      addMessage('System', 'Please fill in all message seen fields', 'error');
      return;
    }

    const data = { messageId };

    addMessage('Client', `game/chat_message/message_seen: ${gameId}, ${actorId}`, 'sent');
    socket.emit('game/chat_message/message_seen', gameId, actorId, data, (response) => {
      setResponses(prev => ({ ...prev, messageSeen: response }));
      addMessage('Server', `Message seen response: ${JSON.stringify(response, null, 2)}`, 'received');
    });
  };

  return (
    <div className="tester-section">
      <div className="info-box">
        <p>Chat endpoints handle private messaging between actors in the game. Messages are sent through the OTC trading phase handlers.</p>
      </div>

      {/* Send Chat Message */}
      <div className="endpoint-group">
        <div className="endpoint-header">
          <div className="endpoint-title">game/chat_message</div>
          <div className="endpoint-method">CLIENT→SERVER</div>
        </div>
        <div className="endpoint-body">
          <div className="endpoint-description">
            Sends a private chat message between actors in the game.
          </div>
          
          <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '15px'}}>
            <input
              type="text"
              value={chatData.gameId}
              onChange={(e) => setChatData(prev => ({ ...prev, gameId: e.target.value }))}
              placeholder="Game ID"
            />
            <input
              type="text"
              value={chatData.actorId}
              onChange={(e) => setChatData(prev => ({ ...prev, actorId: e.target.value }))}
              placeholder="Sender Actor ID"
            />
            <input
              type="text"
              value={chatData.to}
              onChange={(e) => setChatData(prev => ({ ...prev, to: e.target.value }))}
              placeholder="Recipient Actor ID"
            />
          </div>
          
          <div className="form-group">
            <label>Message Content:</label>
            <textarea
              value={chatData.content}
              onChange={(e) => setChatData(prev => ({ ...prev, content: e.target.value }))}
              placeholder="Type your message here..."
              rows="3"
            />
          </div>
          
          <div className="button-group">
            <button className="test-button" onClick={handleSendMessage} disabled={!isConnected}>
              Send Message
            </button>
          </div>
          
          {responses.chat && (
            <div className="response-section">
              <div className="response-label">Response:</div>
              <div className={`response-content ${responses.chat.status === 'success' ? 'response-success' : 'response-error'}`}>
                {JSON.stringify(responses.chat, null, 2)}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Mark Message as Seen */}
      <div className="endpoint-group">
        <div className="endpoint-header">
          <div className="endpoint-title">game/chat_message/message_seen</div>
          <div className="endpoint-method">CLIENT→SERVER</div>
        </div>
        <div className="endpoint-body">
          <div className="endpoint-description">
            Marks a chat message as seen by the recipient.
          </div>
          
          <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '10px'}}>
            <input
              type="text"
              value={messageSeenData.gameId}
              onChange={(e) => setMessageSeenData(prev => ({ ...prev, gameId: e.target.value }))}
              placeholder="Game ID"
            />
            <input
              type="text"
              value={messageSeenData.actorId}
              onChange={(e) => setMessageSeenData(prev => ({ ...prev, actorId: e.target.value }))}
              placeholder="Actor ID (recipient)"
            />
            <input
              type="text"
              value={messageSeenData.messageId}
              onChange={(e) => setMessageSeenData(prev => ({ ...prev, messageId: e.target.value }))}
              placeholder="Message ID"
            />
          </div>
          
          <div className="button-group">
            <button className="test-button" onClick={handleMarkMessageSeen} disabled={!isConnected}>
              Mark as Seen
            </button>
          </div>
          
          {responses.messageSeen && (
            <div className="response-section">
              <div className="response-label">Response:</div>
              <div className={`response-content ${responses.messageSeen.status === 'success' ? 'response-success' : 'response-error'}`}>
                {JSON.stringify(responses.messageSeen, null, 2)}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Chat Information */}
      <div className="endpoint-group">
        <div className="endpoint-header">
          <div className="endpoint-title">Chat System Information</div>
          <div className="endpoint-method">INFO</div>
        </div>
        <div className="endpoint-body">
          <div className="endpoint-description">
            Information about how the chat system works in the RTE Dream application.
          </div>
          
          <div className="info-box">
            <p><strong>Chat Features:</strong></p>
            <ul style={{margin: '10px 0', paddingLeft: '20px', color: '#ccc'}}>
              <li><strong>Private Messaging:</strong> Messages are sent between specific actors</li>
              <li><strong>Thread Management:</strong> Messages are organized by thread keys</li>
              <li><strong>Read Receipts:</strong> Recipients can mark messages as seen</li>
              <li><strong>Game Context:</strong> All chats are within a specific game session</li>
              <li><strong>Actor Authentication:</strong> Must be a valid actor in the game</li>
            </ul>
          </div>
          
          <div className="info-box">
            <p><strong>Message Flow:</strong></p>
            <ol style={{margin: '10px 0', paddingLeft: '20px', color: '#ccc'}}>
              <li>Actor A sends message to Actor B via game/chat_message</li>
              <li>Server creates/updates thread between actors</li>
              <li>Server returns success with threadKey and message data</li>
              <li>Actor B receives message notification</li>
              <li>Actor B marks message as seen via game/chat_message/message_seen</li>
            </ol>
          </div>
          
          <div className="warning-box">
            <p><strong>Authorization:</strong> Chat messages require the sender to be a valid actor in the specified game. The recipient must also be a valid actor in the same game.</p>
          </div>
          
          <div className="info-box">
            <p><strong>Response Structure:</strong></p>
            <pre style={{color: '#ccc', fontSize: '0.8em', margin: '5px 0'}}>
{`// Success Response for game/chat_message
{
  "status": "success",
  "threadKey": "actor1-actor2",
  "message": {
    "id": "message_id",
    "sender": "actor1",
    "recipient": "actor2",
    "content": "Hello!",
    "timestamp": "2024-01-01T12:00:00Z",
    "seen": false
  }
}`}
            </pre>
          </div>
        </div>
      </div>

      {/* Quick Test Data */}
      <div className="endpoint-group">
        <div className="endpoint-header">
          <div className="endpoint-title">Quick Test</div>
          <div className="endpoint-method">HELPER</div>
        </div>
        <div className="endpoint-body">
          <div className="endpoint-description">
            Quickly fill in test data for chat operations.
          </div>
          
          <div className="button-group">
            <button 
              className="test-button" 
              onClick={() => {
                setChatData({
                  gameId: 'test-game-123',
                  actorId: 'actor-1',
                  to: 'actor-2',
                  content: 'Hello! This is a test message from the Socket API Tester.'
                });
                addMessage('System', 'Filled chat form with test data', 'system');
              }}
            >
              Fill Chat Test Data
            </button>
            
            <button 
              className="test-button" 
              onClick={() => {
                setMessageSeenData({
                  gameId: 'test-game-123',
                  actorId: 'actor-2',
                  messageId: 'msg-123'
                });
                addMessage('System', 'Filled message seen form with test data', 'system');
              }}
            >
              Fill Message Seen Test Data
            </button>
            
            <button 
              className="test-button danger" 
              onClick={() => {
                setChatData({
                  gameId: '',
                  actorId: '',
                  to: '',
                  content: ''
                });
                setMessageSeenData({
                  gameId: '',
                  actorId: '',
                  messageId: ''
                });
                addMessage('System', 'Cleared all chat form data', 'system');
              }}
            >
              Clear All Fields
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ChatTester;