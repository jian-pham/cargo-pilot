# One file for every service: docker build --build-arg MODULE=app|edi|gateway
FROM eclipse-temurin:21-jdk AS build
ARG MODULE
WORKDIR /src
COPY gradlew settings.gradle build.gradle ./
COPY gradle gradle
COPY common common
COPY modules modules
COPY app app
COPY edi edi
COPY gateway gateway
RUN --mount=type=cache,target=/root/.gradle sed -i "s/\r$//" gradlew && chmod +x gradlew && ./gradlew :${MODULE}:bootJar --no-daemon -q

FROM eclipse-temurin:21-jre
ARG MODULE
WORKDIR /app
RUN useradd --system --uid 10001 app && mkdir -p /app/config /app/edi-out && chown -R app /app
COPY --from=build /src/${MODULE}/build/libs/*.jar app.jar
USER app
ENTRYPOINT ["java", "-XX:MaxRAMPercentage=75", "-jar", "app.jar"]
