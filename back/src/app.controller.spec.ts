import { describe, it, expect } from 'vitest';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';

describe('AppController', () => {
  let controller: AppController;
  let service: AppService;

  beforeEach(() => {
    controller = new AppController();
    service = new AppService();
  });

  describe('GET /', () => {
    it('should return "ok"', () => {
      expect(controller.healthCheck()).toBe('ok');
    });
  });
});
