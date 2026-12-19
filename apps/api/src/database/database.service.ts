import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { drizzle, NodePgDatabase } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import { loadEnv } from '../config/env';
import * as schema from './schema';

@Injectable()
export class DatabaseService implements OnModuleDestroy {
  private readonly pool: Pool | null;
  public readonly db: NodePgDatabase<typeof schema> | null;

  constructor() {
    const env = loadEnv();
    if (env.databaseUrl) {
      this.pool = new Pool({
        connectionString: env.databaseUrl,
        max: 20,
        idleTimeoutMillis: 30_000,
        connectionTimeoutMillis: 5_000,
      });
      this.db = drizzle(this.pool, { schema });
    } else {
      this.pool = null;
      this.db = null;
    }
  }

  get isConnected(): boolean {
    return Boolean(this.db);
  }

  async onModuleDestroy(): Promise<void> {
    if (this.pool) {
      await this.pool.end();
    }
  }
}
