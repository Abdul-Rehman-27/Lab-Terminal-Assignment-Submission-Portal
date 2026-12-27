# Assignment Submission Portal (CSC418 Lab Final)

Containerised Node.js portal, tested and deployed by Jenkins with Docker.
Submissions are stored in `DATA_DIR/submissions.json`. The server reads `PORT` and `DATA_DIR` and listens on 0.0.0.0.

## Dockerfile method
```
docker build -t assignment-portal:local .
docker run -d --name portal -p 8000:8000 -v portal-data:/data assignment-portal:local
docker run --rm assignment-portal:local npm test
docker rm -f portal
```

## Compose method
```
docker compose up -d --build
docker compose run --rm test
docker compose down        # keeps the data volume
docker compose down -v     # also DELETES the data volume and all submissions
```
Portal: http://localhost:8000

## Jenkins
```
docker build -t portal-jenkins jenkins
docker run -d --name jenkins --group-add 0 -p 8080:8080 -v jenkins_home:/var/jenkins_home -v /var/run/docker.sock:/var/run/docker.sock portal-jenkins
```
Pipeline script from SCM, branch `main`, trigger "GitHub hook trigger for GITScm polling".
Webhook: `<tunnel URL>/github-webhook/`. Docker Hub credential id: `dockerhub`.

## Run without Docker
```
npm ci
npm start
npm test
```

