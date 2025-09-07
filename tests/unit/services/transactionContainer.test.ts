import { expect } from 'chai';
import sinon, { SinonSandbox } from 'sinon';
import { TransactionContainer } from '../../../src/lib/services/transactionHandler/transactionContainer';
import { TransactionNotFoundError } from '../../../src/lib/errors/transactionErrors';

describe('TransactionContainer', () => {
  let sandbox: SinonSandbox;
  let transactionContainer: TransactionContainer;

  beforeEach(() => {
    sandbox = sinon.createSandbox();
    transactionContainer = TransactionContainer.getInstance();
    transactionContainer.clearAllTransactions();
  });

  afterEach(() => {
    sandbox.restore();
    transactionContainer.clearAllTransactions();
  });

  describe('getInstance', () => {
    it('should return the same instance (singleton)', () => {
      const instance1 = TransactionContainer.getInstance();
      const instance2 = TransactionContainer.getInstance();
      expect(instance1).to.equal(instance2);
    });
  });

  describe('getTransaction', () => {
    it('should return undefined if transaction does not exist', () => {
      const retrievedTransaction = transactionContainer.getTransaction('non-existent-id');
      expect(retrievedTransaction).to.be.undefined;
    });
  });

  describe('commitTransaction', () => {
    it('should throw TransactionNotFoundError if transaction does not exist', async () => {
      try {
        await transactionContainer.commitTransaction('non-existent-id');
        expect.fail('Should have thrown an error');
      } catch (error) {
        expect(error).to.be.instanceOf(TransactionNotFoundError);
        expect((error as TransactionNotFoundError).transactionId).to.equal('non-existent-id');
      }
    });
  });

  describe('rollbackTransaction', () => {
    it('should throw TransactionNotFoundError if transaction does not exist', async () => {
      try {
        await transactionContainer.rollbackTransaction('non-existent-id');
        expect.fail('Should have thrown an error');
      } catch (error) {
        expect(error).to.be.instanceOf(TransactionNotFoundError);
        expect((error as TransactionNotFoundError).transactionId).to.equal('non-existent-id');
      }
    });
  });

  describe('cancelTransaction', () => {
    it('should throw TransactionNotFoundError if transaction does not exist', async () => {
      try {
        await transactionContainer.cancelTransaction('non-existent-id');
        expect.fail('Should have thrown an error');
      } catch (error) {
        expect(error).to.be.instanceOf(TransactionNotFoundError);
        expect((error as TransactionNotFoundError).transactionId).to.equal('non-existent-id');
      }
    });
  });

  describe('getAllTransactions', () => {
    it('should return empty map when no transactions exist', () => {
      const allTransactions = transactionContainer.getAllTransactions();
      expect(allTransactions.size).to.equal(0);
    });
  });

  describe('clearAllTransactions', () => {
    it('should clear all transactions', () => {
      expect(transactionContainer.getAllTransactions().size).to.equal(0);
      
      transactionContainer.clearAllTransactions();
      
      expect(transactionContainer.getAllTransactions().size).to.equal(0);
    });
  });
});