FROM python:3.10-slim

WORKDIR /src

# Install system dependencies
RUN apt-get update && apt-get install -y \
    build-essential \
    git \
    && rm -rf /var/lib/apt/lists/*

# Use build arg for the API token
ARG REPLICATE_API_TOKEN
ENV REPLICATE_API_TOKEN=$REPLICATE_API_TOKEN

# Copy requirements first to leverage Docker cache
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy all other files including model directory
COPY . .

# Expose the port
EXPOSE 5000

CMD ["python", "-m", "cog.server.http"] 