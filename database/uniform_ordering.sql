CREATE DATABASE IF NOT EXISTS uniform_ordering
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE uniform_ordering;

CREATE TABLE users (
  user_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(100) NOT NULL UNIQUE,
  email VARCHAR(150) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('parent', 'admin') NOT NULL DEFAULT 'parent',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE parents (
  parent_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL UNIQUE,
  full_name VARCHAR(150) NOT NULL,
  phone VARCHAR(30) NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE products (
  product_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  size VARCHAR(30) NOT NULL,
  price DECIMAL(10,2) NOT NULL,
  stock INT UNSIGNED NOT NULL DEFAULT 0,
  image VARCHAR(255) NULL
) ENGINE=InnoDB;

CREATE TABLE orders (
  order_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  parent_id INT UNSIGNED NOT NULL,
  product_id INT UNSIGNED NOT NULL,
  quantity INT UNSIGNED NOT NULL,
  status ENUM('Pending', 'Processing', 'Completed', 'Cancelled') NOT NULL DEFAULT 'Pending',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (parent_id) REFERENCES parents(parent_id),
  FOREIGN KEY (product_id) REFERENCES products(product_id)
) ENGINE=InnoDB;

INSERT INTO users (username, email, password_hash, role) VALUES
  ('admin', 'admin@school.com', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'admin');

INSERT INTO parents (user_id, full_name, phone) VALUES
  (1, 'System Administrator', '0000000000');

INSERT INTO products (name, size, price, stock, image) VALUES
  ('White School Shirt', 'Medium', 250.00, 25, 'assets/images/uniforms/white-shirt.png'),
  ('Navy Trousers', 'Medium', 480.00, 20, 'assets/images/uniforms/navy-trousers.png'),
  ('Navy Skirt', 'Medium', 450.00, 18, 'assets/images/uniforms/navy-skirt.png'),
  ('School Sweater', 'Medium', 600.00, 15, 'assets/images/uniforms/school-sweater.png'),
  ('School Tie', 'Standard', 120.00, 30, 'assets/images/uniforms/school-tie.png');