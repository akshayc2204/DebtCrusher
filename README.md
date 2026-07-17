# 💰 DebtCrusher

**DebtCrusher** is a modern, interactive web application designed to help individuals calculate, simulate, and optimize their debt payoff strategies. By analyzing loan details, users can compare mathematically optimal vs. psychologically rewarding repayment paths and run simulations with extra monthly contributions.

---

## 🌟 Key Features

*   **📊 Interactive Dashboard:** A central space to view key metrics, add new loans (specifying current balance, interest rate, and minimum payment), and see an overview of your total debt status.
*   **⚡ Strategy Compare (Avalanche vs. Snowball):**
    *   **Debt Avalanche:** Focuses on paying off loans with the highest interest rates first to minimize total interest paid (mathematically optimal).
    *   **Debt Snowball:** Focuses on paying off the smallest balances first to build momentum and achieve quick wins (psychologically motivating).
    *   *Includes side-by-side metric comparison and interactive trajectory line charts.*
*   **🔮 What-If Simulator:** A slide-based simulation tool that demonstrates exactly how much time and money (interest) you can save by contributing an extra amount toward your monthly payoff.
*   **📈 Payoff Trajectory & Schedules:** Visual representations of your repayment path using responsive area charts and month-by-month payment schedules showing remaining principal, interest, and payments.
*   **🔒 Secure User Accounts:** Integrated user authentication (sign-up, login, profile management) backed by Directus.

---

## 🛠️ Technology Stack

### Frontend
*   **Core:** [React 19](https://react.dev/) & [Vite](https://vite.dev/)
*   **Styling:** [Tailwind CSS v4](https://tailwindcss.com/)
*   **Navigation:** [React Router Dom v7](https://reactrouter.com/)
*   **Charts:** [Recharts](https://recharts.org/) (for interactive payoff curves and area charts)
*   **Icons:** [Lucide React](https://lucide.dev/)

### Backend
*   **Engine:** [Directus CMS v11](https://directus.io/) (Headless CMS & API layer)
*   **Database:** SQLite 3 (`data.db`)
*   **Environment:** Node.js

---

## 📂 Project Structure

```text
DebtCrusher/
├── debt_crusher_backend/      # Directus Headless CMS backend
│   ├── extensions/            # Custom Directus extensions
│   ├── uploads/               # User-uploaded files and media assets
│   ├── .env.example           # Example environment file
│   ├── data.db                # SQLite database storing schemas & data
│   └── package.json           # Backend dependencies and scripts
│
├── debt_crusher_frontend/     # React single page application (Vite)
│   ├── public/                # Static assets
│   ├── src/
│   │   ├── api/               # API clients and endpoints
│   │   ├── components/        # Reusable UI components (Forms, Cards, Lists)
│   │   ├── context/           # React authentication contexts
│   │   ├── hooks/             # Custom React hooks (e.g. useAuth)
│   │   ├── lib/               # Utility scripts & payoff calculator logic
│   │   ├── pages/             # App page views (Dashboard, Compare, Simulator, etc.)
│   │   ├── App.jsx            # Main app router & layout setup
│   │   └── main.jsx           # App entry point
│   ├── vite.config.js         # Vite configuration (includes backend proxy)
│   └── package.json           # Frontend dependencies & start scripts
│
└── README.md                  # Project documentation (this file)
```

---

## 🚀 Setup & Installation

Follow these steps to run both the backend and frontend locally:

### 1. Prerequisites
Ensure you have [Node.js](https://nodejs.org/) installed (v18+ recommended) along with `npm`.

### 2. Backend Setup
1.  Navigate to the backend directory:
    ```bash
    cd debt_crusher_backend
    ```
2.  Install dependencies:
    ```bash
    npm install
    ```
3.  Create your local environment file:
    ```bash
    copy .env.example .env
    ```
    *(For macOS/Linux, use `cp .env.example .env`)*
4.  Launch the Directus server:
    ```bash
    npx directus start
    ```
    *The Directus API will start on **`http://localhost:8057`**.*

### 3. Frontend Setup
1.  Navigate to the frontend directory:
    ```bash
    cd ../debt_crusher_frontend
    ```
2.  Install dependencies:
    ```bash
    npm install
    ```
3.  Start the development server:
    ```bash
    npm run dev
    ```
    *The frontend will run locally, and all API requests to `/directus` will be proxied to the backend automatically.*

---

## 📊 Repayment Methodology

DebtCrusher runs calculations dynamically based on two strategies:
1.  **Avalanche (Recommended for math-optimal savings):** Sorts loans descending by interest rate. Any extra payment is added to the loan with the highest rate.
2.  **Snowball (Recommended for psychological momentum):** Sorts loans ascending by total balance. Extra payments are funneled to the smallest outstanding loan first.

The calculator determines monthly payment splits, interest accrued, principal reduced, and tracks remaining balances until all loans hit `$0`.
