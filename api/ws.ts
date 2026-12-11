import { createOddlyServer } from '../server/src/handler.js';

export const config = {
  runtime: 'nodejs',
  maxDuration: 300,
};

const built = await createOddlyServer(process.env.DATABASE_URL);

export default built.http;
