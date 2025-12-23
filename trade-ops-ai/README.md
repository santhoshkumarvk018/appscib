# Trade Ops AI

## Prerequisites

1.  **Python 3.10 - 3.12** (Recommended)
    *   *Note*: You are currently using Python 3.14, which is very new and causes installation issues with some libraries (like Pydantic) because pre-compiled packages aren't available yet. Downgrading to Python 3.12 is highly recommended.
2.  **Node.js (LTS)**
    *   Required for the frontend. Download from [nodejs.org](https://nodejs.org/).

## Setup & Run

### 1. Backend

1.  Navigate to the backend:
    ```bash
    cd backend
    ```
2.  Create a `.env` file (if not exists) and add your API Key:
    ```
    GEMINI_API_KEY=your_key_here
    ```
3.  Install dependencies:
    ```bash
    py -m pip install -r requirements.txt
    ```
    *(If this fails on Python 3.14, you may need to install Rust or switch to Python 3.12)*

4.  Run the server:
    ```bash
    py main.py
    ```
    The API will run at `http://localhost:8000`.

### 2. Frontend

1.  Navigate to the frontend:
    ```bash
    cd frontend
    ```
2.  Install dependencies:
    ```bash
    npm install
    ```
3.  Run the development server:
    ```bash
    npm run dev
    ```
    The app will open at `http://localhost:5173`.