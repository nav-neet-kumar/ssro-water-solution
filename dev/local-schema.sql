-- LOCAL DEV ONLY. Mirrors the tables your live D1 database already has, so `npm run dev` works.
-- Do not run this against the live database.
CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT);
CREATE TABLE IF NOT EXISTS sections (id INTEGER PRIMARY KEY AUTOINCREMENT, slug TEXT, title TEXT, description TEXT, image_url TEXT, button_text TEXT, button_url TEXT, sort_order INTEGER DEFAULT 0, enabled INTEGER DEFAULT 1);
CREATE TABLE IF NOT EXISTS services (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT, description TEXT, image_url TEXT, button_text TEXT, button_url TEXT, sort_order INTEGER DEFAULT 0, enabled INTEGER DEFAULT 1);
CREATE TABLE IF NOT EXISTS products (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT, description TEXT, price INTEGER DEFAULT 0, price_display TEXT, image_url TEXT, sort_order INTEGER DEFAULT 0, enabled INTEGER DEFAULT 1);
CREATE TABLE IF NOT EXISTS amc_plans (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT, duration TEXT, price INTEGER DEFAULT 0, description TEXT, features TEXT, sort_order INTEGER DEFAULT 0, enabled INTEGER DEFAULT 1);
CREATE TABLE IF NOT EXISTS images (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT, url TEXT, alt_text TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS enquiries (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT, phone TEXT, email TEXT, location TEXT, service TEXT, message TEXT, status TEXT DEFAULT 'New', created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS carousel_slides (id INTEGER PRIMARY KEY AUTOINCREMENT, image_url TEXT, title TEXT, description TEXT, button_text TEXT, button_url TEXT, sort_order INTEGER DEFAULT 0, enabled INTEGER DEFAULT 1);
CREATE TABLE IF NOT EXISTS updates (id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT, excerpt TEXT, body TEXT, image_url TEXT, button_text TEXT, button_url TEXT, published_at TEXT, sort_order INTEGER DEFAULT 0, enabled INTEGER DEFAULT 1);

INSERT OR IGNORE INTO settings(key,value) VALUES ('phone','+91 99114 95902'),('email','ssrowaterssolution@webline.cloud'),('address','Delhi NCR'),('notification_enabled','0');
INSERT INTO services(name,description,button_text,button_url,sort_order) VALUES
 ('RO Repair','Leak, low flow, bad taste or no water? We diagnose and fix it at your doorstep.','Book repair','/contact.html',10),
 ('RO Installation','New or pre-owned purifier installed with proper fittings, drain and leak checks.','Book installation','/installation.html',20),
 ('RO Service & Filters','Filter, membrane and UV lamp replacement with genuine parts.','Book service','/contact.html',30);
INSERT INTO products(name,description,price,price_display,sort_order) VALUES ('RO Membrane','75 GPD RO membrane',1250,'₹1,250',10),('Sediment Filter','Pre-filter cartridge',150,'₹150',20);
INSERT INTO amc_plans(name,duration,price,description,features,sort_order) VALUES ('Basic','1 Year',1500,'Regular servicing','["2 services","Free visits"]',10),('Standard','1 Year',2500,'Servicing + filters','["3 services","Filters included"]',20);
