USE uniform_ordering;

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
