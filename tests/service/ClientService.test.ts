import { describe, it, expect, vi, beforeEach } from 'vitest';
import axios from 'axios';
import { ClientService } from './../../src/service/ClientService';
import type { Client } from './../../src/types/Client';

vi.mock('axios');
const mockedAxios = vi.mocked(axios, true);

describe('ClientService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('save', () => {
    it('should set benefit to 0.13 and return OK when client isPyme is true', async () => {
      mockedAxios.post = vi.fn().mockResolvedValue({ data: {} });

      const client: Client = { nit: '123', name: 'Test PyME', isPyme: true };
      const result = await ClientService.save(client);

      expect(client.benefit).toBe(0.13);
      expect(result).toBe('OK');
      expect(mockedAxios.post).toHaveBeenCalledWith(
        'http://localhost:3000/client',
        client
      );
    });

    it('should set benefit to 0.01 and return OK when client isPyme is false', async () => {
      mockedAxios.post = vi.fn().mockResolvedValue({ data: {} });

      const client: Client = { nit: '456', name: 'Test Corp', isPyme: false };
      const result = await ClientService.save(client);

      expect(client.benefit).toBe(0.01);
      expect(result).toBe('OK');
      expect(mockedAxios.post).toHaveBeenCalledWith(
        'http://localhost:3000/client',
        client
      );
    });

    it('should return FAIL and log error when axios.post throws', async () => {
      const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
      mockedAxios.post = vi.fn().mockRejectedValue(new Error('Network error'));

      const client: Client = { nit: '789', name: 'Error Corp', isPyme: true };
      const result = await ClientService.save(client);

      expect(result).toBe('FAIL');
      expect(consoleErrorSpy).toHaveBeenCalled();
      consoleErrorSpy.mockRestore();
    });

    it('should overwrite a previously set benefit value', async () => {
      mockedAxios.post = vi.fn().mockResolvedValue({ data: {} });

      const client: Client = { nit: '001', name: 'Recalc', isPyme: false, benefit: 0.99 };
      await ClientService.save(client);

      expect(client.benefit).toBe(0.01);
    });
  });
});
