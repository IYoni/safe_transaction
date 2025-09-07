/**
 * Base error class for transaction-related errors
 */
export abstract class TransactionError extends Error {
  public readonly code: string;
  public readonly transactionId?: string;

  constructor(message: string, code: string, transactionId?: string) {
    super(message);
    this.name = this.constructor.name;
    this.code = code;
    this.transactionId = transactionId;
    
    // Maintains proper stack trace for where our error was thrown (only available on V8)
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, this.constructor);
    }
  }
}

/**
 * Error thrown when a transaction is not found
 */
export class TransactionNotFoundError extends TransactionError {
  constructor(transactionId: string) {
    super(
      `Transaction with ID '${transactionId}' not found`,
      'TRANSACTION_NOT_FOUND',
      transactionId
    );
  }
}

/**
 * Error thrown when a transaction has expired
 */
export class TransactionExpiredError extends TransactionError {
  public readonly expiredAt: number;
  public readonly ttl: number;

  constructor(transactionId: string, expiredAt: number, ttl: number) {
    super(
      `Transaction '${transactionId}' has expired (TTL: ${ttl}ms)`,
      'TRANSACTION_EXPIRED',
      transactionId
    );
    this.expiredAt = expiredAt;
    this.ttl = ttl;
  }
}

/**
 * Error thrown when trying to commit a canceled transaction
 */
export class TransactionCanceledError extends TransactionError {
  constructor(transactionId: string) {
    super(
      `Cannot commit canceled transaction '${transactionId}'`,
      'TRANSACTION_CANCELED',
      transactionId
    );
  }
}

/**
 * Error thrown when maximum concurrent transactions limit is reached
 */
export class MaxConcurrentTransactionsError extends TransactionError {
  public readonly maxLimit: number;
  public readonly currentCount: number;

  constructor(maxLimit: number, currentCount: number) {
    super(
      `Maximum concurrent transactions limit reached (${maxLimit}). Current: ${currentCount}`,
      'MAX_CONCURRENT_TRANSACTIONS'
    );
    this.maxLimit = maxLimit;
    this.currentCount = currentCount;
  }
}

/**
 * Error thrown when a transaction operation fails
 */
export class TransactionOperationError extends TransactionError {
  public readonly operationName: string;
  public readonly operationType: 'commit' | 'rollback';

  constructor(
    transactionId: string,
    operationName: string,
    operationType: 'commit' | 'rollback',
    originalError: Error
  ) {
    super(
      `Transaction operation '${operationName}' (${operationType}) failed: ${originalError.message}`,
      'TRANSACTION_OPERATION_ERROR',
      transactionId
    );
    this.operationName = operationName;
    this.operationType = operationType;
  }
}

/**
 * Error thrown when MongoDB session operations fail
 */
export class MongoSessionError extends TransactionError {
  public readonly sessionError: Error;

  constructor(transactionId: string, sessionError: Error) {
    super(
      `MongoDB session error for transaction '${transactionId}': ${sessionError.message}`,
      'MONGO_SESSION_ERROR',
      transactionId
    );
    this.sessionError = sessionError;
  }
}

/**
 * Error thrown for invalid transaction configuration
 */
export class TransactionConfigError extends TransactionError {
  public readonly configProperty: string;

  constructor(configProperty: string, message: string) {
    super(
      `Invalid transaction configuration for '${configProperty}': ${message}`,
      'TRANSACTION_CONFIG_ERROR'
    );
    this.configProperty = configProperty;
  }
}

/**
 * Error thrown when transaction validation fails
 */
export class TransactionValidationError extends TransactionError {
  public readonly validationField: string;

  constructor(validationField: string, message: string, transactionId?: string) {
    super(
      `Transaction validation failed for '${validationField}': ${message}`,
      'TRANSACTION_VALIDATION_ERROR',
      transactionId
    );
    this.validationField = validationField;
  }
}

/**
 * Utility function to check if an error is a transaction error
 */
export const isTransactionError = (error: unknown): error is TransactionError => {
  return error instanceof TransactionError;
};

/**
 * Utility function to get error code from any error
 */
export const getErrorCode = (error: unknown): string => {
  if (isTransactionError(error)) {
    return error.code;
  }
  return 'UNKNOWN_ERROR';
};
