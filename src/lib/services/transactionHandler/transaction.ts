import { createLogger } from '../../utils/logger';
import { 
  TransactionExpiredError, 
  TransactionCanceledError, 
  TransactionOperationError 
} from '../../errors/transactionErrors';
import { ClientSession } from 'mongoose';

const logger = createLogger('transaction-handler:transaction');

// MongoDB's session type

export type TransactionOperation = {
  name: string;
  commit: (session?: ClientSession) => Promise<void>;
  rollback: (session?: ClientSession) => Promise<void>;
};

export interface Transaction {
  id: string;
  ttl: number;
  createdAt: number;
  status: 'pending' | 'committed' | 'rolledback' | 'expired'; // cspell:ignore rolledback
  canceled: boolean;
  operations: TransactionOperation[];
  session: ClientSession;
}

/**
 * Creates a new transaction object with a MongoDB session.
 */
export const createTransaction = (
  id: string,
  session: ClientSession,
  ttl: number
): Transaction => ({
  id,
  ttl,
  createdAt: Date.now(),
  status: 'pending',
  canceled: false,
  operations: [],
  session
});

/**
 * Commits all operations in the transaction.
 */
export const commitTransaction = async (
  transaction: Transaction
): Promise<void> => {
  if (transaction.canceled) {
    throw new TransactionCanceledError(transaction.id);
  }

  if (Date.now() > transaction.createdAt + transaction.ttl) {
    throw new TransactionExpiredError(
      transaction.id,
      transaction.createdAt + transaction.ttl,
      transaction.ttl
    );
  }

  try {
    for (const operation of transaction.operations) {
      try {
        await operation.commit(transaction.session);
      } catch (error) {
        throw new TransactionOperationError(
          transaction.id,
          operation.name,
          'commit',
          error as Error
        );
      }
    }

    if (transaction.session) {
      await transaction.session.commitTransaction();
      transaction.session.endSession();
    }

    transaction.status = 'committed';
    logger.info(`Transaction ${transaction.id} committed successfully.`);
  } catch (error) {
    logger.error(`Failed to commit transaction ${transaction.id}:`, error);
    throw error;
  }
};

/**
 * Rolls back all operations in the transaction.
 */
export const rollbackTransaction = async (
  transaction: Transaction
): Promise<void> => {
  try {
    for (const operation of transaction.operations.reverse()) {
      try {
        await operation.rollback(transaction.session);
      } catch (error) {
        throw new TransactionOperationError(
          transaction.id,
          operation.name,
          'rollback',
          error as Error
        );
      }
    }

    if (transaction.session) {
      await transaction.session.abortTransaction();
      transaction.session.endSession();
    }

    transaction.status = 'rolledback';
    logger.info(`Transaction ${transaction.id} rolled back.`);
  } catch (error) {
    logger.error(`Failed to rollback transaction ${transaction.id}:`, error);
    throw error;
  }
};

export default TransactionOperation;
