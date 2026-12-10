# Test Plan

| ID | Area | Test case | Steps | Expected result |
|---|---|---|---|---|
| 1 | Registration | Valid parent registration | Submit unique name, username, email, phone, password | Account and parent profile are created |
| 2 | Registration | Duplicate email | Register twice with the same email | Request fails with an existing-account message |
| 3 | Registration | Invalid email | Submit an invalid email format | Request is rejected |
| 4 | Login | Valid credentials | Log in with registered parent credentials | Redirect to parent dashboard |
| 5 | Login | Wrong password | Submit a valid email and incorrect password | HTTP 401 and invalid credentials message |
| 6 | Security | Missing CSRF token | POST a mutation without X-CSRF-Token | HTTP 403 CSRF error |
| 7 | Product CRUD | Add product | Complete the admin product form | Product is inserted and appears in the table |
| 8 | Product CRUD | Edit product | Change name, price, or stock | Product is updated and existing order totals reflect the current product price |
| 9 | Product CRUD | Delete product with history | Remove a product that has orders | Request is rejected |
| 10 | Live search | Search by name/size | Type a name or size in the catalogue search | Matching JSON products appear after the debounce |
| 11 | Order | Place valid order | Select stock and quantity | Pending order is created |
| 12 | Order | Excess quantity | Request quantity above available stock | Request is rejected and stock unchanged |
| 13 | Order status | Complete order | Change pending order to Completed | Stock is deducted once |
| 14 | Order status | Reopen completed order | Change Completed to Processing | Stock is restored |
| 15 | Parent CRUD | Update parent | Edit name, phone, or email | Parent and linked user email are updated |
| 16 | Parent CRUD | Delete parent with orders | Remove a parent who has order history | Request is rejected |
| 17 | Access control | Parent calls admin endpoint | Log in as parent and call an admin endpoint | HTTP 403 |
| 18 | Session | Logout | Click logout | Session destroyed and login page shown |
| 19 | Order CRUD | Delete order | Remove a pending order, then a completed order | Order is removed; completed-order stock is restored |
