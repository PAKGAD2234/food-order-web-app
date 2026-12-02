import mysql from 'mysql2/promise';

const globalForDb = globalThis as unknown as {
  mysqlPool?: mysql.Pool;
};

export const STUDENT_SUFFIX = process.env.STUDENT_ID_SUFFIX || '029';

export const TABLES = {
  category: `category_${STUDENT_SUFFIX}_tb`,
  food: `food_${STUDENT_SUFFIX}_tb`,
  order: `order_${STUDENT_SUFFIX}_tb`,
  orderItem: `order_item_${STUDENT_SUFFIX}_tb`,
} as const;

export function getPool(): mysql.Pool {
  if (!globalForDb.mysqlPool) {
    globalForDb.mysqlPool = mysql.createPool({
      host: process.env.DB_HOST || '82.25.121.181',
      port: Number(process.env.DB_PORT || '3306'),
      user: process.env.DB_USER || 'u231198616_sau_user',
      password: process.env.DB_PASSWORD || 'S@u987654321',
      database: process.env.DB_NAME || 'u231198616_sau_db',
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
      enableKeepAlive: true,
      keepAliveInitialDelay: 0,
    });
  }
  return globalForDb.mysqlPool;
}
