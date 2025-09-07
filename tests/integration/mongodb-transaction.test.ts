import { expect } from 'chai';
import mongoose, { ClientSession } from 'mongoose';
import { TransactionContainer } from '../../src/lib/services/transactionHandler/transactionContainer';

// Test that runs regardless of MongoDB availability
describe('Transaction Handler Integration Tests', () => {
  describe('Test Environment', () => {
    it('should have TransactionContainer available', () => {
      const transactionContainer = TransactionContainer.getInstance();
      expect(transactionContainer).to.exist;
      expect(transactionContainer).to.have.property('createTransaction');
      expect(transactionContainer).to.have.property('commitTransaction');
      expect(transactionContainer).to.have.property('rollbackTransaction');
    });
  });
});

describe('MongoDB Transaction Integration Tests', () => {
  let transactionContainer: TransactionContainer;
  let mongoAvailable = false;

  before(async () => {
    try {
      // Connect to MongoDB test database with timeout
      const mongoUri = process.env.MONGODB_TEST_URI || 'mongodb://localhost:27017/transaction-handler-test';
      
      // Use Promise.race to timeout connection attempt
      const connectPromise = mongoose.connect(mongoUri, {
        replicaSet: 'rs0' // Required for transactions
      });
      
      const timeoutPromise = new Promise<never>((_, reject) => 
        setTimeout(() => reject(new Error('Connection timeout')), 5000)
      );
      
      await Promise.race([connectPromise, timeoutPromise]);
      
      transactionContainer = TransactionContainer.getInstance();
      transactionContainer.clearAllTransactions();
      mongoAvailable = true;
      console.log('MongoDB connected successfully for integration tests');
    } catch (error) {
      console.log('MongoDB not available, skipping integration tests:', (error as Error).message);
      mongoAvailable = false;
    }
  });

  after(async () => {
    if (mongoAvailable && transactionContainer) {
      // Clean up
      transactionContainer.clearAllTransactions();
      if (mongoose.connection.readyState === 1) {
        await mongoose.connection.close();
      }
    }
  });

  beforeEach(function() {
    if (!mongoAvailable) {
      this.skip();
    }
    transactionContainer.clearAllTransactions();
  });

  describe('Transaction Creation and Management', () => {
    it('should create a transaction with valid MongoDB session', async () => {
      const transaction = await transactionContainer.createTransaction();
      
      expect(transaction).to.be.an('object');
      expect(transaction.id).to.be.a('string');
      expect(transaction.session).to.exist;
      expect(transaction.status).to.equal('pending');
      expect(transaction.ttl).to.equal(30000);
      expect(transaction.createdAt).to.be.a('number');
      expect(transaction.canceled).to.be.false;
      expect(transaction.operations).to.be.an('array');
    });

    it('should create transaction with custom TTL', async () => {
      const customTtl = 60000; // 60 seconds
      const transaction = await transactionContainer.createTransaction(customTtl);
      
      expect(transaction.ttl).to.equal(customTtl);
    });

    it('should store and retrieve transaction', async () => {
      const transaction = await transactionContainer.createTransaction();
      const retrievedTransaction = transactionContainer.getTransaction(transaction.id);
      
      expect(retrievedTransaction).to.exist;
      expect(retrievedTransaction?.id).to.equal(transaction.id);
    });
  });

  describe('Transaction Operations', () => {
    it('should add and execute commit operations', async () => {
      const transaction = await transactionContainer.createTransaction();
      let commitExecuted = false;
      
      const operation = {
        name: 'test-operation',
        commit: async (session?: ClientSession) => {
          commitExecuted = true;
          // Simulate database operation
          expect(session).to.exist;
        },
        rollback: async (session?: ClientSession) => {
          // Simulate rollback
          expect(session).to.exist;
        }
      };
      
      transaction.operations.push(operation);
      
      await transactionContainer.commitTransaction(transaction.id);
      
      expect(commitExecuted).to.be.true;
      expect(transactionContainer.getTransaction(transaction.id)).to.be.undefined;
    });

    it('should add and execute rollback operations', async () => {
      const transaction = await transactionContainer.createTransaction();
      let rollbackExecuted = false;
      
      const operation = {
        name: 'test-operation',
        commit: async (session?: ClientSession) => {
          // Simulate commit
          expect(session).to.exist;
        },
        rollback: async (session?: ClientSession) => {
          rollbackExecuted = true;
          // Simulate rollback
          expect(session).to.exist;
        }
      };
      
      transaction.operations.push(operation);
      
      await transactionContainer.rollbackTransaction(transaction.id);
      
      expect(rollbackExecuted).to.be.true;
      expect(transactionContainer.getTransaction(transaction.id)).to.be.undefined;
    });

    it('should handle multiple operations in correct order', async () => {
      const transaction = await transactionContainer.createTransaction();
      const executionOrder: string[] = [];
      
      const operation1 = {
        name: 'operation-1',
        commit: async (session?: ClientSession) => {
          executionOrder.push('commit-1');
          expect(session).to.exist;
        },
        rollback: async (session?: ClientSession) => {
          executionOrder.push('rollback-1');
          expect(session).to.exist;
        }
      };
      
      const operation2 = {
        name: 'operation-2',
        commit: async (session?: ClientSession) => {
          executionOrder.push('commit-2');
          expect(session).to.exist;
        },
        rollback: async (session?: ClientSession) => {
          executionOrder.push('rollback-2');
          expect(session).to.exist;
        }
      };
      
      transaction.operations.push(operation1, operation2);
      
      await transactionContainer.commitTransaction(transaction.id);
      
      expect(executionOrder).to.deep.equal(['commit-1', 'commit-2']);
    });

    it('should rollback operations in reverse order', async () => {
      const transaction = await transactionContainer.createTransaction();
      const executionOrder: string[] = [];
      
      const operation1 = {
        name: 'operation-1',
        commit: async (session?: ClientSession) => {
          expect(session).to.exist;
        },
        rollback: async (session?: ClientSession) => {
          executionOrder.push('rollback-1');
          expect(session).to.exist;
        }
      };
      
      const operation2 = {
        name: 'operation-2',
        commit: async (session?: ClientSession) => {
          expect(session).to.exist;
        },
        rollback: async (session?: ClientSession) => {
          executionOrder.push('rollback-2');
          expect(session).to.exist;
        }
      };
      
      transaction.operations.push(operation1, operation2);
      
      await transactionContainer.rollbackTransaction(transaction.id);
      
      expect(executionOrder).to.deep.equal(['rollback-2', 'rollback-1']);
    });
  });

  describe('Error Handling', () => {
    it('should handle operation commit errors', async () => {
      const transaction = await transactionContainer.createTransaction();
      
      const operation = {
        name: 'failing-operation',
        commit: async () => {
          throw new Error('Commit failed');
        },
        rollback: async () => {
          // Should not be called
          expect.fail('Rollback should not be called');
        }
      };
      
      transaction.operations.push(operation);
      
      try {
        await transactionContainer.commitTransaction(transaction.id);
        expect.fail('Should have thrown an error');
      } catch (error) {
        expect((error as Error).message).to.include('Commit failed');
      }
    });

    it('should handle operation rollback errors', async () => {
      const transaction = await transactionContainer.createTransaction();
      
      const operation = {
        name: 'failing-rollback-operation',
        commit: async () => {
          // Commit succeeds
        },
        rollback: async () => {
          throw new Error('Rollback failed');
        }
      };
      
      transaction.operations.push(operation);
      
      try {
        await transactionContainer.rollbackTransaction(transaction.id);
        expect.fail('Should have thrown an error');
      } catch (error) {
        expect((error as Error).message).to.include('Rollback failed');
      }
    });

    it('should not allow committing canceled transactions', async () => {
      const transaction = await transactionContainer.createTransaction();
      transaction.canceled = true;
      
      try {
        await transactionContainer.commitTransaction(transaction.id);
        expect.fail('Should have thrown an error');
      } catch (error) {
        expect((error as Error).message).to.include('Cannot commit a canceled transaction');
      }
    });
  });

  describe('Transaction Lifecycle', () => {
    it('should handle transaction expiration', async () => {
      const shortTtl = 100; // 100ms
      const transaction = await transactionContainer.createTransaction(shortTtl);
      
      // Wait for transaction to expire
      await new Promise(resolve => setTimeout(resolve, 150));
      
      try {
        await transactionContainer.commitTransaction(transaction.id);
        expect.fail('Should have thrown an error');
      } catch (error) {
        expect((error as Error).message).to.include('has expired');
      }
    });

    it('should cancel transaction and rollback', async () => {
      const transaction = await transactionContainer.createTransaction();
      let rollbackExecuted = false;
      
      const operation = {
        name: 'test-operation',
        commit: async () => {
          expect.fail('Commit should not be called');
        },
        rollback: async () => {
          rollbackExecuted = true;
        }
      };
      
      transaction.operations.push(operation);
      
      await transactionContainer.cancelTransaction(transaction.id);
      
      expect(rollbackExecuted).to.be.true;
      expect(transaction.canceled).to.be.true;
      expect(transactionContainer.getTransaction(transaction.id)).to.be.undefined;
    });
  });
});
