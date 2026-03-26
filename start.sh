#!/bin/bash
PORT=3001 pnpm --filter @workspace/api-server dev &
PORT=5000 API_PORT=3001 pnpm --filter @workspace/signal-analyzer dev
