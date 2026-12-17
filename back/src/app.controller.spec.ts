import { describe, it, expect } from "vitest";
import { AppController } from "./app.controller.js";

describe("AppController", () => {
  let controller: AppController;

  beforeEach(() => {
    controller = new AppController();
  });

  describe("GET /", () => {
    it('deve retornar "ok"', () => {
      expect(controller.healthCheck()).toBe("ok");
    });
  });
});
