export type SessionStoreMethods = {
  findSession: (id: string) => string;
  saveSession: (id: string, session: string) => void;
  findAllSessions: () => string[];
};

type SessionStoreData = {
  sessions: Map<string, string>;
};

// type RedisSessionStoreData = any;
// type MysqlSessionStoreData = any;
// type SessionStoreData = MemorySessionStoreData | RedisSessionStoreData | MysqlSessionStoreData;

interface MemorySessionStoreData extends SessionStoreData {}
class MemorySessionStoreData implements SessionStoreData {
  constructor() {
    this.sessions = new Map();
  }
}

const MemorySessionStoreMethods: (
  state: SessionStoreData,
) => SessionStoreMethods = (state) => ({
  findSession: (id) => {
    return state.sessions.get(id);
  },
  saveSession: (id, session) => {
    state.sessions.set(id, session);
  },
  findAllSessions: () => {
    return [...state.sessions.values()];
  },
});

export { MemorySessionStoreData, MemorySessionStoreMethods };
