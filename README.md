# RACCO Attendance Management Portal

Rotaract Club of Colombo Odyssey · District 3220

## Setup

1. Run `supabase/schema.sql` in Supabase SQL Editor
2. Create a storage bucket named `minutes` (public)
3. Create your first Auth user and promote to admin in `profiles` table
4. `cd frontend`
5. `copy .env.example .env` and fill in your Supabase URL + anon key
6. `npm install`
7. `npm run dev`

## Stack

React + Vite · Supabase (PostgreSQL + Auth + Storage) · Bootstrap 5 · Chart.js