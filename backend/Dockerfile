# syntax=docker/dockerfile:1

# ---------- Stage 1: build the jar with Maven (tests are run earlier by the CI) ----------
FROM maven:3.9-eclipse-temurin-17 AS build
WORKDIR /build

# Step 1: download the dependencies in their own layer (cached). Maven Central sometimes
# answers "429 Too Many Requests" to CI servers: the download is tried again after a pause.
COPY pom.xml .
RUN for i in 1 2 3 4; do \
      mvn -B -ntp dependency:go-offline && exit 0; \
      echo "Maven download failed (attempt $i/4), new try in $((i * 20)) seconds"; \
      sleep $((i * 20)); \
    done; \
    echo "Dependencies not fully downloaded: the next step will try again"; \
    exit 0

# Step 2: compile and package. No "-q": a Maven error must be visible in the log.
COPY src ./src
RUN for i in 1 2 3; do \
      mvn -B -ntp -DskipTests package && exit 0; \
      echo "Maven build failed (attempt $i/3), new try in $((i * 20)) seconds"; \
      sleep $((i * 20)); \
    done; \
    exit 1
