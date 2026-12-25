# syntax=docker/dockerfile:1
# Etape 1 : Compilation du microservice MS3 - Soumissions
FROM maven:3.9-eclipse-temurin-21 AS build

WORKDIR /app

COPY pom.xml .
COPY src ./src

RUN --mount=type=cache,target=/root/.m2 mvn -B clean package -DskipTests

# Etape 2 : Execution du microservice (JAR uniquement, JRE sans JDK)
FROM eclipse-temurin:21-jre

WORKDIR /app

COPY --from=build /app/target/*.jar app.jar

EXPOSE 8083

ENTRYPOINT ["java", "-jar", "app.jar"]
