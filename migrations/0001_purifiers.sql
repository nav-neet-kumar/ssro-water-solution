-- Water purifier catalogue (Oxy Vera brochure, Nov 2026).
-- Safe to run more than once: table is created only if missing, rows are upserted by slug.
-- Existing tables (settings, services, products, amc_plans, enquiries, ...) are NOT touched.

CREATE TABLE IF NOT EXISTS purifiers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  tagline TEXT DEFAULT 'Fully-Automatic',
  technology TEXT DEFAULT '',
  highlight TEXT DEFAULT '',
  price INTEGER DEFAULT 0,
  flow_rate TEXT DEFAULT '',
  tank_capacity TEXT DEFAULT '',
  installation TEXT DEFAULT '',
  dimensions TEXT DEFAULT '',
  power TEXT DEFAULT '',
  weight TEXT DEFAULT '',
  stages TEXT DEFAULT '',
  colours TEXT DEFAULT '',
  description TEXT DEFAULT '',
  features TEXT DEFAULT '',
  image_url TEXT DEFAULT '',
  badge TEXT DEFAULT '',
  featured INTEGER DEFAULT 0,
  sort_order INTEGER DEFAULT 0,
  enabled INTEGER DEFAULT 1,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO purifiers (slug,name,tagline,technology,highlight,price,flow_rate,tank_capacity,installation,dimensions,power,weight,stages,colours,description,features,image_url,badge,featured,sort_order,enabled) VALUES
