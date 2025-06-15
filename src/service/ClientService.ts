import axios from 'axios';
import type { Client } from './../types/Client';

const API_URL = 'http://localhost:3000/client';

export class ClientService {
  static async save(client: Client): Promise<string> {
    try {
      let benefit: number = 0;
      if (client.isPyme) {
        benefit = 0.13;
      } else {
        benefit = 0.01;
      }
      client.benefit = benefit;
      await axios.post(API_URL, client);
      return 'OK';
    } catch (error) {
      console.error('API Error:', error);
      return 'FAIL';
    }
  }
}
