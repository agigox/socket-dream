import { createServer, Server as httpServerType } from "http";
import express, { Application } from "express";
import path from "path";
import { createGameServer, setGameServerInstance } from "./GameServer";

export const Logger = console;

// ======================================================
const runtimeNodeEnv = process.env.NODE_ENV;
Logger.log(
  `node runtime env: ${runtimeNodeEnv}. Watch mode test: ${new Date().toISOString()}`
);
let serverConf: number | httpServerType;

/**
 * In production mode run both the socket.io game server and serve static content to display the frontent's SPA
 * from a single server. otherwise in the other modes only run the server alone
 */
if (runtimeNodeEnv === "production") {
  const expressServer: Application = express();
  const server = createServer(expressServer);

  const frontEndPublicFolder = path.join(__dirname, "../../", "front/build");

  const indexFilePath = path.join(frontEndPublicFolder, "/index.html");
  expressServer.get("/", (req, res) => {
    console.debug("serving file: ", indexFilePath, __dirname);
    res.sendFile(indexFilePath);
  });

  const assets = [
    "index.html",
    "service-worker.js",
    "asset-manifest.json",
    "robots.txt",
    "service-worker.js.LICENSE.txt",
    "service-worker.js.map",
  ];

  expressServer.use(
    "/static",
    express.static(path.join(frontEndPublicFolder, "/static"))
  );

  for (const asset of assets) {
    expressServer.use(
      "/" + asset,
      express.static(path.join(frontEndPublicFolder, asset))
    );
  }

  //The 404 Route (ALWAYS Keep this as the last route)
  expressServer.get("*", function (req, res) {
    // res.status(404).send('what???');
    //res.redirect('/');
    res.sendFile(indexFilePath);
  });

  const port = 3000;
  server.listen(port, () => {
    console.log(
      `HTTP Front and WebSocket Game Server listening on Port ${port}.`
    );
  });

  serverConf = server;
} else {
  // import { config } from './config';
  // const config = require('./config.json');
  // serverConf = config.wsPort;

  // websocket port
  serverConf = 5001;
  Logger.log(`WebSocket Game Server Listening on Port ${serverConf}.`);
  Logger.log(`------------------------------------------------------`);
}

const socketIOServer = createGameServer(serverConf);
setGameServerInstance(socketIOServer);

// Set up auto-save for development mode
if (runtimeNodeEnv === 'development') {
  const { setupAutoSave } = require('./DataStore/GameStatePersistence');
  const { StateStore } = require('./DataStore/GameStore');
  
  // Auto-save every 10 seconds during development
  const autoSaveTimer = setupAutoSave(StateStore, 10000);
  
  if (autoSaveTimer) {
    Logger.log('[PERSISTENCE] Auto-save enabled for development mode');
    
    // Clean up on process exit
    process.on('SIGINT', () => {
      Logger.log('[PERSISTENCE] Performing final save before shutdown...');
      const { saveGameState } = require('./DataStore/GameStatePersistence');
      saveGameState(StateStore);
      clearInterval(autoSaveTimer);
      process.exit(0);
    });
  }
}