('oxy-genius','Oxy Genius','Fully-Automatic','RO + UF + TDS + Anti Scaling + Copper Zinc Alkaline','Maintains 7-9 pH',17499,'12-15 LPH','12 Ltrs.','Wall Mount','559 (H) x 266 (B) x 407 (L) mm','30W (in use)','12.5Kg (with full tank)','11 Stages','Black & White','Our flagship 11-stage purifier with a smart LED display, fast 12-15 LPH flow and a Copper Zinc Alkaline cartridge that maintains water at 7-9 pH.','Smart LED display
RO + UF + TDS control
Anti scaling protection
Copper Zinc Alkaline cartridge
Maintains 7-9 pH','/img/products/oxy-genius.webp','Flagship',1,10,1),
('oxy-mirage','Oxy Mirage','Fully-Automatic','RO + UF + TDS + Anti Scaling + Copper Zinc Alkaline','Maintains 7-9 pH',11800,'10-12 LPH','12 Ltrs.','Wall Mount','559 (H) x 235 (B) x 400 (L) mm','30W (in use)','12.5Kg (with full tank)','11 Stages','Black & White','A sleek black purifier with a copper-finish Next Gen LED panel. 11-stage purification with Copper Zinc Alkaline to keep minerals in your water.','Next Gen LED panel
RO + UF + TDS control
Anti scaling protection
Copper Zinc Alkaline cartridge
Maintains 7-9 pH','/img/products/oxy-mirage.webp','Next Gen LED',1,20,1),
('oxy-arban','Oxy Arban','Fully-Automatic','RO + UF + TDS + Anti Scaling + Copper Zinc Alkaline','Maintains 7-9 pH',14499,'12-15 LPH','12 Ltrs.','Wall Mount','480 (H) x 266 (B) x 380 (L) mm','30W (in use)','12 Kg (with full tank)','11 Stages','Black & White','A modern, compact black purifier with fast 12-15 LPH flow and 11 stages of purification including Copper Zinc Alkaline (7-9 pH).','Compact modern design
RO + UF + TDS control
Anti scaling protection
Copper Zinc Alkaline cartridge
Maintains 7-9 pH','/img/products/oxy-arban.webp','12-15 LPH flow',1,30,1),
('oxy-altis','Oxy Altis','Fully-Automatic','RO + UV + UF + TDS + Anti Scaling + Copper Alkaline','',10800,'10-12 LPH','12 Ltrs.','Wall Mount','520 (H) x 223 (B) x 388 (L) mm','30W (in use)','12 Kg (with full tank)','10 Stages','Black & White','Copper-themed design with Active Copper technology. RO + UV + UF purification with a Copper Alkaline cartridge across 10 stages.','Active Copper technology
RO + UV + UF + TDS
Anti scaling protection
Copper Alkaline cartridge','/img/products/oxy-altis.webp','Active Copper',1,40,1),
('oxy-diamond','Oxy Diamond','Fully-Automatic','RO + UV + UF + TDS + Anti Scaling + Copper Alkaline','',10499,'10-12 LPH','13 Ltrs.','Wall Mount','456 (H) x 276 (B) x 574 (L) mm','30W (in use)','12.5Kg (with full tank)','10 Stages','Black & White','Elegant white body with blue accents and stage indicators. 13-litre tank with RO + UV + UF and Zinc Copper Alkaline cartridge.','Stage indicator lights (RO, UV, UF, CU, ALK)
Larger 13 litre tank
Anti scaling protection
Copper Alkaline cartridge','/img/products/oxy-diamond.webp','13 L tank',1,50,1),
('oxy-swift','Oxy Swift','Fully-Automatic','RO + UV + UF + TDS + Anti Scaling + Mineral Cartridge','',9499,'10-12 LPH','15 Ltrs.','Wall Mount','456 (H) x 276 (B) x 574 (L) mm','30W (in use)','12.5Kg (with full tank)','9 Stages','Black & White','See-through top that shows the RO and UV stages, with the largest 15 litre tank in the wall-mount range and a Mineral Cartridge.','See-through top
Largest 15 litre tank
RO + UV + UF + TDS
Anti scaling protection
Mineral cartridge','/img/products/oxy-swift.webp','15 L tank',1,60,1),
('oxy-alfa','Oxy Alfa','Fully-Automatic','RO + UV + UF + TDS + Anti Scaling + Copper Alkaline','',10800,'12-15 LPH','12 Ltrs.','Wall Mount','456 (H) x 276 (B) x 574 (L) mm','30W (in use)','12.5Kg (with full tank)','10 Stages','Black & White','Transparent top with a copper swirl design. 12-15 LPH flow with RO + UV + UF and Copper Alkaline across 10 stages.','See-through top
12-15 LPH flow
RO + UV + UF + TDS
Anti scaling protection
Copper Alkaline cartridge','/img/products/oxy-alfa.webp','See-through',0,70,1),
('oxy-grand','Oxy Grand','Fully-Automatic','RO + UV + UF + TDS + Anti Scaling + Mineral Cartridge','',9499,'10-12 LPH','12 Ltrs.','Wall Mount','530 (H) x 230 (B) x 380 (L) mm','30W (in use)','12.5Kg (with full tank)','9 Stages','Black & White','Transparent top showing carbon, sediment and RO stages. A dependable 9-stage purifier with Mineral Cartridge at our entry price.','See-through top
RO + UV + UF + TDS
Anti scaling protection
Mineral cartridge','/img/products/oxy-grand.webp','Entry price',0,80,1),
('under-sink-ro','Under Sink RO','Fully-Automatic','RO + UF + TDS + Anti Scaling + Copper Zinc Alkaline','Maintains 7-9 pH',15499,'10-12 LPH','12 Ltrs.','Counter Top','559 (H) x 266 (B) x 555 (L) mm','30W (in use)','12.5Kg (with full tank)','11 Stages','','Space-saving purifier with a separate storage tank. 11-stage purification with Copper Zinc Alkaline that maintains 7-9 pH.','Separate storage tank
RO + UF + TDS control
Anti scaling protection
Copper Zinc Alkaline cartridge
Maintains 7-9 pH','/img/products/under-sink-ro.webp','Counter-top',0,90,1)
ON CONFLICT(slug) DO UPDATE SET
  name=excluded.name, tagline=excluded.tagline, technology=excluded.technology, highlight=excluded.highlight,
  price=excluded.price, flow_rate=excluded.flow_rate, tank_capacity=excluded.tank_capacity, installation=excluded.installation,
  dimensions=excluded.dimensions, power=excluded.power, weight=excluded.weight, stages=excluded.stages, colours=excluded.colours,
  description=excluded.description, features=excluded.features, image_url=excluded.image_url, badge=excluded.badge,
  featured=excluded.featured, sort_order=excluded.sort_order;

-- Keep an existing WhatsApp number if one was already saved; otherwise use the business number.
INSERT OR IGNORE INTO settings (key, value) VALUES ('whatsapp', '919911495902');
