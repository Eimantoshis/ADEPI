# CHANGES

This section talks about system parts, that we decided could be written differently, with the change explanaition is also included. 

(SOME PHOTOS WERE DONE IN DEVELOPMENT STAGES AND MAY NOT BE THE SAME AS FINAL RESULT, BUT THEY STILL SHOW THE CHANGES)



## 1. Orders had no link to place(a.k.a. tables) in database, but were used in the wireframe.

![Order to Place connection in doc](db_orders_place.png)

But in the wireframe for orders, tables are used:

![Active order wireframe](active_orders.png)

So we added a connection in the database, so when creating orders, they are assigned a table and no more orders can be created while all tables are in use.

## 2. Added a way to create tables in frontend

No wireframe was created to show how tables are created, nor written anywhere in the documentation

So we created a page, where tables could be created

![Place creation page](place_create.png)

## 3. User role was determined by vague PermissionLevel int in database

In the document it talks about how user roles are lower or higher, but never explains what number is what role, just that it is lower or higher

![Permission level description](permission_level.png)

Our team changed this to less complicated enum, which would have simmilar functionality, but more intuitive.

![How user permission level is saved in our database](user_db.png)

## 4. Product variation page changes

In given document, price variation wireframe looks like this:

![Item Creation Wireframe](variation.png)

Our looks like this:

![Our item Creation Wireframe](variation2.png)

Main changes:
- Removed red “X” at the end of variation line, does not have any purpose, it appears next to created variation when added to delete it.
- Added labels “Variation” and “Price Modifier” for clarity and better UX and below them the variations with their respective price modifiers are visible.
- The “Disable” button is disabled in the product creation page, because it does not make sense to have it enabled if the product is not created yet.

Also not mentioned in the wireframes or document that if the product is disabled, the button should change the text from “Disabled” to “Enable” when in the product edit page, so this was added in the final system:


![Enable button](product_enable.png)


## 5. Order page changes

In given document, order list wireframe looks like this:

![Active order wireframe](active_orders.png)

Our looks like this:

![Our order wireframe](our_orders.png)

*"Stalas 1" and "Stalas 2" are place names which type is TABLE

Main changes:
- Timer shows when was the last time that order was "edited", as that would be more useful for staff than when the order was created.
- Added a closed order button, as given document did not show how to see closed orders for refund functionality.

Added a way to pick a PLACE in the order creation page, as in given document orders had places connected to them:

![Order edit page wireframe](order_edit.png)

but no way to pick them, or as written before, no connection in database

our order edit page PLACE selection:

![Order edit page wireframe](our_edit.png)

## 6. Added an email field to User

In given document schema:

![User field schema](userdb.png)

has no field "email", but in document users had emails and was shown as a way to login:

![Employee page](employee_page.png)

So we added that field.

## 7. SuperAdmin role changes

In given document there are owner, manager and worker homepage wireframes, but one for SuperAdmin was not created, only this:
"SuperAdmin can select any business and edit their respective information when needed"
so we had to create our own only from this description.

![Super admin page](superAdmin.png)

## 8. API contract

Added some new operations like /set-password, which were not written in api contract and some operations were removed, as they could be done in other operations, like PUT /products/{id}/status changes product status, but also PUT /products/{id} makes changes to product, including its status.



# POSITIVE ASPECTS

Document wireframes were done well, had good descriptions.

Database structure was written quite well, were some flaws, but majority of it was good.

User roles were written well: what they manage, what they can create/delete.

Product variation system was done really well, needed no changes.


# FLAWS

Majority of the flaws were talked about in "Changes" part of this file.

Document had logic flaws, was inconsistent around wireframes and later parts of the document (e.g. Discounts were talked like a code, but also talked about just applying all existing ones, no wireframe has a field, where discount code is shown or could be written).

Document was mostly catering-sided, beauty sector seemed like an afterthought.

Some UI decisions seemed not intuitive (e.g. order is saved when "back" button is pressed and other buttons only close or cancel the order).

Tips and tip managment are not thought about, tips were mentioned, but no information around them.



# EVALUATION

Given document provides a good foundation and visual examples, but lacks consistency, complete business flows and has some major flaws.

### 6/10


