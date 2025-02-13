FROM python:3.10-slim

WORKDIR /src

# Use build arg for the API token
ARG REPLICATE_API_TOKEN
ENV REPLICATE_API_TOKEN=$REPLICATE_API_TOKEN

# Install system dependencies
RUN apt-get update && apt-get install -y \
    build-essential \
    git \
    && rm -rf /var/lib/apt/lists/*

# Copy all files including model directory
COPY . .

# Install Python dependencies
RUN pip install --no-cache-dir -r requirements.txt

# Expose the port
EXPOSE 5000

CMD ["python", "-m", "cog.server.http"] 