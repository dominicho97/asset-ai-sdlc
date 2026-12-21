# Accountable product specification

## Problem

A small business keeps track of its customers and sales in spreadsheets, inboxes and people's heads. Nobody can see at a glance which companies we deal with, who our contacts are, what's in the sales pipeline, what happened last with a customer or what needs doing next.

## Product and scope

Accountable is a shared web CRM for a small business-to-business sales team. Everyone signs in with an email and password and works in the same workspace. The daily workflow is to review follow-ups, log interactions, maintain contacts and deals, advance sales, and review results. The application is intended for course and demo use with fictional data. It needs an internet connection to reach Supabase.

This specification defines the current product baseline. [TECH_STACK.md](TECH_STACK.md) documents the stack, the [brand guidelines](../.agents/skills/brand/SKILL.md) define appearance and tone, and [STATUS.md](STATUS.md) records setup and verification.

The five workspace sections are Dashboard, Organizations, Contacts, Deals, and Pipeline. They share persistent records, searchable and sortable tables, contact status filters, activities and follow-ups, and automatic deal stage history. The dashboard summarizes sales and daily work. The top bar searches organizations, contacts and deals and has a user menu for theme and sign-out. Records and activities show who added them. A new database starts with sample data.

Outside the current scope are self-service sign-up, role-based permissions, Google sign-in, magic links, password reset, migration of the old local SQLite data, ERP, phone layouts, AI, email/calendar/phone integrations, currencies other than USD, reports outside the dashboard, tags, custom fields, editable pipeline stages, and import/export.

## Product area index

| Area | Covers |
| --- | --- |
| [Workspace and visual design](specs/workspace.md) | Navigation, theme, brand, accessibility and feedback |
| [Sign-in and accounts](specs/auth.md) | Sign-in, sign-out, shared access and API authentication |
| [Shared record behavior](specs/records.md) | Tables, workspace search, attribution, validation, detail pages, deletion and shared CRUD API |
| [Organizations](specs/organizations.md) | Organization fields and routes |
| [Contacts](specs/contacts.md) | Contact fields, routes and status filters |
| [Deals](specs/deals.md) | Deal fields, stage rules, history, money and lifecycle |
| [Activities and follow-ups](specs/activities.md) | Notes, calls, emails, timelines and follow-up actions |
| [Pipeline](specs/pipeline.md) | Board layout, ordering, moves and keyboard alternatives |
| [Dashboard](specs/dashboard.md) | Metrics, charts, follow-ups and recent activity |
| [Application operation and release](specs/operations.md) | Stack, API conventions, persistence, setup, sample data and release verification |
