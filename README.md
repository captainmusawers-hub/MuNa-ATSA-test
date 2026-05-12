<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>

# MuNa — Air Traffic Skills Assessment (ATSA) Trainer

A professional-grade training application designed to prepare candidates for the ATSA exam used in air traffic controller selection. MuNa provides adaptive, simulation-based practice across cognitive, spatial, and behavioral competency domains — with an AI-powered performance coach.

## Features

- **7 Training Modules** covering difference calculation, variable assignment, spatial reasoning, ATC collision simulation, logical reasoning, personality inventory, and reading comprehension
- **4 Difficulty Tiers** (Tier 0 – Tier 3) with adaptive challenge scaling
- **Full Simulation Mode** — a timed exam replica spanning all modules
- **AI Performance Coach** — powered by Gemini, analyzes your strengths and weaknesses after each session
- **Analytics Dashboard** — tracks attempts, scores, pass rates, and improvement trends
- **Multi-language Support** — built-in i18n system
- **Offline-capable** — progress saved locally via localStorage

## Modules

| ID | Name | Domain |
|----|------|--------|
| A1 | Difference Calculation | Cognitive / Math |
| A2 | Variable Assignments | Cognitive / Logic |
| A3 | Spatial Relationships | Spatial Awareness |
| A4 | ATC Collision Simulation | Applied ATC |
| B5 | Logical Reasoning | Cognitive |
| B6 | Personality Inventory | Behavioral |
| B7 | Reading Comprehension | Verbal |

## Getting Started

**Prerequisites:** Node.js 18+

1. Clone the repository:
   ```bash
   git clone <repo-url>
   cd muna
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Configure environment variables:
   ```bash
   cp .env.example .env.local
   # Add your GEMINI_API_KEY to .env.local
   ```

4. Run the development server:
   ```bash
   npm run dev
   ```

The app will be available at `http://localhost:3000`.

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start development server |
| `npm run build` | Production build |
| `npm run preview` | Preview production build |
| `npm run lint` | TypeScript type-check |

## Tech Stack

- **React 19** + **TypeScript**
- **Vite 6** — build tooling
- **Tailwind CSS v4** — styling
- **Three.js / @react-three/fiber** — 3D airplane visualization
- **Framer Motion** — animations
- **Google Gemini API** (`@google/genai`) — AI coaching

## Environment Variables

| Variable | Description |
|----------|-------------|
| `GEMINI_API_KEY` | Google Gemini API key for the AI coach feature |
| `APP_URL` | Hosted URL (used for OAuth callbacks and self-referential links) |

## License

MIT
