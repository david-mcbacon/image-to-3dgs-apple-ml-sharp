#!/bin/bash
# Ultimate app instantiator
# Starts frontend via Docker Compose and backend natively

set -e  # Exit on error

# Get the directory of this script
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$SCRIPT_DIR"

# Change to project root
cd "$PROJECT_ROOT"

# Colors for output
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Cleanup function
cleanup() {
    echo ""
    echo -e "${YELLOW}=============================================="
    echo "Shutting down services..."
    echo "==============================================${NC}"
    
    # Stop docker compose
    if docker compose -f docker-compose.mac.yml ps | grep -q "Up"; then
        echo "Stopping Docker Compose services..."
        docker compose -f docker-compose.mac.yml down
    fi
    
    # Kill backend process if still running
    if [ ! -z "$BACKEND_PID" ] && kill -0 "$BACKEND_PID" 2>/dev/null; then
        echo "Stopping backend server..."
        kill "$BACKEND_PID" 2>/dev/null || true
    fi
    
    echo "Cleanup complete!"
    exit 0
}

# Set up trap to catch Ctrl+C and cleanup
trap cleanup SIGINT SIGTERM

echo -e "${BLUE}=============================================="
echo "🚀 Starting Image-to-3DGS Application"
echo "==============================================${NC}"
echo ""

# =============================================================================
# CHECK DOCKER AVAILABILITY
# =============================================================================

echo -e "${GREEN}🐳 Checking if Docker is running...${NC}"
if ! docker info >/dev/null 2>&1; then
    echo -e "${YELLOW}❌ Docker is not running or not accessible${NC}"
    echo "Please start Docker and try again."
    exit 1
fi
echo -e "${GREEN}✅ Docker is running${NC}"
echo ""

# =============================================================================
# START DOCKER COMPOSE (FRONTEND)
# =============================================================================

echo -e "${GREEN}📦 Starting frontend via Docker Compose...${NC}"
docker compose -f docker-compose.mac.yml up --build -d

# Wait a moment for docker to start
sleep 2

# Check if frontend container is running
if docker compose -f docker-compose.mac.yml ps | grep -q "Up"; then
    echo -e "${GREEN}✅ Frontend container started${NC}"
else
    echo -e "${YELLOW}⚠️  Frontend container may not be running properly${NC}"
fi

echo ""

# =============================================================================
# START BACKEND NATIVELY
# =============================================================================

echo -e "${GREEN}🐍 Starting backend natively...${NC}"
echo ""

# Run backend script in background and capture PID
"$PROJECT_ROOT/backend/run_native.sh" &
BACKEND_PID=$!

# Wait for backend to start
sleep 3

# Check if backend process is still running
if kill -0 "$BACKEND_PID" 2>/dev/null; then
    echo -e "${GREEN}✅ Backend server started (PID: $BACKEND_PID)${NC}"
else
    echo -e "${YELLOW}⚠️  Backend process may have exited${NC}"
fi

echo ""
echo -e "${BLUE}=============================================="
echo "🎉 Application is running!"
echo "==============================================${NC}"
echo ""
echo "Frontend: http://localhost:3000"
echo "Backend:  http://localhost:8000"
echo ""
echo "Press Ctrl+C to stop all services"
echo ""

# Wait for backend process to finish (or until interrupted)
wait "$BACKEND_PID" 2>/dev/null || true

# If we get here, backend exited, so cleanup
cleanup

