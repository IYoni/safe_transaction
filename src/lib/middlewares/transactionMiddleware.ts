import { TransactionContainer } from '../services/transactionHandler';
import { Response, Request, Express } from 'express';

/**
 * Creates transaction endpoints for commit and rollback operations
 * @param app - Express application instance
 * @returns The Express app with transaction endpoints registered
 */
export const createTransactionEndpoints = (app: Express) => {
  const transactionContainer = TransactionContainer.getInstance();

  // Define endpoint for committing a transaction
  app.post(
    '/transaction/commit/:transactionId',
    async (req: Request, res: Response): Promise<void> => {
      try {
        const { transactionId } = req.params;
        
        // Validate transactionId
        if (!transactionId || transactionId.trim() === '') {
          res.status(400).send({ 
            error: 'Transaction ID is required and cannot be empty' 
          });
          return;
        }

        await transactionContainer.commitTransaction(transactionId);
        res.status(200).send({ 
          message: 'Transaction committed successfully',
          transactionId 
        });
      } catch (err: unknown) {
        const message =
          err instanceof Error ? err.message : 'An unexpected error occurred';
        res.status(400).send({ error: message });
      }
    }
  );

  // Define endpoint for rolling back a transaction
  app.post(
    '/transaction/rollback/:transactionId',
    async (req: Request, res: Response): Promise<void> => {
      try {
        const { transactionId } = req.params;
        
        // Validate transactionId
        if (!transactionId || transactionId.trim() === '') {
          res.status(400).send({ 
            error: 'Transaction ID is required and cannot be empty' 
          });
          return;
        }

        await transactionContainer.rollbackTransaction(transactionId);
        res
          .status(200)
          .send({ 
            message: 'Transaction rolled back successfully',
            transactionId 
          });
      } catch (err: unknown) {
        const message =
          err instanceof Error ? err.message : 'An unexpected error occurred';
        res.status(400).send({ error: message });
      }
    }
  );

  // Define endpoint for canceling a transaction
  app.post(
    '/transaction/cancel/:transactionId',
    async (req: Request, res: Response): Promise<void> => {
      try {
        const { transactionId } = req.params;
        
        // Validate transactionId
        if (!transactionId || transactionId.trim() === '') {
          res.status(400).send({ 
            error: 'Transaction ID is required and cannot be empty' 
          });
          return;
        }

        await transactionContainer.cancelTransaction(transactionId);
        res
          .status(200)
          .send({ 
            message: 'Transaction canceled successfully',
            transactionId 
          });
      } catch (err: unknown) {
        const message =
          err instanceof Error ? err.message : 'An unexpected error occurred';
        res.status(400).send({ error: message });
      }
    }
  );

  // Define endpoint for getting transaction status
  app.get(
    '/transaction/status/:transactionId',
    async (req: Request, res: Response): Promise<void> => {
      try {
        const { transactionId } = req.params;
        
        // Validate transactionId
        if (!transactionId || transactionId.trim() === '') {
          res.status(400).send({ 
            error: 'Transaction ID is required and cannot be empty' 
          });
          return;
        }

        const transaction = transactionContainer.getTransaction(transactionId);
        
        if (!transaction) {
          res.status(404).send({ 
            error: 'Transaction not found' 
          });
          return;
        }

        res.status(200).send({
          transactionId: transaction.id,
          status: transaction.status,
          createdAt: transaction.createdAt,
          ttl: transaction.ttl,
          canceled: transaction.canceled,
          operationsCount: transaction.operations.length
        });
      } catch (err: unknown) {
        const message =
          err instanceof Error ? err.message : 'An unexpected error occurred';
        res.status(400).send({ error: message });
      }
    }
  );

  return app;
};
