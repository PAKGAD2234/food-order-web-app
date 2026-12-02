import mysql from 'mysql2/promise';

const dbConfig = {
  host: process.env.DB_HOST || '82.25.121.181',
  port: parseInt(process.env.DB_PORT || '3306', 10),
  user: process.env.DB_USER || 'u231198616_sau_user',
  password: process.env.DB_PASSWORD || 'S@u987654321',
  database: process.env.DB_NAME || 'u231198616_sau_db',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
};

const SUFFIX = process.env.STUDENT_ID_SUFFIX || '029';

async function initDatabase() {
  console.log(`Connecting to MySQL database with suffix: ${SUFFIX}...`);
  const pool = mysql.createPool(dbConfig);

  try {
    const connection = await pool.getConnection();
    console.log('Connected successfully!');

    const categoryTable = `category_${SUFFIX}_tb`;
    await connection.query(`
      CREATE TABLE IF NOT EXISTS ${categoryTable} (
        id VARCHAR(50) NOT NULL PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        icon VARCHAR(50) DEFAULT '',
        sort_order INT NOT NULL DEFAULT 0,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);
    console.log(`Table ${categoryTable} ready.`);

    const foodTable = `food_${SUFFIX}_tb`;
    await connection.query(`
      CREATE TABLE IF NOT EXISTS ${foodTable} (
        id VARCHAR(50) NOT NULL PRIMARY KEY,
        category_id VARCHAR(50) NOT NULL,
        name VARCHAR(150) NOT NULL,
        description TEXT,
        price DECIMAL(10,2) NOT NULL,
        image_url VARCHAR(500) DEFAULT '',
        image_emoji VARCHAR(30) DEFAULT '🍲',
        is_available TINYINT(1) NOT NULL DEFAULT 1,
        sort_order INT NOT NULL DEFAULT 0,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_category (category_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);
    console.log(`Table ${foodTable} ready.`);

    const orderTable = `order_${SUFFIX}_tb`;
    await connection.query(`
      CREATE TABLE IF NOT EXISTS ${orderTable} (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        order_number VARCHAR(50) NOT NULL UNIQUE,
        customer_name VARCHAR(100) NOT NULL,
        customer_phone VARCHAR(30) DEFAULT '',
        note TEXT,
        status ENUM('PENDING','PREPARING','READY','COMPLETED') NOT NULL DEFAULT 'PENDING',
        total_price DECIMAL(10,2) NOT NULL DEFAULT 0.00,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_status (status),
        INDEX idx_created (created_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);
    console.log(`Table ${orderTable} ready.`);

    const orderItemTable = `order_item_${SUFFIX}_tb`;
    await connection.query(`
      CREATE TABLE IF NOT EXISTS ${orderItemTable} (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        order_id INT UNSIGNED NOT NULL,
        food_id VARCHAR(50) NOT NULL,
        food_name VARCHAR(150) NOT NULL,
        unit_price DECIMAL(10,2) NOT NULL,
        quantity INT UNSIGNED NOT NULL DEFAULT 1,
        line_total DECIMAL(10,2) NOT NULL,
        special_notes VARCHAR(255) DEFAULT '',
        INDEX idx_order (order_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);
    console.log(`Table ${orderItemTable} ready.`);

    const categories = [
      { id: 'rice', name: 'อาหารจานเดียว', icon: '🍛', sort_order: 1 },
      { id: 'noodle', name: 'ก๋วยเตี๋ยว / ผัดเส้น', icon: '🍜', sort_order: 2 },
      { id: 'curry_soup', name: 'ต้มยำ / แกง', icon: '🍲', sort_order: 3 },
      { id: 'snack', name: 'ของทานเล่น / ทอด', icon: '🥟', sort_order: 4 },
      { id: 'drink', name: 'เครื่องดื่ม', icon: '🧋', sort_order: 5 },
      { id: 'dessert', name: 'ของหวาน', icon: '🍧', sort_order: 6 },
    ];

    for (const cat of categories) {
      await connection.query(
        `INSERT INTO ${categoryTable} (id, name, icon, sort_order)
         VALUES (?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE name = VALUES(name), icon = VALUES(icon), sort_order = VALUES(sort_order)`,
        [cat.id, cat.name, cat.icon, cat.sort_order]
      );
    }
    console.log('Categories seeded.');

    const foods = [
      {
        id: 'F001',
        category_id: 'rice',
        name: 'ข้าวกะเพราหมูสับไข่ดาว',
        description: 'กะเพราหมูสับคั่วพริกแห้งสูตรเด็ด เผ็ดร้อนหอมใบกะเพรา เสิร์ฟพร้อมไข่ดาวกรอบไข่แดงเยิ้ม',
        price: 60.0,
        image_url: 'https://images.unsplash.com/photo-1563245372-f21724e3856d?auto=format&fit=crop&w=600&q=80',
        image_emoji: '🍛',
        is_available: 1,
        sort_order: 1,
      },
      {
        id: 'F002',
        category_id: 'rice',
        name: 'ข้าวผัดกุ้งสด',
        description: 'ข้าวผัดร่วนหอมกลิ่นกระทะ กุ้งตัวโตเนื้อเด้ง แกล้มด้วยมะนาวและแตงกวาเคียง',
        price: 70.0,
        image_url: 'https://images.unsplash.com/photo-1603133872878-684f208fb84b?auto=format&fit=crop&w=600&q=80',
        image_emoji: '🍤',
        is_available: 1,
        sort_order: 2,
      },
      {
        id: 'F003',
        category_id: 'rice',
        name: 'ข้าวหมูกรอบคั่วพริกเกลือ',
        description: 'หมูกรอบหนังฟูเนื้อนุ่ม คั่วพริกสดกระเทียมเจียวรสชาติจัดจ้าน',
        price: 75.0,
        image_url: 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=600&q=80',
        image_emoji: '🥓',
        is_available: 1,
        sort_order: 3,
      },
      {
        id: 'F004',
        category_id: 'rice',
        name: 'ข้าวผัดคะน้าหมูกรอบ',
        description: 'คะน้าสดกรอบผัดไฟแดงใส่หมูกรอบเคี้ยวเพลิน ราดข้าวสวยร้อนๆ',
        price: 70.0,
        image_url: 'https://images.unsplash.com/photo-1512058564366-18510be2db19?auto=format&fit=crop&w=600&q=80',
        image_emoji: '🥬',
        is_available: 1,
        sort_order: 4,
      },
      {
        id: 'F005',
        category_id: 'noodle',
        name: 'ผัดไทยกุ้งสดห่อไข่',
        description: 'เส้นจันทน์เหนียวนุ่ม ผัดซอสมะขามเปียกสูตรโบราณ กุ้งตัวใหญ่ ห่อไข่บางสวยงาม',
        price: 80.0,
        image_url: 'https://images.unsplash.com/photo-1559847844-5315695dadae?auto=format&fit=crop&w=600&q=80',
        image_emoji: '🍝',
        is_available: 1,
        sort_order: 5,
      },
      {
        id: 'F006',
        category_id: 'noodle',
        name: 'ก๋วยเตี๋ยวต้มยำสุโขทัย',
        description: 'เส้นเล็กต้มยำมะนาวสด ถั่วคั่วใหม่ หมูสับแผ่น เกี๊ยวกรอบและไข่ต้มยางมะตูม',
        price: 65.0,
        image_url: 'https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&w=600&q=80',
        image_emoji: '🍜',
        is_available: 1,
        sort_order: 6,
      },
      {
        id: 'F007',
        category_id: 'noodle',
        name: 'ผัดซีอิ๊วหมูนุ่มเส้นใหญ่',
        description: 'เส้นใหญ่คั่วกระทะหอมกลิ่นควันไฟ หมูหมักนุ่มละมุน ผักคะน้าฮ่องกงยอดอ่อน',
        price: 65.0,
        image_url: 'https://images.unsplash.com/photo-1617093727343-374698b1b08d?auto=format&fit=crop&w=600&q=80',
        image_emoji: '🥢',
        is_available: 1,
        sort_order: 7,
      },
      {
        id: 'F008',
        category_id: 'curry_soup',
        name: 'ต้มยำกุ้งน้ำข้น',
        description: 'ต้มยำกุ้งแม่น้ำเครื่องแน่น น้ำพริกเผาข้นกลมกล่อม เปรี้ยวเผ็ดเค็มครบรส',
        price: 120.0,
        image_url: 'https://images.unsplash.com/photo-1548943487-a2e4e43b4853?auto=format&fit=crop&w=600&q=80',
        image_emoji: '🍲',
        is_available: 1,
        sort_order: 8,
      },
      {
        id: 'F009',
        category_id: 'curry_soup',
        name: 'แกงจืดเต้าหู้หมูสับสาหร่าย',
        description: 'น้ำซุปกระดูกหมูหวานธรรมชาติ เต้าหู้ไข่นุ่มๆ หมูสับปั้นก้อนและสาหร่ายวากาเมะ',
        price: 60.0,
        image_url: 'https://images.unsplash.com/photo-1547592166-23ac45744acd?auto=format&fit=crop&w=600&q=80',
        image_emoji: '🥣',
        is_available: 1,
        sort_order: 9,
      },
      {
        id: 'F010',
        category_id: 'snack',
        name: 'เกี๊ยวซ่าหมูทอดกรอบ (5 ชิ้น)',
        description: 'เกี๊ยวซ่าไส้หมูทรงเครื่องแน่น แป้งกรอบนอกฉ่ำใน เสิร์ฟพร้อมน้ำจิ้มสูตรพิเศษ',
        price: 55.0,
        image_url: 'https://images.unsplash.com/photo-1498654896293-37aacf113fd9?auto=format&fit=crop&w=600&q=80',
        image_emoji: '🥟',
        is_available: 1,
        sort_order: 10,
      },
      {
        id: 'F011',
        category_id: 'snack',
        name: 'ปีกไก่ทอดน้ำปลา',
        description: 'ปีกไก่กลางทอดกรอบ หอมน้ำปลาแท้อย่างดี กรอบนอกนุ่มในทานเพลิน',
        price: 79.0,
        image_url: 'https://images.unsplash.com/photo-1527477378408-1bc097a90422?auto=format&fit=crop&w=600&q=80',
        image_emoji: '🍗',
        is_available: 1,
        sort_order: 11,
      },
      {
        id: 'F012',
        category_id: 'drink',
        name: 'ชาไทยเย็นเข้มข้น',
        description: 'ชาไทยคัดใบชาคุณภาพ ชงเข้มหวานมันกำลังดี ท็อปด้วยนมสดหนานุ่ม',
        price: 35.0,
        image_url: 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?auto=format&fit=crop&w=600&q=80',
        image_emoji: '🧋',
        is_available: 1,
        sort_order: 12,
      },
      {
        id: 'F013',
        category_id: 'drink',
        name: 'ชามะนาวเย็น',
        description: 'ชาดำเข้มข้นผสมน้ำมะนาวแท้คั้นสด เปรี้ยวอมหวานสดชื่นดับกระหาย',
        price: 35.0,
        image_url: 'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?auto=format&fit=crop&w=600&q=80',
        image_emoji: '🍋',
        is_available: 1,
        sort_order: 13,
      },
      {
        id: 'F014',
        category_id: 'dessert',
        name: 'ข้าวเหนียวมะม่วง',
        description: 'มะม่วงน้ำดอกไม้สุกหวานฉ่ำ เสิร์ฟพร้อมข้าวเหนียวมูนกะทิหอมมัน และถั่วทองกรุบกรอบ',
        price: 85.0,
        image_url: 'https://images.unsplash.com/photo-1551024709-8f23befc6f87?auto=format&fit=crop&w=600&q=80',
        image_emoji: '🥭',
        is_available: 1,
        sort_order: 14,
      },
      {
        id: 'F015',
        category_id: 'dessert',
        name: 'บิงซูชาไทยเฉาก๊วย',
        description: 'น้ำแข็งไสเกล็ดหิมะรสชาไทย ท็อปด้วยเฉาก๊วยหนึบหนับและนมข้นหวาน',
        price: 69.0,
        image_url: 'https://images.unsplash.com/photo-1563805042-7684c019e1cb?auto=format&fit=crop&w=600&q=80',
        image_emoji: '🍧',
        is_available: 1,
        sort_order: 15,
      },
    ];

    for (const food of foods) {
      await connection.query(
        `INSERT INTO ${foodTable} (id, category_id, name, description, price, image_url, image_emoji, is_available, sort_order)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE 
            category_id = VALUES(category_id),
            name = VALUES(name),
            description = VALUES(description),
            price = VALUES(price),
            image_url = VALUES(image_url),
            image_emoji = VALUES(image_emoji),
            is_available = VALUES(is_available),
            sort_order = VALUES(sort_order)`,
        [
          food.id,
          food.category_id,
          food.name,
          food.description,
          food.price,
          food.image_url,
          food.image_emoji,
          food.is_available,
          food.sort_order,
        ]
      );
    }
    console.log(`Successfully seeded ${foods.length} food items.`);

    const [countResult] = await connection.query(`SELECT COUNT(*) as cnt FROM ${foodTable}`);
    console.log(`Total food items in ${foodTable}:`, countResult[0].cnt);

    connection.release();
    console.log('Database initialization completed successfully!');
    process.exit(0);
  } catch (err) {
    console.error('Database initialization failed:', err);
    process.exit(1);
  }
}

initDatabase();
