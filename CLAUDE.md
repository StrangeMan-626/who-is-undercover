# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

《谁是卧底》(Who Is The Undercover) is a H5 party game built with Vue 3 Composition API. Pure frontend, offline-friendly for gatherings.

## Commands

```bash
npm run dev        # Start dev server
npm run build      # Build for production
npm run preview    # Preview production build
```

## Architecture

**State Management**: Single Pinia store (`stores/game.js`) with `pinia-plugin-persistedstate` for localStorage persistence. Stores: config, wordPair, players array, currentViewIndex, gamePhase, gameResult.

**Route Flow**: Home (config) → /view/:id (sequential viewing) → /board (gameplay) → End. Routes are guarded to enforce sequence.

**Game Logic**: All core logic in `composables/useGame.js`:
- `startGame(config)` - validates config, generates roles, assigns words
- `confirmView(playerId)` - moves to next player or board
- `checkPlayer(playerId)` - handles voting logic and win conditions
- `reviewWord(playerId)` - allows players to re-check their word
- `secureRandom()` - uses `crypto.getRandomValues()` for fair randomization

**Word Bank**: `data/words.js` contains categorized word pairs. Uses localStorage to track used words and avoid repetition.

## Game Phases

| Phase | Description |
|-------|-------------|
| `config` | User selects player count, undercover count, category, whiteboard rate |
| `viewing` | Players take turns viewing their words (sequential via route guards) |
| `playing` | Main game board - vote to eliminate, review own word |
| `ended` | Game over with result |

## Key Rules from PRD

- **Whiteboard role**: No word, counts from civilian quota, max 1 per game, disabled for <5 players
- **Win conditions**: All undercover eliminated = civilians win; undercover ≥ civilians = undercover win
- **Word selection**: Pool filtered by category, excludes used IDs from localStorage (max 50 history)
