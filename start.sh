#!/bin/bash

# VbuildU Production Startup Script
echo "🚀 Starting VbuildU in production mode..."

# Ensure database directory exists
mkdir -p /opt/render/project/src/

# Set production environment
export NODE_ENV=production

# Start the server
node server.js
