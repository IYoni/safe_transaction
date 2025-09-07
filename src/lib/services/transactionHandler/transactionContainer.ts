import {
  Transaction,
  createTransaction,
  commitTransaction,
  rollbackTransaction
} from './transaction';
import { createLogger } from '../../utils/logger';
import { getConfig } from '../../config/transactionConfig';
import {
  TransactionNotFoundError,
  MaxConcurrentTransactionsError,
  MongoSessionError
} from '../../errors/transactionErrors';
import mongoose, { ClientSession } from 'mongoose';
import { v4 as uuidv4 } from 'uuid';
import { ClientSessionOptions } from 'mongoose';

const logger = createLogger('transaction-handler:transactionContainer');

export class TransactionContainer {
  private static instance: TransactionContainer; // Singleton instance
  private transactions: Map<string, Transaction>; // Store transactions by ID
  private cleanupInterval: ReturnType<typeof setInterval> | null = null; // Cleanup timer
  private config = getConfig();

  private constructor() {
    this.transactions = new Map();
    if (this.config.enableAutoCleanup) {
      this.startCleanupTimer();
    }
  }

  /**
   * Retrieves the singleton instance of the TransactionContainer.
   */
  public static getInstance(): TransactionContainer {
    if (!TransactionContainer.instance) {
      TransactionContainer.instance = new TransactionContainer();
    }

    return TransactionContainer.instance;
  }

  /**
   * Creates a new transaction with a MongoDB session.
   */
  async createTransaction(ttl?: number): Promise<Transaction> {
    // Check concurrent transaction limit
    if (this.transactions.size >= this.config.maxConcurrentTransactions) {
      throw new MaxConcurrentTransactionsError(
        this.config.maxConcurrentTransactions,
        this.transactions.size
      );
    }

    // Use configured default TTL if not provided
    const transactionTtl = ttl || this.config.defaultTtl;    
    // Automatically generate a unique ID
    const id = uuidv4();

    if (this.transactions.has(id)) {
      throw new Error(`Transaction with ID ${id} already exists.`);
    }

    try {
      const transactionOption = this.getTransactionOptions();
      // Start a MongoDB session
      const session: ClientSession = await mongoose.startSession(
        transactionOption
      );

      session.startTransaction();

      // Create transaction object
      const transaction = createTransaction(id, session, transactionTtl);

      this.transactions.set(id, transaction);
      logger.info(`Transaction ${id} created with TTL ${transactionTtl}ms`);
      return transaction;
    } catch (error) {
      throw new MongoSessionError(id, error as Error);
    }
  }

  // Only for test purpose
  async createTransactionWithCustomId_TestPurpose(
    uniqueId: string,
    ttl = 30000
  ): Promise<Transaction> {
    if (this.transactions.has(uniqueId)) {
      throw new Error(`Transaction with ID ${uniqueId} already exists.`);
    }

    // Start a MongoDB session
    const session: ClientSession = await mongoose.startSession();

    session.startTransaction();

    // Create transaction object
    const transaction = createTransaction(uniqueId, session, ttl);

    this.transactions.set(uniqueId, transaction);
    return transaction;
  }

  /**
   * Retrieves a transaction by its ID.
   */
  getTransaction(id: string): Transaction | undefined {
    return this.transactions.get(id);
  }

  /**
   * Commits the specified transaction.
   */
  async commitTransaction(id: string): Promise<void> {
    const transaction = this.transactions.get(id);

    if (!transaction) {
      throw new TransactionNotFoundError(id);
    }

    try {
      await commitTransaction(transaction);
      this.transactions.delete(id);
      logger.info(`Transaction ${id} committed successfully`);
    } catch (error) {
      logger.error(`Failed to commit transaction ${id}:`, error);
      throw error;
    }
  }

  /**
   * Rolls back the specified transaction.
   */
  async rollbackTransaction(id: string): Promise<void> {
    const transaction = this.transactions.get(id);

    if (!transaction) {
      throw new TransactionNotFoundError(id);
    }

    try {
      await rollbackTransaction(transaction);
      this.transactions.delete(id);
      logger.info(`Transaction ${id} rolled back successfully`);
    } catch (error) {
      logger.error(`Failed to rollback transaction ${id}:`, error);
      throw error;
    }
  }

  /**
   * Cancels a transaction (marks it as canceled and rolls it back).
   */
  async cancelTransaction(id: string): Promise<void> {
    const transaction = this.transactions.get(id);

    if (!transaction) {
      throw new TransactionNotFoundError(id);
    }

    transaction.canceled = true;

    logger.info(`Transaction ${id} has been canceled.`);
    await this.rollbackTransaction(id);
  }

  /**
   * Gets all active transactions
   */
  getAllTransactions(): Map<string, Transaction> {
    return new Map(this.transactions);
  }

  /**
   * Clears all transactions (useful for testing)
   */
  clearAllTransactions(): void {
    this.transactions.clear();
  }

  /**
   * Gets the transaction options for MongoDB sessions from configuration
   */
  private getTransactionOptions(): ClientSessionOptions {
    return {
      defaultTransactionOptions: {
        readConcern: this.config.sessionOptions.readConcern,
        writeConcern: this.config.sessionOptions.writeConcern,
        readPreference: this.config.sessionOptions.readPreference
      }
    };
  }

  /**
   * Starts the cleanup timer for expired transactions
   */
  private startCleanupTimer(): void {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
    }

    this.cleanupInterval = setInterval(() => {
      this.cleanupExpiredTransactions();
    }, this.config.cleanupInterval);

    logger.info('Transaction cleanup timer started');
  }

  /**
   * Stops the cleanup timer
   */
  private stopCleanupTimer(): void {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
      this.cleanupInterval = null;
      logger.info('Transaction cleanup timer stopped');
    }
  }

  /**
   * Cleans up expired transactions
   */
  private async cleanupExpiredTransactions(): Promise<void> {
    const now = Date.now();
    const expiredTransactions: string[] = [];

    for (const [id, transaction] of this.transactions.entries()) {
      if (now > transaction.createdAt + transaction.ttl) {
        expiredTransactions.push(id);
      }
    }

    if (expiredTransactions.length > 0) {
      logger.info(`Cleaning up ${expiredTransactions.length} expired transactions`);
      
      for (const id of expiredTransactions) {
        try {
          const transaction = this.transactions.get(id);
          if (transaction) {
            transaction.status = 'expired';
            await this.rollbackTransaction(id);
            logger.info(`Expired transaction ${id} cleaned up`);
          }
        } catch (error) {
          logger.error(`Failed to cleanup expired transaction ${id}:`, error);
          // Remove from map even if cleanup failed
          this.transactions.delete(id);
        }
      }
    }
  }

  /**
   * Destroys the singleton instance (useful for testing)
   */
  public static destroyInstance(): void {
    if (TransactionContainer.instance) {
      TransactionContainer.instance.stopCleanupTimer();
      TransactionContainer.instance.clearAllTransactions();
      TransactionContainer.instance = null as unknown as TransactionContainer;
    }
  }
}

export default TransactionContainer;
