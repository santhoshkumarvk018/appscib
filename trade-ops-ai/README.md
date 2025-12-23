Trade Opportunities API

A FastAPI service that generates AI-powered market analysis reports for specific sectors in India using Google Gemini and real-time web search.

Features

FastAPI Backend: Async architecture with proper error handling.

AI Integration: Uses Google Gemini Pro to synthesize insights.

Live Data: Fetches real-time search results via DuckDuckGo.

Security: Bearer Token Authentication.

Rate Limiting: Protects the API from abuse (5 requests/minute).

Output: Returns ready-to-save Markdown (.md) reports.

Setup Instructions

1. Prerequisites

Python 3.9+

A Google Gemini API Key (Get it from Google AI Studio)

2. Installation

Clone the repository and install dependencies:

pip install -r requirements.txt


3. Environment Setup

Set your Gemini API key as an environment variable.

Linux/Mac:

export GEMINI_API_KEY="your_actual_api_key_here"


Windows (cmd):

set GEMINI_API_KEY=your_actual_api_key_here


4. Running the Server

Start the application using Uvicorn:

uvicorn main:app --reload


The server will start at http://127.0.0.1:8000.

API Usage

Authentication

The API uses a simplified Bearer token system.

Get a Token: POST /login (No body required) to see available demo tokens.
Default tokens: demo-token-123, guest-token-456.

Authorize:
Add the header Authorization: Bearer demo-token-123 to your requests.

Endpoints

GET /analyze/{sector}

Generates the market report.

Request:

GET /analyze/pharmaceuticals HTTP/1.1
Host: 127.0.0.1:8000
Authorization: Bearer demo-token-123


Response:
A formatted Markdown string containing Executive Summary, Trends, Opportunities, etc.

Architecture Decisions

DuckDuckGo Search: Chosen for data collection as it does not require a paid API key, making the project easier to evaluate without complex setups.

SlowAPI: Used for rate limiting as it integrates natively with FastAPI and provides simple decorator-based limits.

In-Memory Auth: A static dictionary simulates a database for the assignment's "clean separation" and "session management" requirements without the overhead of a real SQL/NoSQL setup.