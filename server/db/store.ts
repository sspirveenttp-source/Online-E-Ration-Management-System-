import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { MongoClient, type Db } from 'mongodb';
import type { AuditLogRecord, DatabaseSchema, UserRole } from '../../shared/types.ts';
import { createInitialSeedData } from './seed.ts';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'eration-db.json');

type ArrayCollectionKey = Exclude<keyof DatabaseSchema, 'centralConfig'>;

const COLLECTION_KEYS: ArrayCollectionKey[] = [
  'languageConfigs',
  'users',
  'beneficiaries',
  'rationCards',
  'states',
  'districts',
  'products',
  'stateCatalogs',
  'stateNotifications',
  'entitlementRules',
  'inventory',
  'orders',
  'transactions',
  'paymentRecords',
  'receipts',
  'complaints',
  'auditLogs',
];

class PersistentDocumentStore {
  private data: DatabaseSchema;
  private mongoClient: MongoClient | null = null;
  private mongoDb: Db | null = null;
  private syncQueue: Promise<void> = Promise.resolve();

  constructor() {
    this.data = this.loadOrInitialize();
  }

  private loadOrInitialize(): DatabaseSchema {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (fs.existsSync(DB_FILE)) {
      try {
        const raw = fs.readFileSync(DB_FILE, 'utf-8');
        const parsed = JSON.parse(raw) as Partial<DatabaseSchema>;
        const seed = createInitialSeedData();
        const products = parsed.products?.length ? parsed.products : seed.products;
        for (const seedProd of seed.products) {
          if (!products.some((p) => p.id === seedProd.id)) {
            products.push(seedProd);
          }
        }
        const entitlementRules = parsed.entitlementRules?.length ? parsed.entitlementRules : seed.entitlementRules;
        for (const seedRule of seed.entitlementRules) {
          if (!entitlementRules.some((r) => r.id === seedRule.id)) {
            entitlementRules.push(seedRule);
          }
        }
        const inventory = parsed.inventory?.length ? parsed.inventory : seed.inventory;
        for (const seedInv of seed.inventory) {
          if (!inventory.some((i) => i.id === seedInv.id)) {
            inventory.push(seedInv);
          }
        }
        const languageConfigs = parsed.languageConfigs?.length ? parsed.languageConfigs : seed.languageConfigs;
        for (const seedLang of seed.languageConfigs) {
          if (!languageConfigs.some((l) => l.code === seedLang.code)) {
            languageConfigs.push(seedLang);
          }
        }
        const stateCatalogs = parsed.stateCatalogs?.length ? parsed.stateCatalogs : seed.stateCatalogs;
        for (const seedCat of seed.stateCatalogs) {
          if (!stateCatalogs.some((c) => c.stateCode === seedCat.stateCode && c.productId === seedCat.productId)) {
            stateCatalogs.push(seedCat);
          }
        }
        const stateNotifications = parsed.stateNotifications?.length
          ? parsed.stateNotifications
          : seed.stateNotifications;

        return {
          centralConfig: { ...seed.centralConfig, ...(parsed.centralConfig ?? {}) },
          languageConfigs,
          users: parsed.users ?? seed.users,
          beneficiaries: parsed.beneficiaries ?? seed.beneficiaries,
          rationCards: parsed.rationCards ?? seed.rationCards,
          states: parsed.states?.length ? parsed.states : seed.states,
          districts: parsed.districts?.length ? parsed.districts : seed.districts,
          products,
          stateCatalogs,
          stateNotifications,
          entitlementRules,
          inventory,
          orders: parsed.orders ?? [],
          transactions: parsed.transactions ?? [],
          paymentRecords: parsed.paymentRecords ?? [],
          receipts: parsed.receipts ?? [],
          complaints: parsed.complaints ?? [],
          auditLogs: parsed.auditLogs?.length ? parsed.auditLogs : seed.auditLogs,
        };
      } catch {
        const seed = createInitialSeedData();
        this.persistSnapshot(seed);
        return seed;
      }
    }
    const seed = createInitialSeedData();
    this.persistSnapshot(seed);
    return seed;
  }

  public async initMongo(): Promise<void> {
    const uri = process.env.MONGODB_URI?.trim();
    if (!uri) {
      return;
    }
    try {
      const client = new MongoClient(uri, { serverSelectionTimeoutMS: 4000 });
      await client.connect();
      const dbInstance = client.db();
      this.mongoClient = client;
      this.mongoDb = dbInstance;

      await Promise.all([
        dbInstance.collection('users').createIndex({ mobile: 1 }, { unique: true }),
        dbInstance.collection('beneficiaries').createIndex({ rationCardRef: 1 }, { unique: true }),
        dbInstance.collection('beneficiaries').createIndex({ userId: 1 }),
        dbInstance.collection('states').createIndex({ code: 1 }, { unique: true }),
        dbInstance.collection('districts').createIndex({ code: 1 }, { unique: true }),
        dbInstance.collection('stateCatalogs').createIndex({ stateCode: 1, productId: 1 }, { unique: true }),
        dbInstance.collection('transactions').createIndex({ userId: 1, beneficiaryId: 1, createdAt: -1 }),
        dbInstance.collection('transactions').createIndex({ transactionId: 1, beneficiaryId: 1 }),
        dbInstance.collection('receipts').createIndex({ beneficiaryId: 1, issuedAt: -1 }),
        dbInstance.collection('orders').createIndex({ userId: 1, beneficiaryId: 1, billingMonth: 1 }),
        dbInstance.collection('paymentRecords').createIndex({ transactionId: 1, beneficiaryId: 1 }),
      ]);

      const statesCount = await dbInstance.collection('states').countDocuments();
      if (statesCount > 0) {
        const loaded: Partial<DatabaseSchema> = {};
        const centralDoc = await dbInstance
          .collection<DatabaseSchema['centralConfig']>('centralConfigs')
          .findOne({}, { projection: { _id: 0 } });
        if (centralDoc) {
          loaded.centralConfig = centralDoc;
        }
        for (const key of COLLECTION_KEYS) {
          const docs = await dbInstance
            .collection(key)
            .find({}, { projection: { _id: 0 } })
            .toArray();
          (loaded as Record<string, unknown>)[key] = docs;
        }
        const seed = createInitialSeedData();
        this.data = {
          centralConfig: { ...seed.centralConfig, ...(loaded.centralConfig ?? {}) },
          languageConfigs: loaded.languageConfigs?.length ? loaded.languageConfigs : seed.languageConfigs,
          users: loaded.users?.length ? loaded.users : seed.users,
          beneficiaries: loaded.beneficiaries ?? seed.beneficiaries,
          rationCards: loaded.rationCards ?? seed.rationCards,
          states: loaded.states?.length ? loaded.states : seed.states,
          districts: loaded.districts?.length ? loaded.districts : seed.districts,
          products: loaded.products?.length ? loaded.products : seed.products,
          stateCatalogs: loaded.stateCatalogs?.length ? loaded.stateCatalogs : seed.stateCatalogs,
          stateNotifications: loaded.stateNotifications?.length
            ? loaded.stateNotifications
            : seed.stateNotifications,
          entitlementRules: loaded.entitlementRules?.length ? loaded.entitlementRules : seed.entitlementRules,
          inventory: loaded.inventory?.length ? loaded.inventory : seed.inventory,
          orders: loaded.orders ?? [],
          transactions: loaded.transactions ?? [],
          paymentRecords: loaded.paymentRecords ?? [],
          receipts: loaded.receipts ?? [],
          complaints: loaded.complaints ?? [],
          auditLogs: loaded.auditLogs?.length ? loaded.auditLogs : seed.auditLogs,
        };
        this.persistSnapshot(this.data);
      } else {
        await this.syncSnapshotToMongo(this.data);
      }
      console.log('Connected to MongoDB persistence store.');
    } catch (err) {
      console.warn(
        'MongoDB connection unavailable; continuing with atomic JSON document persistence:',
        err instanceof Error ? err.message : String(err),
      );
      if (this.mongoClient) {
        await this.mongoClient.close().catch(() => undefined);
      }
      this.mongoClient = null;
      this.mongoDb = null;
    }
  }

  private async syncSnapshotToMongo(snapshot: DatabaseSchema): Promise<void> {
    const targetDb = this.mongoDb;
    if (!targetDb) return;
    const centralCol = targetDb.collection('centralConfigs');
    await centralCol.deleteMany({});
    await centralCol.insertOne({ ...snapshot.centralConfig });

    for (const key of COLLECTION_KEYS) {
      const col = targetDb.collection(key);
      const records = snapshot[key] as unknown as Array<Record<string, unknown>>;
      await col.deleteMany({});
      if (records.length > 0) {
        await col.insertMany(records.map((doc) => ({ ...doc })));
      }
    }
  }

  private scheduleMongoSync(snapshot: DatabaseSchema): void {
    if (!this.mongoDb) return;
    const cloned = structuredClone(snapshot);
    this.syncQueue = this.syncQueue
      .then(() => this.syncSnapshotToMongo(cloned))
      .catch((err) => {
        console.warn('MongoDB background sync warning:', err instanceof Error ? err.message : String(err));
      });
  }

  public isMongoConnected(): boolean {
    return this.mongoDb !== null;
  }

  public async flushMongoSync(): Promise<void> {
    await this.syncQueue;
  }

  public async getOwnedBeneficiary(userId: string) {
    if (this.mongoDb) {
      await this.syncQueue;
      const doc = await this.mongoDb
        .collection<DatabaseSchema['beneficiaries'][number]>('beneficiaries')
        .findOne({ userId }, { projection: { _id: 0 } });
      if (doc) return doc;
    }
    return this.data.beneficiaries.find((b) => b.userId === userId) ?? null;
  }

