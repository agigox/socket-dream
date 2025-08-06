import React, { useState } from 'react';

const AuthenticationTester = ({ socket, isConnected, addMessage }) => {
  const [loginData, setLoginData] = useState({ email: '', password: '' });
  const [signupData, setSignupData] = useState({ firstname: '', lastname: '', email: '' });
  const [resetEmail, setResetEmail] = useState('');
  const [resetData, setResetData] = useState({ token: '', newPassword: '' });
  
  const [responses, setResponses] = useState({});

  const handleLogin = () => {
    if (!socket || !isConnected) return;
    
    const { email, password } = loginData;
    if (!email || !password) {
      addMessage('System', 'Please fill in email and password', 'error');
      return;
    }

    addMessage('Client', `user/login: ${email}`, 'sent');
    socket.emit('user/login', email, password, (response) => {
      setResponses(prev => ({ ...prev, login: response }));
      addMessage('Server', `Login response: ${JSON.stringify(response, null, 2)}`, 'received');
    });
  };

  const handleSignup = () => {
    if (!socket || !isConnected) return;
    
    const { firstname, lastname, email } = signupData;
    if (!firstname || !lastname || !email) {
      addMessage('System', 'Please fill in all signup fields', 'error');
      return;
    }

    addMessage('Client', `user/signup: ${firstname} ${lastname} ${email}`, 'sent');
    socket.emit('user/signup', firstname, lastname, email, (response) => {
      setResponses(prev => ({ ...prev, signup: response }));
      addMessage('Server', `Signup response: ${JSON.stringify(response, null, 2)}`, 'received');
    });
  };

  const handleRequestPasswordReset = () => {
    if (!socket || !isConnected) return;
    
    if (!resetEmail) {
      addMessage('System', 'Please enter email for password reset', 'error');
      return;
    }

    addMessage('Client', `user/request-password-reset: ${resetEmail}`, 'sent');
    socket.emit('user/request-password-reset', resetEmail, (response) => {
      setResponses(prev => ({ ...prev, requestReset: response }));
      addMessage('Server', `Password reset request response: ${JSON.stringify(response, null, 2)}`, 'received');
    });
  };

  const handleResetPassword = () => {
    if (!socket || !isConnected) return;
    
    const { token, newPassword } = resetData;
    if (!token || !newPassword) {
      addMessage('System', 'Please fill in token and new password', 'error');
      return;
    }

    addMessage('Client', `user/reset-password: token=${token}`, 'sent');
    socket.emit('user/reset-password', token, newPassword, (response) => {
      setResponses(prev => ({ ...prev, resetPassword: response }));
      addMessage('Server', `Password reset response: ${JSON.stringify(response, null, 2)}`, 'received');
    });
  };

  return (
    <div className="tester-section">
      <div className="info-box">
        <p>Authentication endpoints handle user login, signup, and password reset functionality. These endpoints don't require prior authentication.</p>
      </div>

      {/* Login */}
      <div className="endpoint-group">
        <div className="endpoint-header">
          <div className="endpoint-title">user/login</div>
          <div className="endpoint-method">CLIENT→SERVER</div>
        </div>
        <div className="endpoint-body">
          <div className="endpoint-description">
            Authenticates user credentials and returns user information.
          </div>
          
          <div className="form-group">
            <label>Email:</label>
            <input
              type="email"
              value={loginData.email}
              onChange={(e) => setLoginData(prev => ({ ...prev, email: e.target.value }))}
              placeholder="user@example.com"
            />
          </div>
          
          <div className="form-group">
            <label>Password:</label>
            <input
              type="password"
              value={loginData.password}
              onChange={(e) => setLoginData(prev => ({ ...prev, password: e.target.value }))}
              placeholder="Password"
            />
          </div>
          
          <div className="button-group">
            <button 
              className="test-button"
              onClick={handleLogin}
              disabled={!isConnected}
            >
              Test Login
            </button>
          </div>
          
          {responses.login && (
            <div className="response-section">
              <div className="response-label">Response:</div>
              <div className={`response-content ${responses.login.status === 'success' ? 'response-success' : 'response-error'}`}>
                {JSON.stringify(responses.login, null, 2)}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Signup */}
      <div className="endpoint-group">
        <div className="endpoint-header">
          <div className="endpoint-title">user/signup</div>
          <div className="endpoint-method">CLIENT→SERVER</div>
        </div>
        <div className="endpoint-body">
          <div className="endpoint-description">
            Registers a new user account and sends verification email.
          </div>
          
          <div className="form-group">
            <label>First Name:</label>
            <input
              type="text"
              value={signupData.firstname}
              onChange={(e) => setSignupData(prev => ({ ...prev, firstname: e.target.value }))}
              placeholder="John"
            />
          </div>
          
          <div className="form-group">
            <label>Last Name:</label>
            <input
              type="text"
              value={signupData.lastname}
              onChange={(e) => setSignupData(prev => ({ ...prev, lastname: e.target.value }))}
              placeholder="Doe"
            />
          </div>
          
          <div className="form-group">
            <label>Email:</label>
            <input
              type="email"
              value={signupData.email}
              onChange={(e) => setSignupData(prev => ({ ...prev, email: e.target.value }))}
              placeholder="user@example.com"
            />
          </div>
          
          <div className="button-group">
            <button 
              className="test-button"
              onClick={handleSignup}
              disabled={!isConnected}
            >
              Test Signup
            </button>
          </div>
          
          {responses.signup && (
            <div className="response-section">
              <div className="response-label">Response:</div>
              <div className={`response-content ${responses.signup.status === 'success' ? 'response-success' : 'response-error'}`}>
                {JSON.stringify(responses.signup, null, 2)}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Request Password Reset */}
      <div className="endpoint-group">
        <div className="endpoint-header">
          <div className="endpoint-title">user/request-password-reset</div>
          <div className="endpoint-method">CLIENT→SERVER</div>
        </div>
        <div className="endpoint-body">
          <div className="endpoint-description">
            Initiates password reset process by sending reset email.
          </div>
          
          <div className="form-group">
            <label>Email:</label>
            <input
              type="email"
              value={resetEmail}
              onChange={(e) => setResetEmail(e.target.value)}
              placeholder="user@example.com"
            />
          </div>
          
          <div className="button-group">
            <button 
              className="test-button"
              onClick={handleRequestPasswordReset}
              disabled={!isConnected}
            >
              Request Password Reset
            </button>
          </div>
          
          {responses.requestReset && (
            <div className="response-section">
              <div className="response-label">Response:</div>
              <div className={`response-content ${responses.requestReset.status === 'success' ? 'response-success' : 'response-error'}`}>
                {JSON.stringify(responses.requestReset, null, 2)}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Reset Password */}
      <div className="endpoint-group">
        <div className="endpoint-header">
          <div className="endpoint-title">user/reset-password</div>
          <div className="endpoint-method">CLIENT→SERVER</div>
        </div>
        <div className="endpoint-body">
          <div className="endpoint-description">
            Completes password reset using token validation.
          </div>
          
          <div className="form-group">
            <label>Reset Token:</label>
            <input
              type="text"
              value={resetData.token}
              onChange={(e) => setResetData(prev => ({ ...prev, token: e.target.value }))}
              placeholder="Reset token from email"
            />
          </div>
          
          <div className="form-group">
            <label>New Password:</label>
            <input
              type="password"
              value={resetData.newPassword}
              onChange={(e) => setResetData(prev => ({ ...prev, newPassword: e.target.value }))}
              placeholder="New password"
            />
          </div>
          
          <div className="button-group">
            <button 
              className="test-button"
              onClick={handleResetPassword}
              disabled={!isConnected}
            >
              Reset Password
            </button>
          </div>
          
          {responses.resetPassword && (
            <div className="response-section">
              <div className="response-label">Response:</div>
              <div className={`response-content ${responses.resetPassword.status === 'success' ? 'response-success' : 'response-error'}`}>
                {JSON.stringify(responses.resetPassword, null, 2)}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AuthenticationTester;