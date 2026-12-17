const express = require("express");
const mysql2 = require("mysql2/promise");

const app = express();
app.use(express.json());

const adminPool = mysql2.createPool({
  host: "localhost",
  user: "root",
  connectionLimit: 10,
});

const pool = mysql2.createPool({
  host: "localhost",
  user: "root",
  database: "assignment4",
  connectionLimit: 10,
});

async function createDatabase() {
  await adminPool.query("CREATE DATABASE IF NOT EXISTS assignment4");
}

async function startServer() {
  await createDatabase();

  await pool.query(`
    CREATE TABLE IF NOT EXISTS suppliers(
      SupplierID INT PRIMARY KEY AUTO_INCREMENT,
      SupplierName TEXT,
      ContactNumber TEXT
    )`);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS products(
      ProductID INT PRIMARY KEY AUTO_INCREMENT,
      ProductName TEXT,
      Price DECIMAL(10,2),
      StockQuantity INT,
      SupplierID INT,
      FOREIGN KEY (SupplierID) REFERENCES suppliers(SupplierID)
    )`);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS sales(
      SaleID INT PRIMARY KEY AUTO_INCREMENT,
      ProductID INT,
      QuantitySold INT,
      SaleDate DATE,
      FOREIGN KEY (ProductID) REFERENCES products(ProductID)
    )`);
  app.post("/supplier", async (req, res) => {
    const { SupplierName, ContactNumber } = req.body;
    await pool.query(
      "INSERT INTO suppliers (SupplierName, ContactNumber) VALUES (?,?)",
      [SupplierName, ContactNumber],
    );
    res.json("created supplier successfully");
  });

  app.get("/supplier", async (req, res) => {
    const [rows] = await pool.query("SELECT * FROM suppliers");
    res.json(rows);
  });

  app.patch("/supplier/:id", async (req, res) => {
    const { SupplierName, ContactNumber } = req.body;
    const [result] = await pool.query(
      "UPDATE suppliers SET SupplierName = ?, ContactNumber = ? WHERE SupplierID = ?",
      [SupplierName, ContactNumber, req.params.id],
    );
    if (result.affectedRows === 0)
      return res.status(404).json("Supplier Not Found");
    res.json("Updated Successfully");
  });

  app.delete("/supplier/:id", async (req, res) => {
    const [result] = await pool.query(
      "DELETE FROM suppliers WHERE SupplierID = ?",
      [req.params.id],
    );
    if (result.affectedRows === 0)
      return res.status(404).json("Supplier Not Found");
    res.json("Deleted Successfully");
  });

  app.post("/product", async (req, res) => {
    const { ProductName, Price, StockQuantity, SupplierID } = req.body;
    await pool.query(
      "INSERT INTO products (ProductName, Price, StockQuantity, SupplierID) VALUES (?,?,?,?)",
      [ProductName, Price, StockQuantity, SupplierID],
    );
    res.json("created product successfully");
  });

  app.get("/product", async (req, res) => {
    const [rows] = await pool.query("SELECT * FROM products");
    res.json(rows);
  });

  app.get("/product/:id", async (req, res) => {
    const [rows] = await pool.query(
      "SELECT * FROM products WHERE ProductID = ?",
      [req.params.id],
    );
    if (rows.length === 0) return res.status(404).json("Product Not Found");
    res.json(rows[0]);
  });

  app.patch("/product/:id", async (req, res) => {
    const { ProductName, Price, StockQuantity, SupplierID } = req.body;
    const [result] = await pool.query(
      "UPDATE products SET ProductName = ?, Price = ?, StockQuantity = ?, SupplierID = ? WHERE ProductID = ?",
      [ProductName, Price, StockQuantity, SupplierID, req.params.id],
    );
    if (result.affectedRows === 0)
      return res.status(404).json("Product Not Found");
    res.json("Updated Successfully");
  });

  app.delete("/product/:id", async (req, res) => {
    const [result] = await pool.query(
      "DELETE FROM products WHERE ProductID = ?",
      [req.params.id],
    );
    if (result.affectedRows === 0)
      return res.status(404).json("Product Not Found");
    res.json("Deleted Successfully");
  });

  app.post("/sale", async (req, res) => {
    const { ProductID, QuantitySold, SaleDate } = req.body;
    await pool.query(
      "INSERT INTO sales (ProductID, QuantitySold, SaleDate) VALUES (?,?,?)",
      [ProductID, QuantitySold, SaleDate],
    );
    res.json("Sale recorded");
  });

  app.get("/sale", async (req, res) => {
    const [rows] = await pool.query("SELECT * FROM sales");
    res.json(rows);
  });

  app.get("/sale/product/:id", async (req, res) => {
    const [rows] = await pool.query("SELECT * FROM sales WHERE ProductID = ?", [
      req.params.id,
    ]);
    res.json(rows);
  });
  app.post("/product/add-category", async (req, res) => {
    await pool.query("ALTER TABLE products ADD COLUMN Category VARCHAR(50)");
    res.json("Category added");
  });

  app.post("/product/drop-category", async (req, res) => {
    await pool.query("ALTER TABLE products DROP COLUMN Category");
    res.json("Category removed");
  });

  app.post("/supplier/contact-length", async (req, res) => {
    await pool.query("ALTER TABLE suppliers MODIFY ContactNumber VARCHAR(15)");
    res.json("ContactNumber is VARCHAR(15) now");
  });

  app.post("/product/name-not-null", async (req, res) => {
    await pool.query(
      "ALTER TABLE products MODIFY ProductName VARCHAR(100) NOT NULL",
    );
    res.json("NOT NULL added to ProductName");
  });

  app.post("/seed", async (req, res) => {
    const [sup] = await pool.query(
      "INSERT INTO suppliers (SupplierName, ContactNumber) VALUES ('FreshFoods', '01001234567')",
    );
    const sid = sup.insertId;
    await pool.query(
      "INSERT INTO products (ProductName, Price, StockQuantity, SupplierID) VALUES ('Milk', 15.00, 50, ?), ('Bread', 10.00, 30, ?), ('Eggs', 20.00, 40, ?)",
      [sid, sid, sid],
    );
    const [milk] = await pool.query(
      "SELECT ProductID FROM products WHERE ProductName = 'Milk'",
    );
    await pool.query(
      "INSERT INTO sales (ProductID, QuantitySold, SaleDate) VALUES (?, 2, '2025-05-20')",
      [milk[0].ProductID],
    );
    res.json("Seeded successfully");
  });

  app.patch("/product/price/bread", async (req, res) => {
    const [result] = await pool.query(
      "UPDATE products SET Price = 25.00 WHERE ProductName = 'Bread'",
    );
    if (result.affectedRows === 0)
      return res.status(404).json("Bread not found");
    res.json("Bread price is 25.00");
  });

  app.delete("/product/name/eggs", async (req, res) => {
    const [result] = await pool.query(
      "DELETE FROM products WHERE ProductName = 'Eggs'",
    );
    if (result.affectedRows === 0)
      return res.status(404).json("Eggs not found");
    res.json("Eggs deleted");
  });
  app.get("/report/sold-quantity", async (req, res) => {
    const [rows] = await pool.query(
      "SELECT p.ProductName, SUM(s.QuantitySold) AS TotalSold FROM products p JOIN sales s ON p.ProductID = s.ProductID GROUP BY p.ProductID, p.ProductName",
    );
    res.json(rows);
  });

  app.get("/report/max-stock", async (req, res) => {
    const [rows] = await pool.query(
      "SELECT * FROM products ORDER BY StockQuantity DESC LIMIT 1",
    );
    res.json(rows[0] || null);
  });

  app.get("/report/suppliers-f", async (req, res) => {
    const [rows] = await pool.query(
      "SELECT * FROM suppliers WHERE SupplierName LIKE 'F%'",
    );
    res.json(rows);
  });

  app.get("/report/never-sold", async (req, res) => {
    const [rows] = await pool.query(
      "SELECT * FROM products WHERE ProductID NOT IN (SELECT ProductID FROM sales WHERE ProductID IS NOT NULL)",
    );
    res.json(rows);
  });

  app.get("/report/sales-details", async (req, res) => {
    const [rows] = await pool.query(
      "SELECT p.ProductName, s.QuantitySold, s.SaleDate FROM sales s JOIN products p ON s.ProductID = p.ProductID",
    );
    res.json(rows);
  });

  app.post("/admin/create-user", async (req, res) => {
    await pool.query(
      "CREATE USER IF NOT EXISTS 'store_manager'@'localhost' IDENTIFIED BY 'Store@1234'",
    );
    await pool.query(
      "GRANT SELECT, INSERT, UPDATE ON assignment4.* TO 'store_manager'@'localhost'",
    );
    await pool.query("FLUSH PRIVILEGES");
    res.json("store_manager created");
  });

  app.post("/admin/revoke-update", async (req, res) => {
    await pool.query(
      "REVOKE UPDATE ON assignment4.* FROM 'store_manager'@'localhost'",
    );
    res.json("UPDATE revoked");
  });

  app.post("/admin/grant-delete-sales", async (req, res) => {
    await pool.query(
      "GRANT DELETE ON assignment4.sales TO 'store_manager'@'localhost'",
    );
    res.json("DELETE granted on sales");
  });

  app.listen(3000, () => {
    console.log("server is running on port 3000");
  });
}
startServer();
