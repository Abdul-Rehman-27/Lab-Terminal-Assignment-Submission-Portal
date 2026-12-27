pipeline {
    agent any

    triggers { githubPush() }

    options {
        disableConcurrentBuilds()
    }

    environment {
        PORTAL_IMAGE = "assignment-portal:${env.BUILD_NUMBER}"
    }

    stages {
        stage('Docker Info') {
            steps {
                sh 'docker version'
                sh 'docker compose version'
                sh 'rm -rf reports && mkdir -p reports'
            }
        }

        stage('Build') {
            steps {
                sh 'docker build -t "$PORTAL_IMAGE" .'
            }
        }

        stage('Test with Docker') {
            steps {
                sh '''
                    set +e
                    docker run --name "portal-test-$BUILD_NUMBER" "$PORTAL_IMAGE" npm run test:ci
                    status=$?
                    docker cp "portal-test-$BUILD_NUMBER:/app/results.xml" reports/docker.xml
                    docker rm -f "portal-test-$BUILD_NUMBER"
                    exit $status
                '''
            }
        }

        stage('Test with Compose') {
            steps {
                sh '''
                    set +e
                    docker compose run --name "portal-compose-test-$BUILD_NUMBER" test
                    status=$?
                    docker cp "portal-compose-test-$BUILD_NUMBER:/app/results.xml" reports/compose.xml
                    docker rm -f "portal-compose-test-$BUILD_NUMBER"
                    exit $status
                '''
            }
        }

        // Stages run only if every earlier stage passed.
        stage('Deploy') {
            steps {
                sh 'docker compose up -d --no-build portal'
            }
        }

        stage('Push to Docker Hub') {
            steps {
                withCredentials([usernamePassword(credentialsId: 'dockerhub',
                        usernameVariable: 'DH_USER', passwordVariable: 'DH_TOKEN')]) {
                    sh '''
                        echo "$DH_TOKEN" | docker login -u "$DH_USER" --password-stdin
                        docker tag "$PORTAL_IMAGE" "$DH_USER/assignment-portal:$GIT_COMMIT"
                        docker push "$DH_USER/assignment-portal:$GIT_COMMIT"
                        docker logout
                    '''
                }
            }
        }

        stage('Health Check') {
            steps {
                sh '''
                    docker compose up -d --no-build --wait --wait-timeout 60 portal
                    docker compose exec -T portal node -e "fetch('http://127.0.0.1:8000/').then(r=>{console.log('HTTP',r.status);process.exit(r.ok?0:1)})"
                    docker compose ps
                '''
            }
        }
    }

    post {
        always {
            sh 'docker rm -f "portal-test-$BUILD_NUMBER" "portal-compose-test-$BUILD_NUMBER" || true'
            junit testResults: 'reports/*.xml', allowEmptyResults: true
        }
    }
}
