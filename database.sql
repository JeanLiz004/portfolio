CREATE DATABASE IF NOT EXISTS developer_portfolio
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE developer_portfolio;

CREATE TABLE IF NOT EXISTS projects (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(120) NOT NULL,
  description TEXT NOT NULL,
  tech_stack VARCHAR(255) NOT NULL,
  project_url VARCHAR(500) NULL,
  github_url VARCHAR(500) NULL,
  image_path VARCHAR(500) NULL,
  featured TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO projects (title, description, tech_stack, project_url, github_url, featured)
VALUES
('Northlight Shop', 'A full-stack ecommerce experience with product browsing, cart, checkout, order tracking, and inventory management.', 'Node.js,Express,Handlebars,MySQL,PayPal', 'https://your-live-demo.example', 'https://github.com/yourusername/northlight-shop', 1),
('DealMode Marketplace', 'A marketplace concept for listings, offers, and user accounts, designed around practical buying and selling workflows.', 'Node.js,Express,Handlebars,MySQL', NULL, 'https://github.com/yourusername/dealmode', 1),
('Payroll Management', 'A payroll application concept with employee records, spreadsheet import, and overtime calculations.', 'Node.js,MySQL,JavaScript', NULL, 'https://github.com/yourusername/payroll', 0);
