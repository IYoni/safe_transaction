import { expect } from 'chai';
import {
  TransactionError,
  TransactionNotFoundError,
  TransactionExpiredError,
  TransactionCanceledError,
  MaxConcurrentTransactionsError,
  TransactionOperationError,
  MongoSessionError,
  TransactionConfigError,
  TransactionValidationError,
  isTransactionError,
  getErrorCode
} from '../../../src/lib/errors/transactionErrors';

describe('Transaction Errors', () => {
  describe('TransactionNotFoundError', () => {
    it('should create error with correct properties', () => {
      const transactionId = 'test-transaction-id';
      const error = new TransactionNotFoundError(transactionId);

      expect(error).to.be.instanceOf(TransactionError);
      expect(error).to.be.instanceOf(TransactionNotFoundError);
      expect(error.message).to.include(transactionId);
      expect(error.code).to.equal('TRANSACTION_NOT_FOUND');
      expect(error.transactionId).to.equal(transactionId);
      expect(error.name).to.equal('TransactionNotFoundError');
    });
  });

  describe('TransactionExpiredError', () => {
    it('should create error with correct properties', () => {
      const transactionId = 'test-transaction-id';
      const expiredAt = Date.now();
      const ttl = 30000;
      const error = new TransactionExpiredError(transactionId, expiredAt, ttl);

      expect(error).to.be.instanceOf(TransactionError);
      expect(error).to.be.instanceOf(TransactionExpiredError);
      expect(error.message).to.include(transactionId);
      expect(error.message).to.include(ttl.toString());
      expect(error.code).to.equal('TRANSACTION_EXPIRED');
      expect(error.transactionId).to.equal(transactionId);
      expect(error.expiredAt).to.equal(expiredAt);
      expect(error.ttl).to.equal(ttl);
    });
  });

  describe('TransactionCanceledError', () => {
    it('should create error with correct properties', () => {
      const transactionId = 'test-transaction-id';
      const error = new TransactionCanceledError(transactionId);

      expect(error).to.be.instanceOf(TransactionError);
      expect(error).to.be.instanceOf(TransactionCanceledError);
      expect(error.message).to.include(transactionId);
      expect(error.code).to.equal('TRANSACTION_CANCELED');
      expect(error.transactionId).to.equal(transactionId);
    });
  });

  describe('MaxConcurrentTransactionsError', () => {
    it('should create error with correct properties', () => {
      const maxLimit = 100;
      const currentCount = 100;
      const error = new MaxConcurrentTransactionsError(maxLimit, currentCount);

      expect(error).to.be.instanceOf(TransactionError);
      expect(error).to.be.instanceOf(MaxConcurrentTransactionsError);
      expect(error.message).to.include(maxLimit.toString());
      expect(error.message).to.include(currentCount.toString());
      expect(error.code).to.equal('MAX_CONCURRENT_TRANSACTIONS');
      expect(error.maxLimit).to.equal(maxLimit);
      expect(error.currentCount).to.equal(currentCount);
    });
  });

  describe('TransactionOperationError', () => {
    it('should create error with correct properties', () => {
      const transactionId = 'test-transaction-id';
      const operationName = 'test-operation';
      const operationType = 'commit' as const;
      const originalError = new Error('Original error message');
      const error = new TransactionOperationError(
        transactionId,
        operationName,
        operationType,
        originalError
      );

      expect(error).to.be.instanceOf(TransactionError);
      expect(error).to.be.instanceOf(TransactionOperationError);
      expect(error.message).to.include(operationName);
      expect(error.message).to.include(operationType);
      expect(error.message).to.include(originalError.message);
      expect(error.code).to.equal('TRANSACTION_OPERATION_ERROR');
      expect(error.transactionId).to.equal(transactionId);
      expect(error.operationName).to.equal(operationName);
      expect(error.operationType).to.equal(operationType);
    });
  });

  describe('MongoSessionError', () => {
    it('should create error with correct properties', () => {
      const transactionId = 'test-transaction-id';
      const sessionError = new Error('MongoDB session error');
      const error = new MongoSessionError(transactionId, sessionError);

      expect(error).to.be.instanceOf(TransactionError);
      expect(error).to.be.instanceOf(MongoSessionError);
      expect(error.message).to.include(transactionId);
      expect(error.message).to.include(sessionError.message);
      expect(error.code).to.equal('MONGO_SESSION_ERROR');
      expect(error.transactionId).to.equal(transactionId);
      expect(error.sessionError).to.equal(sessionError);
    });
  });

  describe('TransactionConfigError', () => {
    it('should create error with correct properties', () => {
      const configProperty = 'defaultTtl';
      const message = 'Invalid value';
      const error = new TransactionConfigError(configProperty, message);

      expect(error).to.be.instanceOf(TransactionError);
      expect(error).to.be.instanceOf(TransactionConfigError);
      expect(error.message).to.include(configProperty);
      expect(error.message).to.include(message);
      expect(error.code).to.equal('TRANSACTION_CONFIG_ERROR');
      expect(error.configProperty).to.equal(configProperty);
    });
  });

  describe('TransactionValidationError', () => {
    it('should create error with correct properties', () => {
      const validationField = 'transactionId';
      const message = 'Invalid format';
      const transactionId = 'test-transaction-id';
      const error = new TransactionValidationError(validationField, message, transactionId);

      expect(error).to.be.instanceOf(TransactionError);
      expect(error).to.be.instanceOf(TransactionValidationError);
      expect(error.message).to.include(validationField);
      expect(error.message).to.include(message);
      expect(error.code).to.equal('TRANSACTION_VALIDATION_ERROR');
      expect(error.transactionId).to.equal(transactionId);
      expect(error.validationField).to.equal(validationField);
    });

    it('should create error without transactionId', () => {
      const validationField = 'ttl';
      const message = 'Must be positive';
      const error = new TransactionValidationError(validationField, message);

      expect(error.transactionId).to.be.undefined;
      expect(error.validationField).to.equal(validationField);
    });
  });

  describe('Utility Functions', () => {
    describe('isTransactionError', () => {
      it('should return true for transaction errors', () => {
        const error = new TransactionNotFoundError('test-id');
        expect(isTransactionError(error)).to.be.true;
      });

      it('should return false for regular errors', () => {
        const error = new Error('Regular error');
        expect(isTransactionError(error)).to.be.false;
      });

      it('should return false for non-error objects', () => {
        expect(isTransactionError('string')).to.be.false;
        expect(isTransactionError(null)).to.be.false;
        expect(isTransactionError(undefined)).to.be.false;
      });
    });

    describe('getErrorCode', () => {
      it('should return error code for transaction errors', () => {
        const error = new TransactionNotFoundError('test-id');
        expect(getErrorCode(error)).to.equal('TRANSACTION_NOT_FOUND');
      });

      it('should return UNKNOWN_ERROR for regular errors', () => {
        const error = new Error('Regular error');
        expect(getErrorCode(error)).to.equal('UNKNOWN_ERROR');
      });

      it('should return UNKNOWN_ERROR for non-error objects', () => {
        expect(getErrorCode('string')).to.equal('UNKNOWN_ERROR');
        expect(getErrorCode(null)).to.equal('UNKNOWN_ERROR');
      });
    });
  });

  describe('Error Inheritance', () => {
    it('should maintain proper inheritance chain', () => {
      const error = new TransactionNotFoundError('test-id');
      
      expect(error).to.be.instanceOf(Error);
      expect(error).to.be.instanceOf(TransactionError);
      expect(error).to.be.instanceOf(TransactionNotFoundError);
    });

    it('should have proper stack trace', () => {
      const error = new TransactionNotFoundError('test-id');
      expect(error.stack).to.exist;
      expect(error.stack).to.include('TransactionNotFoundError');
    });
  });
});
