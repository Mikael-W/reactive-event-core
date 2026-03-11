JAVA_HOME := $(HOME)/.sdkman/candidates/java/21.0.5-tem
export JAVA_HOME

start:
	mvn spring-boot:run

build:
	mvn clean package -DskipTests

test:
	mvn test

clean:
	mvn clean

reset:
	curl -s -X DELETE http://localhost:8080/zones/reset

.PHONY: start build test clean reset
