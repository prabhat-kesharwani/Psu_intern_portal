import mongoose from 'mongoose';
import { logger } from './logger';
import { MONGO_URI, NODE_ENV } from './env';

// Singleton pattern for MongoDB Connection
class DatabaseConnection {
  private static instance: DatabaseConnection;
  private isConnected: boolean = false;

  private constructor() {}

  public static getInstance(): DatabaseConnection {
    if (!DatabaseConnection.instance) {
      DatabaseConnection.instance = new DatabaseConnection();
    }
    return DatabaseConnection.instance;
  }

  public async connect(): Promise<void> {
    try {
      if (this.isConnected) {
        logger.info('Database already connected');
        return;
      }

      // Configure mongoose settings
      mongoose.set('strictQuery', false);
      
      // Enable debug mode in development
      if (NODE_ENV === 'development') {
        mongoose.set('debug', (collectionName: string, method: string, query: any, doc?: any) => {
          // Helper function to safely stringify objects with circular references
          const safeStringify = (obj: any): string => {
            try {
              return JSON.stringify(obj);
            } catch (error) {
              if (error instanceof Error && error.message.includes('circular')) {
                // Handle circular references by creating a simplified version
                if (obj && typeof obj === 'object') {
                  const simplified: any = {};
                  for (const key in obj) {
                    if (obj.hasOwnProperty(key)) {
                      const value = obj[key];
                      if (value && typeof value === 'object') {
                        if (value.constructor && value.constructor.name) {
                          simplified[key] = `[${value.constructor.name}]`;
                        } else {
                          simplified[key] = '[Object]';
                        }
                      } else {
                        simplified[key] = value;
                      }
                    }
                  }
                  return JSON.stringify(simplified);
                }
                return '[Circular Reference]';
              }
              return '[Stringify Error]';
            }
          };

          logger.debug(`Mongoose: ${collectionName}.${method}`, {
            query: safeStringify(query),
            doc: doc ? safeStringify(doc) : undefined,
          });
        });
      }

      // Connection options - Enhanced for better stability
      const options = {
        maxPoolSize: 10,
        serverSelectionTimeoutMS: 30000, // Increased from 5s to 30s
        socketTimeoutMS: 45000,
        connectTimeoutMS: 30000, // Add connection timeout
        retryWrites: true,
        // Add TLS options for better connection stability
        tls: true,
        tlsAllowInvalidCertificates: false,
        tlsAllowInvalidHostnames: false,
        // Add heartbeat settings
        heartbeatFrequencyMS: 10000,
        // Add connection retry settings
        retryReads: true,
        maxIdleTimeMS: 30000,
      };

      await mongoose.connect(MONGO_URI, options);
      this.isConnected = true;
      
      logger.info('Database connected successfully');

      // Handle connection events
      mongoose.connection.on('error', (error) => {
        logger.error('Database connection error:', error);
        this.isConnected = false;
      });

      mongoose.connection.on('disconnected', () => {
        logger.warn('Database disconnected');
        this.isConnected = false;
      });

      mongoose.connection.on('reconnected', () => {
        logger.info('Database reconnected');
        this.isConnected = true;
      });

    } catch (error) {
      logger.error('Failed to connect to database:', error);
      this.isConnected = false;
      throw error;
    }
  }

  public async disconnect(): Promise<void> {
    try {
      if (!this.isConnected) {
        logger.info('Database already disconnected');
        return;
      }

      await mongoose.disconnect();
      this.isConnected = false;
      logger.info('Database connection closed');
    } catch (error) {
      logger.error('Error disconnecting from database:', error);
      throw error;
    }
  }

  public async healthCheck(): Promise<boolean> {
    try {
      if (!this.isConnected) {
        return false;
      }

      // Simple ping to check connection
      if (mongoose.connection.db) {
  await mongoose.connection.db.admin().ping();
}
      return true;
    } catch (error) {
      logger.error('Database health check failed:', error);
      return false;
    }
  }

  public getConnection() {
    return mongoose.connection;
  }

  public isConnectionReady(): boolean {
    return this.isConnected && mongoose.connection.readyState === 1;
  }
}

export { DatabaseConnection };
export default DatabaseConnection.getInstance();