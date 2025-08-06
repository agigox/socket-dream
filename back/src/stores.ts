import { Socket } from 'socket.io';
import { MemorySessionStoreData } from './DataStore/SessionStore';

class UserSocketsDataStore extends Map<string, Socket> {}

export const sessionStore = new MemorySessionStoreData();
export const dictionaySocketUserId = new UserSocketsDataStore();
