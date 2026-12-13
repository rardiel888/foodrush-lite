PRAGMA user_version = 1;
PRAGMA application_id = 1179798577;

CREATE TABLE store (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  name TEXT NOT NULL, color TEXT NOT NULL, contact TEXT NOT NULL,
  currency TEXT NOT NULL CHECK (currency IN ('USD','DOP')),
  fee INTEGER NOT NULL CHECK (fee BETWEEN 0 AND 999999999999),
  revision INTEGER NOT NULL DEFAULT 1 CHECK (revision > 0)
) STRICT;

CREATE TABLE accounts (
  id INTEGER PRIMARY KEY,
  role TEXT NOT NULL CHECK (role IN ('customer','admin')),
  name TEXT NOT NULL, email TEXT NOT NULL UNIQUE, password_hash TEXT NOT NULL
) STRICT;
CREATE UNIQUE INDEX single_admin ON accounts(role) WHERE role = 'admin';
CREATE TABLE sessions (
  digest TEXT PRIMARY KEY,
  account_id INTEGER NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  expires INTEGER NOT NULL
) STRICT;
CREATE INDEX session_expiry ON sessions(expires);

CREATE TABLE dishes (
  id INTEGER PRIMARY KEY, name TEXT NOT NULL, description TEXT NOT NULL,
  price INTEGER NOT NULL CHECK (price BETWEEN 1 AND 999999999999),
  art TEXT NOT NULL CHECK (art IN ('burger','pizza','salad','tacos','soda','cake','bowl','fries')),
  active INTEGER NOT NULL CHECK (active IN (0,1)),
  revision INTEGER NOT NULL DEFAULT 1 CHECK (revision > 0)
) STRICT;

CREATE TABLE orders (
  id INTEGER PRIMARY KEY,
  customer_id INTEGER NOT NULL REFERENCES accounts(id),
  request_id TEXT NOT NULL, fingerprint TEXT NOT NULL,
  created INTEGER NOT NULL, address TEXT NOT NULL,
  state TEXT NOT NULL CHECK (state IN ('pending','accepted','preparing','dispatched','cancelled')),
  total INTEGER NOT NULL CHECK (total BETWEEN 1 AND 999999999999),
  fee INTEGER NOT NULL CHECK (fee >= 0 AND total > fee),
  UNIQUE (customer_id, request_id)
) STRICT;
CREATE INDEX by_customer ON orders(customer_id,id);
CREATE INDEX by_state ON orders(state,id);
CREATE TABLE items (
  order_id INTEGER NOT NULL REFERENCES orders(id),
  dish_id INTEGER NOT NULL REFERENCES dishes(id),
  name TEXT NOT NULL, price INTEGER NOT NULL CHECK (price > 0),
  quantity INTEGER NOT NULL CHECK (quantity BETWEEN 1 AND 100),
  PRIMARY KEY (order_id, dish_id)
) STRICT;
CREATE TABLE events (
  id INTEGER PRIMARY KEY,
  order_id INTEGER NOT NULL REFERENCES orders(id),
  state TEXT NOT NULL, changed INTEGER NOT NULL, actor_id INTEGER NOT NULL REFERENCES accounts(id),
  UNIQUE (order_id,state)
) STRICT;
