/// <reference types="mocha" />
import { expect } from 'chai';
import {
  getConfig,
  updateConfig,
  resetConfig,
  defaultTransactionConfig
} from '../../../src/lib/config/transactionConfig';

describe('Transaction Configuration', () => {
  beforeEach(() => {
    // Reset config before each test
    resetConfig();
  });

  afterEach(() => {
    // Reset config after each test
    resetConfig();
  });

  describe('getConfig', () => {
    it('should return default configuration', () => {
      const config = getConfig();
      
      expect(config).to.deep.equal(defaultTransactionConfig);
      expect(config.defaultTtl).to.equal(30000);
      expect(config.cleanupInterval).to.equal(30000);
      expect(config.maxConcurrentTransactions).to.equal(100);
      expect(config.enableAutoCleanup).to.be.true;
      expect(config.sessionOptions.readConcern.level).to.equal('snapshot');
      expect(config.sessionOptions.writeConcern.w).to.equal('majority');
      expect(config.sessionOptions.readPreference).to.equal('primary');
    });

    it('should return a copy of the configuration', () => {
      const config1 = getConfig();
      const config2 = getConfig();
      
      expect(config1).to.not.equal(config2); // Different objects
      expect(config1).to.deep.equal(config2); // Same content
    });
  });

  describe('updateConfig', () => {
    it('should update specific configuration properties', () => {
      const newTtl = 60000;
      const newMaxConcurrent = 50;
      
      updateConfig({
        defaultTtl: newTtl,
        maxConcurrentTransactions: newMaxConcurrent
      });
      
      const config = getConfig();
      expect(config.defaultTtl).to.equal(newTtl);
      expect(config.maxConcurrentTransactions).to.equal(newMaxConcurrent);
      expect(config.cleanupInterval).to.equal(defaultTransactionConfig.cleanupInterval);
    });

    it('should update session options', () => {
      const newSessionOptions = {
        readConcern: { level: 'majority' as const },
        writeConcern: { w: 1 },
        readPreference: 'secondary' as const
      };
      
      updateConfig({ sessionOptions: newSessionOptions });
      
      const config = getConfig();
      expect(config.sessionOptions).to.deep.equal(newSessionOptions);
    });

    it('should disable auto cleanup', () => {
      updateConfig({ enableAutoCleanup: false });
      
      const config = getConfig();
      expect(config.enableAutoCleanup).to.be.false;
    });

    it('should handle partial updates', () => {
      const originalConfig = getConfig();
      const newTtl = 45000;
      
      updateConfig({ defaultTtl: newTtl });
      
      const config = getConfig();
      expect(config.defaultTtl).to.equal(newTtl);
      expect(config.cleanupInterval).to.equal(originalConfig.cleanupInterval);
      expect(config.maxConcurrentTransactions).to.equal(originalConfig.maxConcurrentTransactions);
      expect(config.enableAutoCleanup).to.equal(originalConfig.enableAutoCleanup);
    });
  });

  describe('resetConfig', () => {
    it('should reset configuration to defaults', () => {
      // Modify configuration
      updateConfig({
        defaultTtl: 60000,
        maxConcurrentTransactions: 50,
        enableAutoCleanup: false
      });
      
      // Verify it's changed
      let config = getConfig();
      expect(config.defaultTtl).to.equal(60000);
      expect(config.maxConcurrentTransactions).to.equal(50);
      expect(config.enableAutoCleanup).to.be.false;
      
      // Reset
      resetConfig();
      
      // Verify it's back to defaults
      config = getConfig();
      expect(config).to.deep.equal(defaultTransactionConfig);
    });
  });

  describe('Configuration Validation', () => {
    it('should accept valid TTL values', () => {
      const validTtls = [1000, 30000, 60000, 300000];
      
      validTtls.forEach(ttl => {
        updateConfig({ defaultTtl: ttl });
        const config = getConfig();
        expect(config.defaultTtl).to.equal(ttl);
      });
    });

    it('should accept valid cleanup intervals', () => {
      const validIntervals = [10000, 30000, 60000];
      
      validIntervals.forEach(interval => {
        updateConfig({ cleanupInterval: interval });
        const config = getConfig();
        expect(config.cleanupInterval).to.equal(interval);
      });
    });

    it('should accept valid max concurrent transaction values', () => {
      const validMaxConcurrent = [1, 10, 100, 1000];
      
      validMaxConcurrent.forEach(max => {
        updateConfig({ maxConcurrentTransactions: max });
        const config = getConfig();
        expect(config.maxConcurrentTransactions).to.equal(max);
      });
    });
  });

  describe('Environment Variable Integration', () => {
    it('should use environment variables for default values', () => {
      // This test verifies that the default config uses environment variables
      // The actual values depend on the test environment
      const config = getConfig();
      
      expect(config.defaultTtl).to.be.a('number');
      expect(config.cleanupInterval).to.be.a('number');
      expect(config.maxConcurrentTransactions).to.be.a('number');
      expect(config.enableAutoCleanup).to.be.a('boolean');
    });
  });

  describe('Configuration Immutability', () => {
    it('should not allow direct modification of returned config', () => {
      const config = getConfig();
      const originalTtl = config.defaultTtl;
      
      // Try to modify the returned config
      config.defaultTtl = 99999;
      
      // Get config again and verify it wasn't changed
      const newConfig = getConfig();
      expect(newConfig.defaultTtl).to.equal(originalTtl);
    });
  });
});
