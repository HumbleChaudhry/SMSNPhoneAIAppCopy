#!/bin/bash

# Script to deploy SQL migrations to production database
# Usage: ./deploy-migrations.sh

# Set colors for output
GREEN='\033[0;32m'
RED='\033[0;31m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${BLUE}Starting migration deployment...${NC}"

# Check if supabase CLI is installed
if ! command -v supabase &> /dev/null; then
    echo -e "${RED}Error: Supabase CLI is not installed.${NC}"
    echo "Please install it using: npm install -g supabase"
    exit 1
fi

# Connect to production DB
echo -e "${BLUE}Connecting to production database...${NC}"

# Apply migrations
echo -e "${BLUE}Applying migrations...${NC}"
# Use the appropriate method for your setup:
# 1. If using Supabase CLI directly:
supabase db push

# 2. If manually connecting to the database, uncomment this:
# cat supabase/migrations/*.sql | psql $DATABASE_URL

echo -e "${GREEN}Migrations deployed successfully!${NC}"
echo -e "${BLUE}Don't forget to update your local database as well with 'supabase db pull'${NC}" 