import fs from 'fs';
import path from 'path';

const Logger = console;

export const config = JSON.parse(
  fs.readFileSync(path.join(__dirname, './config.json'), 'utf-8'),
);

// process.env =
// const {
//     SERVER_PORT,
//     WS_PORT,
//     IO_SERVER_ADDRESS,
//     FRONT_URL,
//     BACK_URL,
//     DB_HOST,
//     DB_PORT,
//     DB_USER,
//     DB_PASSWORD,
//     DB_NAME,
//  } = process.env;

// export const config = {
//     port: SERVER_PORT,
//     // wsPort: parseInt(WS_PORT, 10),
//     wsPort: 5001,
//     ioServerAddress: IO_SERVER_ADDRESS,
//     frontUrl: FRONT_URL,
//     backUrl: BACK_URL,
//     db: {
//         host: DB_HOST,
//         port: DB_PORT,
//         username: DB_USER,
//         password: DB_PASSWORD,
//         database: DB_NAME,
//     }
// }

Logger.log(JSON.stringify(config));
