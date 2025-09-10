/*
  # Shopify Integration Tables

  1. New Tables
    - `shopify_customers`
      - `id` (uuid, primary key)
      - `shopify_customer_id` (text, unique)
      - `name` (text)
      - `email` (text)
      - `tags` (text array)
      - `created_at` (timestamp)
      - `updated_at` (timestamp)
    
    - `shopify_orders`
      - `id` (uuid, primary key)
      - `shopify_order_id` (text, unique)
      - `customer_id` (uuid, foreign key to shopify_customers)
      - `shopify_customer_id` (text)
      - `total` (decimal)
      - `currency` (text)
      - `status` (text)
      - `created_at` (timestamp)
      - `updated_at` (timestamp)
    
    - `shopify_logs`
      - `id` (uuid, primary key)
      - `event_type` (text)
      - `payload` (jsonb)
      - `processed` (boolean)
      - `error_message` (text)
      - `created_at` (timestamp)

  2. Security
    - Enable RLS on all tables
    - Add policies for authenticated access
*/

-- Create shopify_customers table
CREATE TABLE IF NOT EXISTS shopify_customers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  shopify_customer_id text UNIQUE NOT NULL,
  name text,
  email text,
  tags text[],
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create shopify_orders table
CREATE TABLE IF NOT EXISTS shopify_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  shopify_order_id text UNIQUE NOT NULL,
  customer_id uuid REFERENCES shopify_customers(id),
  shopify_customer_id text,
  total decimal(10,2),
  currency text DEFAULT 'USD',
  status text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create shopify_logs table
CREATE TABLE IF NOT EXISTS shopify_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_type text NOT NULL,
  payload jsonb NOT NULL,
  processed boolean DEFAULT false,
  error_message text,
  created_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE shopify_customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE shopify_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE shopify_logs ENABLE ROW LEVEL SECURITY;

-- Create policies for shopify_customers
CREATE POLICY "Allow authenticated read access to shopify_customers"
  ON shopify_customers
  FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Allow authenticated write access to shopify_customers"
  ON shopify_customers
  FOR ALL
  TO authenticated
  USING (true);

-- Create policies for shopify_orders
CREATE POLICY "Allow authenticated read access to shopify_orders"
  ON shopify_orders
  FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Allow authenticated write access to shopify_orders"
  ON shopify_orders
  FOR ALL
  TO authenticated
  USING (true);

-- Create policies for shopify_logs
CREATE POLICY "Allow authenticated read access to shopify_logs"
  ON shopify_logs
  FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Allow authenticated write access to shopify_logs"
  ON shopify_logs
  FOR ALL
  TO authenticated
  USING (true);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_shopify_customers_email ON shopify_customers(email);
CREATE INDEX IF NOT EXISTS idx_shopify_customers_shopify_id ON shopify_customers(shopify_customer_id);
CREATE INDEX IF NOT EXISTS idx_shopify_orders_customer_id ON shopify_orders(customer_id);
CREATE INDEX IF NOT EXISTS idx_shopify_orders_shopify_id ON shopify_orders(shopify_order_id);
CREATE INDEX IF NOT EXISTS idx_shopify_logs_event_type ON shopify_logs(event_type);
CREATE INDEX IF NOT EXISTS idx_shopify_logs_created_at ON shopify_logs(created_at);