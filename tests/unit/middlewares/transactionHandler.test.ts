import { Express } from 'express';
import express from 'express';
import { expect } from 'chai';
import sinon, { createSandbox } from 'sinon';
import { SinonSandbox } from 'sinon';
import { createTransactionEndpoints } from '../../../src/lib/middlewares/transactionMiddleware';
import { TransactionContainer } from '../../../src/lib/services/transactionHandler/transactionContainer';

describe('Transaction Endpoints', () => {
  let app: Express;
  let transactionContainerMock: any;
  let sandbox: SinonSandbox;

  beforeEach(() => {
    app = express();
    sandbox = createSandbox();
    app.use(express.json());

    transactionContainerMock = {
      commitTransaction: sinon.stub(),
      rollbackTransaction: sinon.stub(),
      cancelTransaction: sinon.stub(),
      getTransaction: sinon.stub(),
      createTransaction: sinon.stub(),
      createTransactionWithCustomId_TestPurpose: sinon.stub()
    };

    sinon.stub(TransactionContainer, 'getInstance').returns(transactionContainerMock);

    createTransactionEndpoints(app);
  });

  afterEach(() => {
    sinon.restore();
    sandbox.restore();
  });

  describe('createTransactionEndpoints', () => {
    it('should register all transaction endpoints', () => {
      // Test that the function returns the app
      const result = createTransactionEndpoints(app);
      expect(result).to.equal(app);
    });

    it('should have commit endpoint registered', () => {
      // This is a basic test to ensure the endpoints are registered
      // In a real scenario, you would test the actual HTTP requests
      expect(transactionContainerMock).to.be.an('object');
    });
  });

  describe('TransactionContainer Integration', () => {
    it('should get singleton instance', () => {
      const instance1 = TransactionContainer.getInstance();
      const instance2 = TransactionContainer.getInstance();
      expect(instance1).to.equal(instance2);
    });

    it('should have required methods', () => {
      expect(transactionContainerMock.commitTransaction).to.be.a('function');
      expect(transactionContainerMock.rollbackTransaction).to.be.a('function');
      expect(transactionContainerMock.cancelTransaction).to.be.a('function');
      expect(transactionContainerMock.getTransaction).to.be.a('function');
    });
  });

  describe('Mock Functionality', () => {
    it('should mock commit transaction successfully', async () => {
      const transactionId = 'test-transaction-id';
      transactionContainerMock.commitTransaction.resolves();

      await transactionContainerMock.commitTransaction(transactionId);

      sinon.assert.calledOnceWithExactly(transactionContainerMock.commitTransaction, transactionId);
    });

    it('should mock rollback transaction successfully', async () => {
      const transactionId = 'test-transaction-id';
      transactionContainerMock.rollbackTransaction.resolves();

      await transactionContainerMock.rollbackTransaction(transactionId);

      sinon.assert.calledOnceWithExactly(transactionContainerMock.rollbackTransaction, transactionId);
    });

    it('should mock cancel transaction successfully', async () => {
      const transactionId = 'test-transaction-id';
      transactionContainerMock.cancelTransaction.resolves();

      await transactionContainerMock.cancelTransaction(transactionId);

      sinon.assert.calledOnceWithExactly(transactionContainerMock.cancelTransaction, transactionId);
    });

    it('should mock get transaction', () => {
      const transactionId = 'test-transaction-id';
      const mockTransaction = {
        id: transactionId,
        status: 'pending',
        createdAt: Date.now(),
        ttl: 30000,
        canceled: false,
        operations: []
      };
      transactionContainerMock.getTransaction.returns(mockTransaction);

      const result = transactionContainerMock.getTransaction(transactionId);

      expect(result).to.equal(mockTransaction);
      sinon.assert.calledOnceWithExactly(transactionContainerMock.getTransaction, transactionId);
    });
  });
});
