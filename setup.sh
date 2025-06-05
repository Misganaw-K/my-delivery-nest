#!/bin/bash

# Colors
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

echo -e "${GREEN}=== Delivery App Backend Setup ===${NC}"
echo -e "This script will help you set up your delivery app backend."

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo -e "${RED}Node.js is not installed. Please install Node.js 18+ and try again.${NC}"
    exit 1
fi

# Check Node.js version
NODE_VERSION=$(node -v | cut -d 'v' -f 2 | cut -d '.' -f 1)
if [ "$NODE_VERSION" -lt 18 ]; then
    echo -e "${RED}Node.js version 18+ is required. You have version $(node -v).${NC}"
    exit 1
fi

echo -e "${GREEN}✓${NC} Node.js $(node -v) detected"

# Check if npm is installed
if ! command -v npm &> /dev/null; then
    echo -e "${RED}npm is not installed. Please install npm and try again.${NC}"
    exit 1
fi

echo -e "${GREEN}✓${NC} npm $(npm -v) detected"

# Install dependencies
echo -e "\n${YELLOW}Installing dependencies...${NC}"
npm install

# Create .env file if it doesn't exist
if [ ! -f .env ]; then
    echo -e "\n${YELLOW}Creating .env file...${NC}"
    cp .env.example .env
    echo -e "${GREEN}✓${NC} Created .env file. Please update it with your credentials."
else
    echo -e "${GREEN}✓${NC} .env file already exists"
fi

# Run deployment check
echo -e "\n${YELLOW}Running deployment check...${NC}"
npm run deployment-check

# Ask if user wants to create super admin user
echo -e "\n${YELLOW}Do you want to create a super admin user? (y/n)${NC}"
read -r create_admin
if [[ $create_admin =~ ^[Yy]$ ]]; then
    npm run create-super-admin
fi

# Ask if user wants to start the server
echo -e "\n${YELLOW}Do you want to start the development server? (y/n)${NC}"
read -r start_server
if [[ $start_server =~ ^[Yy]$ ]]; then
    echo -e "${GREEN}Starting development server...${NC}"
    npm run start:dev
else
    echo -e "\n${GREEN}Setup complete!${NC}"
    echo -e "To start the development server, run: ${YELLOW}npm run start:dev${NC}"
    echo -e "To deploy to production, run: ${YELLOW}npm run build${NC} and then ${YELLOW}npm run start:prod${NC}"
    echo -e "For more information, see the README.md file."
fi
