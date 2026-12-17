# MiniERP

![MiniERP dashboard: the patient table filtered by a name search and the Inquiry and Onboarding statuses, with coloured status pills and pagination controls](docs/screenshots/dashboard.png)

## Installation

1. `gh repo clone aflashyrhetoric/miniERP`
2. `cd miniERP`
3. `composer run dev`
4. Localhost will run on `localhost:8000` (if port is available)

## Database initialization

1. Run database migrations with `php artisan migrate`
2. Seed database with fake data with `php artisan db:seed`

## Overview

- Primary Stack: Laravel + React
- Secondary Tooling:
  - shadcn
  - tailwindcss
- Patterns:
  - REST
  - "Actions" Pattern (like Single-Purpose Services Pattern)

## Features

### Basics

- Basic web application layout
- CRUD for Patients
- CRUD for Addresses
- Rudimentary logging on patient view + patient update

### General Goals

#### Base Goals

- [x] Add base application chrome (sidebar, navbar, base)
- [x] Initial plumbing/routing
- [x] Initial data modeling
  - [x] Patient
  - [x] Address
  - [x] Relationship (many-to-many, for now)
- [x] Make temporary tradeoffs for easier initial development pre-launch (disable Email Verification)
- Patient CRUD
  - [x] Data table with sorts & filters
    - [ ] Filter by primary provider interaction frequency, by timestamps, other fields
  - [x] Edit page 
    - [x] Form - validation + informative error messages
  - [x] Pagination for performance
  - [x] Param-based search & sorts for copyability
  - [x] Filter by status
- [x] Rudimentary audit-logging

#### Reach Goals

- [-] Provider roles & role-based authorization
    - Started, some scaffolding in place
- [ ] Production-ready validation for patient + address fields 
- [ ] General UX Improvements
  - [ ] Denser space utilization
  - [ ] In-place editing of patients
- [ ] Batch edits
- [ ] Improved data loading with react-query or similar
 
#### Out-of-scope / If there's time
- [ ] 3rd party async Address validation (mapbox / smartystreets / etc)
- [ ] Persistent "views" (sets of sorts & filters) per provider
- [ ] Brand compliance design pass (#ED762E extracted from finnihealth.com)
- [ ] Responsiveness design pass
