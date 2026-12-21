# Stage 1: Build the Spring Boot executable JAR
FROM maven:3.9-eclipse-temurin-17-alpine AS builder
WORKDIR /build

# Cache Maven dependencies before copying source code
COPY pom.xml .
RUN mvn dependency:go-offline -B

# Copy source and package application
COPY src ./src
RUN mvn clean package -DskipTests -B

# Stage 2: Lightweight JRE runtime
FROM eclipse-temurin:17-jre-alpine
WORKDIR /app

# Run as a non-root user and prepare local uploads directory
RUN addgroup -S appgroup && adduser -S appuser -G appgroup \
    && mkdir -p /app/uploads/evidence \
    && chown -R appuser:appgroup /app

COPY --from=builder --chown=appuser:appgroup /build/target/warrantrack-backend-*.jar /app/app.jar

USER appuser

EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=5s --start-period=45s --retries=3 \
    CMD wget -qO- http://127.0.0.1:8080/actuator/health | grep -q '"status":"UP"' || exit 1

ENTRYPOINT ["java", "-jar", "/app/app.jar"]