  public async getOwnedTransactions(userId: string, beneficiaryId: string) {
    if (this.mongoDb) {
      await this.syncQueue;
      return this.mongoDb
        .collection<DatabaseSchema['transactions'][number]>('transactions')
        .find({ userId, beneficiaryId }, { projection: { _id: 0 } })
        .sort({ createdAt: -1 })
        .toArray();
    }
    return this.data.transactions
      .filter((t) => t.beneficiaryId === beneficiaryId && t.userId === userId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  public async getOwnedTransactionDetail(userId: string, beneficiaryId: string, transactionId: string) {
    if (this.mongoDb) {
      await this.syncQueue;
      const transaction = await this.mongoDb
        .collection<DatabaseSchema['transactions'][number]>('transactions')
        .findOne({ transactionId, beneficiaryId, userId }, { projection: { _id: 0 } });
      if (!transaction) return null;
      const [receipt, paymentRecord, order] = await Promise.all([
        this.mongoDb
          .collection<DatabaseSchema['receipts'][number]>('receipts')
          .findOne({ transactionId: transaction.transactionId, beneficiaryId }, { projection: { _id: 0 } }),
        this.mongoDb
          .collection<DatabaseSchema['paymentRecords'][number]>('paymentRecords')
          .findOne({ transactionId: transaction.transactionId, beneficiaryId, userId }, { projection: { _id: 0 } }),
        this.mongoDb
          .collection<DatabaseSchema['orders'][number]>('orders')
          .findOne({ id: transaction.orderId, beneficiaryId, userId }, { projection: { _id: 0 } }),
      ]);
      return { transaction, receipt: receipt ?? null, paymentRecord: paymentRecord ?? null, order: order ?? null };
    }
    const transaction =
      this.data.transactions.find(
        (t) => t.transactionId === transactionId && t.beneficiaryId === beneficiaryId && t.userId === userId,
      ) ?? null;
    if (!transaction) return null;
    const receipt =
      this.data.receipts.find(
        (r) => r.transactionId === transaction.transactionId && r.beneficiaryId === beneficiaryId,
      ) ?? null;
    const paymentRecord =
      this.data.paymentRecords.find(
        (p) =>
          p.transactionId === transaction.transactionId &&
          p.beneficiaryId === beneficiaryId &&
          (!p.userId || p.userId === userId),
      ) ?? null;
    const order =
      this.data.orders.find(
        (o) => o.id === transaction.orderId && o.beneficiaryId === beneficiaryId && o.userId === userId,
      ) ?? null;
    return { transaction, receipt, paymentRecord, order };
  }

  public async getOwnedReceipts(userId: string, beneficiaryId: string) {
    const ownedTransactions = await this.getOwnedTransactions(userId, beneficiaryId);
    const txMap = new Map(ownedTransactions.map((t) => [t.transactionId, t]));
    const rawReceipts = this.mongoDb
      ? await (async () => {
          await this.syncQueue;
          return this.mongoDb!
            .collection<DatabaseSchema['receipts'][number]>('receipts')
            .find({ beneficiaryId }, { projection: { _id: 0 } })
            .sort({ issuedAt: -1 })
            .toArray();
        })()
      : this.data.receipts
          .filter((r) => r.beneficiaryId === beneficiaryId)
          .sort((a, b) => b.issuedAt.localeCompare(a.issuedAt));
    return rawReceipts
      .filter((receipt) => txMap.has(receipt.transactionId))
      .map((receipt) => ({
        receipt,
        transaction: txMap.get(receipt.transactionId) ?? null,
      }));
  }

  private persistSnapshot(snapshot: DatabaseSchema): void {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const tempFile = `${DB_FILE}.${crypto.randomBytes(6).toString('hex')}.tmp`;
    fs.writeFileSync(tempFile, JSON.stringify(snapshot, null, 2), 'utf-8');
    fs.renameSync(tempFile, DB_FILE);
  }

  public get snapshot(): DatabaseSchema {
    return this.data;
  }

  public commit(): void {
    this.persistSnapshot(this.data);
    this.scheduleMongoSync(this.data);
  }

  public generateId(prefix: string): string {
    return `${prefix}_${crypto.randomBytes(6).toString('hex')}`;
  }

  public appendAuditLog(params: {
    actorUserId: string;
    actorRole: UserRole | 'system';
    action: string;
    targetCollection: string;
    targetId: string;
    summary: string;
    ipAddress?: string;
  }): AuditLogRecord {
    const entry: AuditLogRecord = {
      id: this.generateId('audit'),
      actorUserId: params.actorUserId,
      actorRole: params.actorRole,
      action: params.action,
      targetCollection: params.targetCollection,
      targetId: params.targetId,
      summary: params.summary,
      ipAddress: params.ipAddress ?? '0.0.0.0',
      timestamp: new Date().toISOString(),
    };
    this.data.auditLogs.unshift(entry);
    if (this.data.auditLogs.length > 500) {
      this.data.auditLogs = this.data.auditLogs.slice(0, 500);
    }
    this.commit();
    return entry;
  }
}

export const db = new PersistentDocumentStore();
