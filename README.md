# Online School Uniform Ordering System

A website for parents to order school uniforms and for administrators to manage products, orders, parents, and stock.

**All prices are in Rwandan francs (RWF).**

## Run the project

1. Install XAMPP and copy this project into `C:\xampp\htdocs\online-school-uniform`.
2. Open XAMPP and start **Apache** and **MySQL**.
3. Go to [phpMyAdmin](http://localhost/phpmyadmin). For a new database, import [`database/schema.sql`](./database/schema.sql), then import [`database/seed.sql`](./database/seed.sql). The all-in-one [`database/uniform_ordering.sql`](./database/uniform_ordering.sql) is also available.
4. Open the website: [http://localhost/online-school-uniform/](http://localhost/online-school-uniform/).

If your MySQL username or password is different, update [`backend/config/database.php`](./backend/config/database.php).
If you already have the earlier version of this database, back it up and run [`database/migrate_normalized_schema.sql`](./database/migrate_normalized_schema.sql) once before using the updated application. Do not re-import the seed file into an existing database.

## Sign in to both portals

Both portals use the same login page. After login, the website opens the dashboard for that account.

### Parent

1. Open [Register](http://localhost/online-school-uniform/register.html) and create a parent account.
2. Sign in at [Login](http://localhost/online-school-uniform/login.html).
3. Browse uniforms, place orders, and check their status in **My Orders**.

### Administrator

The database import creates a demo administrator account:

- **Email:** `admin@school.com`
- **Initial password:** `password`

This initial password is public in the seed SQL files. Before signing in, replace it with a private password:

1. In a terminal, generate a password hash. Replace `YOUR_PASSWORD` with the password you want to use:

   ```sh
   php -r "echo password_hash('YOUR_PASSWORD', PASSWORD_DEFAULT), PHP_EOL;"
   ```

   If `php` is not recognized in Windows, use `C:\xampp\php\php.exe` instead.

2. In phpMyAdmin, select the `uniform_ordering` database and run this query. Replace the placeholder with the generated hash:

   ```sql
   UPDATE users
   SET password_hash = 'PASTE_HASH_HERE'
   WHERE email = 'admin@school.com';
   ```

3. Sign in at [Login](http://localhost/online-school-uniform/login.html) with `admin@school.com` and the password you chose.

To switch between the portals, log out and sign in with the other account. Keep passwords private; do not add them to GitHub.

## What the website does

- Parents can browse uniforms, choose a quantity, place orders, and track them.
- Administrators can add products, change prices, manage order statuses, find parents, and view stock.
- Stock is deducted when an order is marked **Completed**. If it is moved out of Completed, the stock is returned.
- Order totals are calculated from the current product price and order quantity.

Orders are placed directly from the Uniform Catalogue; the Cart page links parents there.

## Project folders

- `pages/parent/` — parent pages
- `pages/admin/` — administrator pages
- `backend/` — PHP and database endpoints
- `backend/models/` — PDO-backed data models
- `database/` — database schema, seed, and migration files
- `assets/` — styles, JavaScript, images, and icons

The project uses a lightweight MVC structure: HTML pages are the views, PHP endpoint scripts are controllers, and `backend/models/` contains database queries. PDO connection/session/CSRF helpers are shared from `backend/config/`.

## If something does not work

- **Database error:** Make sure MySQL is running, the SQL file was imported, and `backend/config/database.php` has the right settings.
- **Access denied:** Sign in with the correct account. Parent and administrator accounts have different permissions.
- **Images missing:** Keep the `assets/images/` folder and its contents in place.

This project is intended for local coursework demonstrations. Review security settings before deploying it publicly.

## Local database defaults

- Database: `uniform_ordering`
- Host: `localhost`
- PDO user: `root`
- PDO password: empty by default in XAMPP

## Main routes

| Route | Purpose |
|---|---|
| `/index.html` | Public landing page |
| `/register.html` | Parent self-registration |
| `/login.html` | Shared login |
| `/pages/parent/uniforms.html` | Catalogue, live JSON search, and ordering |
| `/pages/parent/my-orders.html` | Parent order history |
| `/pages/admin/manage-products.html` | Product CRUD |
| `/pages/admin/manage-orders.html` | Order CRUD |
| `/pages/admin/manage-parents.html` | Parent read/update/delete |
| `/pages/admin/inventory.html` | Stock view |

## Security and API implementation

- Passwords use `password_hash()` and `password_verify()`.
- Database writes use PDO prepared statements.
- Mutating PHP endpoints require a session CSRF token from `X-CSRF-Token`.
- Session role checks restrict parent/admin endpoints.
- Dynamic text is escaped before DOM insertion and server API inputs are validated.
- Live search uses `GET backend/products/search-products.php?q=...` and returns JSON.
- Administrators can remove orders through `POST backend/orders/delete-order.php`; removing a completed order restores its stock.
- The database has four related entities: users, parents, products, and orders. Product and parent records have create/read/update/delete flows; orders can be placed, listed, updated, and removed by an administrator. User creation, lookup, email updates, and deletion are integrated with registration and parent management.
- Parent email is stored once on the user record. Order totals are derived from quantity and current product price rather than duplicated in the orders table.

## Test plan and evidence

The 19 cases are listed in [`TEST_PLAN.md`](./TEST_PLAN.md), covering successful and failing paths.

Development checks completed:

- PHP syntax checks passed for all PHP files.
- Temporary MariaDB checks passed for the normalized schema/migration, CRUD model operations, calculated order totals, and stock restoration on order completion/deletion.

These checks do not replace running the full test plan through the XAMPP website. Record those manual pass/fail results before submitting on the LMS.

## Course submission checklist

- Name the GitHub repository `BIT-Y3-G1-<REGNO>-OnlineSchoolUniform`, replacing `<REGNO>` with your registration number.
- Add `bemmy2005` as a repository collaborator in GitHub settings.
- Run all test cases and submit the pass/fail evidence with the repository URL and a short project summary on the LMS.
- Provide a 2–3 minute demo video through the LMS or present a live demo. Keep large recordings out of Git; the local screen recording is excluded by `.gitignore` and is longer than the required demo length.
