import { algoBidSelection } from 'src/EventHandlers/Actions/GamePhase/MarcheAjustement';
import { MaBidData } from '../../../common/Types/ServerGameState';

const inputTestBids: MaBidData[] = [
  {
    id: '2_1',
    creationDate: '2023-06-21T08:16:09.365Z',
    status: 'pending',
    sender: '2',
    unitId: '1',
    received: null,
    planned_power: 200,
    up: { volume: 800, price: 21 },
    down: { volume: 0, price: 10 },
  },
  {
    id: '2_2',
    creationDate: '2023-06-21T08:16:15.319Z',
    status: 'pending',
    sender: '2',
    unitId: '2',
    received: null,
    planned_power: 200,
    up: { volume: 1300, price: 30 },
    down: { volume: 0, price: 10 },
  },
  {
    id: '3_1',
    creationDate: '2023-06-21T08:16:26.980Z',
    status: 'pending',
    sender: '3',
    unitId: '1',
    received: null,
    planned_power: 200,
    up: { volume: 800, price: 30 },
    down: { volume: 0, price: 10 },
  },
  {
    id: '3_2',
    creationDate: '2023-06-21T08:16:30.845Z',
    status: 'pending',
    sender: '3',
    unitId: '2',
    received: null,
    planned_power: 200,
    up: { volume: 1300, price: 50 },
    down: { volume: 0, price: 10 },
  },
];

const expectedAttributionTable: MaBidData[] = [
  {
    id: '2_1',
    creationDate: '2023-06-21T08:16:09.365Z',
    status: 'accepted',
    sender: '2',
    unitId: '1',
    received: { volume: 800, price: 21 },
    planned_power: 200,
    up: { volume: 800, price: 21 },
    down: { volume: 0, price: 10 },
  },
  {
    id: '2_2',
    creationDate: '2023-06-21T08:16:15.319Z',
    status: 'partial',
    sender: '2',
    unitId: '2',
    received: { volume: 1548, price: 30 },
    planned_power: 200,
    up: { volume: 1300, price: 30 },
    down: { volume: 0, price: 10 },
  },
  {
    id: '3_1',
    creationDate: '2023-06-21T08:16:26.980Z',
    status: 'partial',
    sender: '3',
    unitId: '1',
    received: { volume: 952, price: 30 },
    planned_power: 200,
    up: { volume: 800, price: 30 },
    down: { volume: 0, price: 10 },
  },
  {
    id: '3_2',
    creationDate: '2023-06-21T08:16:30.845Z',
    status: 'refused',
    sender: '3',
    unitId: '2',
    received: { volume: 0, price: 0 },
    planned_power: 200,
    up: { volume: 1300, price: 50 },
    down: { volume: 0, price: 10 },
  },
];

describe('MarcheAdjustement algo', () => {
  const out = algoBidSelection(50, inputTestBids, '1234');
  console.log('outAdjustement : ', out);
  it('Adjustement output table is correct', async () => {
    expect(out).toStrictEqual(expectedAttributionTable);
  });
});
