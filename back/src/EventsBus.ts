import { EventBus, Channel } from 'estacion';

export const EventsBus = new EventBus();

export const eventNames = [
  'game/admin/start',
  'game/admin/timer_pause',
  'game/admin/timer_start',
  'game/admin/game_pause',
  'game/admin/game_unpause',
  'game/init',
  'game/create',
  'game/join',
  'game/admin/bot_join',
  'game/get',
  'game/list',
  'game/stop',
  'game/list/subscribe',
  'game/list/unsubscribe',
  'game/scenario/list',
  'game/phase_otc/bid_upsert',
  'game/phase_otc/bid_delete',
  'game/phase_ij/bid_upsert',
  'game/phase_ij/bid_delete',
  'game/phase_arenh/bid',
  'game/phase_spot_j_1/bid_upsert',
  'game/phase_spot_j_1/bid_delete',
  'game/phase_rp/bid_create',
  'game/phase_rp/bid_delete',
  'game/production/update',
  'game/phase_ma/update',
  'game/phase_enr/update',
  'game/admin/createHazard',
  'game/admin/deleteHazard',
  'game/chat_message',
  'game/chat_message/message_seen',
  'game/scenario/update',
  'game/statusBeforStartGame/update',
];

export type Events = (typeof eventNames)[number];
export const EventChannels: Record<Events, Channel> = {};

eventNames.forEach((ev) => {
  EventChannels[ev] = EventsBus.channel(ev);
});
