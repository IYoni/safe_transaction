/**
 * Configuration interface for transaction handler
 */
export interface TransactionConfig {
  /** Default TTL for transactions in milliseconds */
  defaultTtl: number;
  /** Cleanup interval for expired transactions in milliseconds */
  cleanupInterval: number;
  /** Maximum number of concurrent transactions */
  maxConcurrentTransactions: number;
  /** Whether to enable automatic cleanup */
  enableAutoCleanup: boolean;
  /** MongoDB session options */
  sessionOptions: {
    readConcern: { level: 'local' | 'majority' | 'linearizable' | 'available' | 'snapshot' };
    writeConcern: { w: number | 'majority' };
    readPreference: 'primary' | 'primaryPreferred' | 'secondary' | 'secondaryPreferred' | 'nearest';
  };
}

/**
 * Default configuration for transaction handler
 */
export const defaultTransactionConfig: TransactionConfig = {
  defaultTtl: parseInt(process.env.TRANSACTION_DEFAULT_TTL || '30000', 10),
  cleanupInterval: parseInt(process.env.TRANSACTION_CLEANUP_INTERVAL || '30000', 10),
  maxConcurrentTransactions: parseInt(process.env.TRANSACTION_MAX_CONCURRENT || '100', 10),
  enableAutoCleanup: process.env.TRANSACTION_ENABLE_AUTO_CLEANUP !== 'false',
  sessionOptions: {
    readConcern: { level: 'snapshot' },
    writeConcern: { w: 'majority' },
    readPreference: 'primary'
  }
};

/**
 * Global configuration instance
 */
let globalConfig: TransactionConfig = { ...defaultTransactionConfig };

/**
 * Gets the current configuration
 */
export const getConfig = (): TransactionConfig => {
  return { ...globalConfig };
};

/**
 * Updates the configuration
 */
export const updateConfig = (newConfig: Partial<TransactionConfig>): void => {
  globalConfig = { ...globalConfig, ...newConfig };
};

/**
 * Resets configuration to defaults
 */
export const resetConfig = (): void => {
  globalConfig = { ...defaultTransactionConfig };
};
