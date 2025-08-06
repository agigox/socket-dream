import React, { useState, useEffect, useRef } from "react";
import { io } from "socket.io-client";
import SocketAPITester from "./components/SocketAPITester";
import "./App.css";

function App() {
  const [socket, setSocket] = useState(null);
  const [isConnected, setIsConnected] = useState(false);
  const [messages, setMessages] = useState([]);
  const [serverUrl, setServerUrl] = useState("ws://localhost:5001");
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const connectToSocket = () => {
    try {
      const newSocket = io(serverUrl, {
        path: "/api",
      });

      newSocket.on("connect", () => {
        setIsConnected(true);
        addMessage("System", "Connected to server", "system");
        console.log("Connected to WebSocket server");
      });

      newSocket.on("disconnect", () => {
        setIsConnected(false);
        addMessage("System", "Disconnected from server", "system");
        console.log("Disconnected from WebSocket server");
      });

      newSocket.on("message", (data) => {
        addMessage("Server", data, "received");
      });

      newSocket.on("connect_error", (error) => {
        addMessage("System", `Connection error: ${error.message}`, "error");
        console.error("Connection error:", error);
      });

      setSocket(newSocket);
    } catch (error) {
      addMessage("System", `Failed to connect: ${error.message}`, "error");
      console.error("Socket creation error:", error);
    }
  };

  const disconnectSocket = () => {
    if (socket) {
      socket.disconnect();
      setSocket(null);
      setIsConnected(false);
    }
  };

  const addMessage = (sender, message, type = "normal") => {
    const timestamp = new Date().toLocaleTimeString();
    setMessages((prev) => [...prev, { sender, message, timestamp, type }]);
  };

  return (
    <div className="app-container">
      <SocketAPITester
        socket={socket}
        isConnected={isConnected}
        addMessage={addMessage}
        serverUrl={serverUrl}
        setServerUrl={setServerUrl}
        connectToSocket={connectToSocket}
        disconnectSocket={disconnectSocket}
      />
    </div>
  );
}

export default App;
