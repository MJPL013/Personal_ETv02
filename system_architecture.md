# LedgerMod: System Architecture (system_architecture.md)

This document details the system architecture, database schemas, and core logical workflows for LedgerMod.

---

## 1. Database Schema (Google Sheets as Relational Database)

LedgerMod operates on a relational model using Google Sheets as its backing database. The database consists of two primary tables linked via a one-to-many relationship:

### Table 1: `Transactions_Master`
This table records the high-level, physical transactions that occur (e.g., a single swipe of a credit card or a single transfer).

| Column Name | Data Type | Description | Example |
| :--- | :--- | :--- | :--- |
| **Transaction_ID** | String (UUID) | Primary Key. Unique identifier for the master transaction. | `txn_9a8b7c6d` |
| **Date** | Date (YYYY-MM-DD) | Date the transaction took place. | `2026-05-28` |
| **Total_Amount** | Decimal | Total currency amount paid. Matches the sum of associated splits. | `150.00` |
| **Mode** | String | Payment method used (e.g., Credit Card, Cash, UPI, Bank Transfer). | `Credit Card` |
| **Global_Description** | String | General note or store name for the transaction. | `Costco Wholesale` |

### Table 2: `Transaction_Splits`
This table breaks down a master transaction into fine-grained line items. One master transaction can have one or more splits.

| Column Name | Data Type | Description | Example |
| :--- | :--- | :--- | :--- |
| **Split_ID** | String (UUID) | Primary Key. Unique identifier for the split line item. | `split_1z2y3x4w` |
| **Master_TXN_ID** | String (UUID) | Foreign Key linking to `Transactions_Master(Transaction_ID)`. | `txn_9a8b7c6d` |
| **Amount** | Decimal | The monetary value allocated to this line item split. | `50.00` |
| **Parent_Category** | String | High-level budget category (e.g., Food, Utilities, Entertainment, Personal). | `Food` |
| **Sub_Tag** | String | Granular sub-category or item name. | `Groceries` |
| **Owed_By** | JSON String / Text | Split structure detailing who owes what for this line item. | `{"Self": 25.00, "Alice": 25.00}` |

---

## 2. Core Logic Flow: "Line Item" Nested Architecture

A physical receipt/transaction is rarely homogeneous. If you buy groceries ($100) and household goods ($50) at Costco, this represents a single payment but multiple budget lines. Furthermore, you might want to split the groceries with a roommate while keeping the household goods entirely for yourself.

LedgerMod solves this via a **Nested Line Item Architecture**:

```mermaid
graph TD
    A[Transactions_Master: Total $150.00] --> B[Split 1: Groceries $100.00]
    A --> C[Split 2: Household $50.00]
    
    B --> B1["Owed_By: User (50%) & Roommate (50%)"]
    C --> C1["Owed_By: User (100%)"]
```

### The Transaction Parsing Flow:
1. **Creation:** The user enters the Master Transaction details (Date, Total Amount, Payment Mode, Description).
2. **Breakdown:** The user divides the Total Amount into one or more line items (splits). The UI enforces that the sum of line item amounts matches `Total_Amount`.
3. **Allocation per Line Item:** For each line item:
   * Assign a `Parent_Category` and `Sub_Tag`.
   * Define the payment breakdown. It can either be:
     * **100% User Owned:** Allocated fully to the user.
     * **Peer Split:** Shared among peers (e.g., equally, by exact amount, or percentage). The system parses this mapping into the `Owed_By` field.
4. **Commit:** The master record is appended to the `Transactions_Master` sheet, and each individual line item is appended as a row in the `Transaction_Splits` sheet.

---

## 3. State Management & Modular Views

The frontend application utilizes a modular, single-page state machine (or routing shell) to swap between views while maintaining global configurations (e.g., Google Sheet connection keys, peer list, categories list).

### Core Views:
1. **Log Expense View:** 
   * Form wizard to input master details.
   * Dynamic line-item creator that auto-calculates remaining unallocated balances.
   * Split selector modal per line item.
2. **Friend Ledgers View:**
   * Summarizes net outstanding balances across all splits.
   * Calculates "who owes whom" based on the `Owed_By` fields across all historical splits.
   * Provides settlement workflows to clear outstanding debts.
3. **Analytics View:**
   * Aggregates `Transaction_Splits` to show category-wise spending (filtering out amounts owed by friends to show the user's *actual* personal expense).
   * Displays trends over time using graphs and key performance metrics.
