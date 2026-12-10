USE uniform_ordering;

ALTER TABLE parents
  DROP COLUMN email;

ALTER TABLE orders
  DROP COLUMN total;
