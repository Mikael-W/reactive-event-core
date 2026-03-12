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

front:
	cd frontend && npm run dev

front-install:
	cd frontend && npm install

front-test:
	cd frontend && npm test

front-coverage:
	cd frontend && npm run test:coverage

front-build:
	cd frontend && npm run build

.PHONY: start build test clean reset front front-install front-test front-coverage front-build
