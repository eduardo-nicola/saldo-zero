import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from './env.js';

/**
 * Camada fina sobre o `ConfigService` que resolve o tipo da chave uma única vez.
 *
 * O `ConfigService` só associa a chave ao tipo declarado em `Env` quando a
 * chamada passa `{ infer: true }` — e o flag é só de tipo: em runtime `get`
 * devolve exatamente o mesmo valor. Repetir a opção em cada leitura não agrega
 * nada, então ela mora aqui e o resto do app injeta `EnvService`.
 *
 * Chave nova não se declara aqui: entra no schema de `env.ts` e já chega tipada.
 */
@Injectable()
export class EnvService {
  constructor(private readonly config: ConfigService<Env, true>) {}

  /** Valor da chave como o schema de `env.ts` o interpreta (número, enum, default). */
  get<K extends keyof Env>(key: K): Env[K] {
    return this.config.get<Env[K]>(key);
  }

  /** Igual ao `get`, mas derruba o boot quando a chave não tem valor. */
  getOrThrow<K extends keyof Env>(key: K): Exclude<Env[K], undefined> {
    return this.config.getOrThrow<Env[K]>(key);
  }
}
