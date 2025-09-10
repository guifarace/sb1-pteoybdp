/*
  # Create children table

  1. New Tables
    - `children`
      - `id` (uuid, primary key)
      - `pseudo_id` (text, unique identifier for child)
      - `gender` (text, child's gender)
      - `birth_date` (date, child's birth date)
      - `clothing_size` (text, clothing size)
      - `shoe_size` (text, shoe size)
      - `created_at` (timestamp)
      - `updated_at` (timestamp)

  2. Security
    - Enable RLS on `children` table
    - Add policy for authenticated users to read children data
*/

CREATE TABLE IF NOT EXISTS children (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pseudo_id text UNIQUE NOT NULL,
  gender text NOT NULL,
  birth_date date NOT NULL,
  clothing_size text NOT NULL,
  shoe_size text NOT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE children ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow authenticated read access"
  ON children
  FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Allow public read access"
  ON children
  FOR SELECT
  TO anon
  USING (true);