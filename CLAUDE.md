# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is a **Five-in-a-Row (Gobang) AI Battle System** - a web-based platform for observing AI vs AI or human vs AI gameplay. Users can configure different LLM models for each side and watch real-time thinking processes.

## Running the Project

Start a local server to serve static files:

```bash
# Python
python3 -m http.server 8080

# Node.js
npx serve .
```

Then open `http://localhost:8080` in a browser.

## Tech Stack

- **Frontend**: Single HTML file with vanilla JavaScript (no frameworks)
- **AI Integration**: OpenAI-compatible REST API (supports MiniMax, DeepSeek, OpenAI, etc.)
- **Streaming**: Server-Sent Events (SSE) for real-time LLM response display

## Architecture

```
┌─────────────────────────────────────────┐
│              GameManager                 │
│  - board[]: 15x15 棋盘状态              │
│  - currentPlayer: black/white           │
│  - moveHistory[]: 落子记录              │
│  - gameState: started/paused/over       │
└─────────────────────────────────────────┘
          │              │              │
          ▼              ▼              ▼
    ┌──────────┐  ┌──────────┐  ┌──────────┐
    │ Renderer │  │ AIAgent  │  │LLMClient │
    │棋盘渲染   │  │决策协调   │  │API调用   │
    │棋子动画   │  │落子执行   │  │流式解析  │
    └──────────┘  └──────────┘  └──────────┘
```

## Core Functions

| Function | Purpose |
|----------|---------|
| `placePiece(row, col)` | 核心落子函数，唯一入口 |
| `runAgent()` | AI决策协调器 |
| `streamLLMWithThinking()` | 流式LLM调用 |
| `decideFromAnalysis()` | 解析LLM响应中的落子坐标 |
| `checkWin()` | 五子连珠胜负判定 |

## Game Modes

| Mode | Black | White |
|------|-------|-------|
| AI vs AI | LLM/Algorithm | LLM/Algorithm |
| Human vs AI | Player | AI |
| AI vs Human | AI | Player |
| Human vs Human | Player | Player |

## LLM Configuration

Each side (black/white) has independent configuration:
- API URL (OpenAI-compatible)
- API Key
- Model name

Supported: MiniMax, DeepSeek, OpenAI, or any OpenAI-compatible API.

## Key Implementation Notes

- The game uses `<thinking>` tags in LLM prompts to extract reasoning
- Coordinates format: `[行],[列]` (0-14 range)
- Streaming responses are parsed in real-time
- Fallback to algorithm mode when LLM fails to return valid coordinates
