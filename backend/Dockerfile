# syntax=docker/dockerfile:1

# ---------- Stage 1: build the jar with Maven (tests are run earlier by the CI) ----------
FROM maven:3.9-eclipse-temurin-17 AS build
WORKDIR /build
COPY pom.xml .
COPY src ./src
RUN --mount=type=cache,target=/root/.m2 mvn -B -q -DskipTests package

# ---------- Stage 2: small runtime image, without Maven or the sources ----------
FROM eclipse-temurin:17-jre-alpine

# Version shown by GET /health (the CI sets it with --build-arg APP_VERSION=v1.0.0)
ARG APP_VERSION=dev
ENV APP_VERSION=${APP_VERSION}
LABEL org.opencontainers.image.title="tasker-backend" \
      org.opencontainers.image.version="${APP_VERSION}"

# the application does NOT run as root
RUN addgroup -S app && adduser -S app -G app
WORKDIR /app
COPY --from=build /build/target/*.jar /app/app.jar
USER app

EXPOSE 8080
HEALTHCHECK --interval=15s --timeout=3s --start-period=40s --retries=5 \
  CMD wget -qO- http://localhost:8080/health || exit 1

ENTRYPOINT ["java", "-jar", "/app/app.jar"]
