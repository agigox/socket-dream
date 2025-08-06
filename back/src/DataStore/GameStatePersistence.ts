import { getDb } from '../database/db';
import { GlobalState } from '../../../common/Types/ServerGameState';
import { sessionStore, dictionaySocketUserId } from '../stores';

const CURRENT_ENVIRONMENT = process.env.NODE_ENV || 'development';

/**
 * Saves the current game state to the database
 * Only saves in development mode to avoid affecting production
 */
export function saveGameState(gameState: GlobalState): void {
  if (CURRENT_ENVIRONMENT === 'production') {
    return; // Don't persist in production
  }

  try {
    const db = getDb();
    const gameDataJson = JSON.stringify(gameState);
    const timestamp = new Date().toISOString();

    // Clear previous state for this environment
    db.prepare('DELETE FROM game_state WHERE environment = ?').run(CURRENT_ENVIRONMENT);

    // Insert new state
    db.prepare(`
      INSERT INTO game_state (game_data, last_updated, environment)
      VALUES (?, ?, ?)
    `).run(gameDataJson, timestamp, CURRENT_ENVIRONMENT);

    console.log(`[PERSISTENCE] Game state saved at ${timestamp}`);
  } catch (error) {
    console.error('[PERSISTENCE] Failed to save game state:', error);
  }
}

/**
 * Loads the game state from the database
 * Returns null if no saved state exists
 */
export function loadGameState(): GlobalState | null {
  if (CURRENT_ENVIRONMENT === 'production') {
    return null; // Don't load from persistence in production
  }

  try {
    const db = getDb();
    const result = db.prepare(`
      SELECT game_data, last_updated 
      FROM game_state 
      WHERE environment = ? 
      ORDER BY last_updated DESC 
      LIMIT 1
    `).get(CURRENT_ENVIRONMENT) as { game_data: string; last_updated: string } | undefined;

    if (!result) {
      console.log('[PERSISTENCE] No saved game state found');
      return null;
    }

    const gameState = JSON.parse(result.game_data) as GlobalState;
    console.log(`[PERSISTENCE] Game state loaded from ${result.last_updated}`);
    console.log(`[PERSISTENCE] Restored ${Object.keys(gameState.games || {}).length} games`);
    
    return gameState;
  } catch (error) {
    console.error('[PERSISTENCE] Failed to load game state:', error);
    return null;
  }
}

/**
 * Saves session store data to the database
 * Note: We don't save actual socket objects as they contain circular references
 * and are connection-specific anyway
 */
export function saveSessionState(): void {
  if (CURRENT_ENVIRONMENT === 'production') {
    return; // Don't persist in production
  }

  try {
    const db = getDb();
    
    // Convert socket map to serializable data (just user IDs, not socket objects)
    const userSocketMap: Record<string, string> = {};
    dictionaySocketUserId.forEach((socket, userId) => {
      userSocketMap[userId] = socket.id; // Just store the socket ID, not the socket object
    });

    const sessionDataJson = JSON.stringify({
      sessionStoreSize: sessionStore.sessions.size,
      userCount: dictionaySocketUserId.size,
      userSocketIds: userSocketMap // Safe to serialize
    });
    const timestamp = new Date().toISOString();

    // Clear previous session state for this environment
    db.prepare('DELETE FROM session_state WHERE environment = ?').run(CURRENT_ENVIRONMENT);

    // Insert new session state
    db.prepare(`
      INSERT INTO session_state (session_data, last_updated, environment)
      VALUES (?, ?, ?)
    `).run(sessionDataJson, timestamp, CURRENT_ENVIRONMENT);

    console.log(`[PERSISTENCE] Session state saved at ${timestamp} (${dictionaySocketUserId.size} users)`);
  } catch (error) {
    console.error('[PERSISTENCE] Failed to save session state:', error);
  }
}

/**
 * Loads session state from the database
 */
export function loadSessionState(): void {
  if (CURRENT_ENVIRONMENT === 'production') {
    return; // Don't load from persistence in production
  }

  try {
    const db = getDb();
    const result = db.prepare(`
      SELECT session_data, last_updated 
      FROM session_state 
      WHERE environment = ? 
      ORDER BY last_updated DESC 
      LIMIT 1
    `).get(CURRENT_ENVIRONMENT) as { session_data: string; last_updated: string } | undefined;

    if (!result) {
      console.log('[PERSISTENCE] No saved session state found');
      return;
    }

    const sessionData = JSON.parse(result.session_data);
    
    // Note: We don't restore sockets as they're connection-specific
    // Only restore session information for reference
    if (sessionData.userCount) {
      console.log(`[PERSISTENCE] Session state loaded from ${result.last_updated}`);
      console.log(`[PERSISTENCE] Found ${sessionData.userCount} previous user sessions`);
    }
  } catch (error) {
    console.error('[PERSISTENCE] Failed to load session state:', error);
  }
}

/**
 * Clears all persisted state (useful for development reset)
 */
export function clearPersistedState(): void {
  try {
    const db = getDb();
    
    const gameStateCount = db.prepare('SELECT COUNT(*) as count FROM game_state WHERE environment = ?').get(CURRENT_ENVIRONMENT) as { count: number };
    const sessionStateCount = db.prepare('SELECT COUNT(*) as count FROM session_state WHERE environment = ?').get(CURRENT_ENVIRONMENT) as { count: number };
    
    db.prepare('DELETE FROM game_state WHERE environment = ?').run(CURRENT_ENVIRONMENT);
    db.prepare('DELETE FROM session_state WHERE environment = ?').run(CURRENT_ENVIRONMENT);
    
    console.log(`[PERSISTENCE] Cleared ${gameStateCount.count} game state records and ${sessionStateCount.count} session state records`);
  } catch (error) {
    console.error('[PERSISTENCE] Failed to clear persisted state:', error);
  }
}

/**
 * Auto-save mechanism that can be called periodically
 */
export function setupAutoSave(gameState: GlobalState, intervalMs: number = 30000): NodeJS.Timer | null {
  if (CURRENT_ENVIRONMENT === 'production') {
    return null; // Don't auto-save in production
  }

  console.log(`[PERSISTENCE] Setting up auto-save every ${intervalMs/1000} seconds`);
  
  return setInterval(() => {
    // Only save if there are active games
    if (gameState.games && Object.keys(gameState.games).length > 0) {
      saveGameState(gameState);
      // Session state is less critical and changes frequently, save it less often
      if (Math.floor(Date.now() / 1000) % 120 === 0) { // Every 2 minutes
        saveSessionState();
      }
    }
  }, intervalMs);
}