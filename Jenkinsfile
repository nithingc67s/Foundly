
pipeline {
    agent any

    stages {
        stage('Checkout') {
            steps {
                echo 'Foundly source code checked out'
            }
        }

        stage('Check Environment') {
            steps {
                bat 'node --version'
                bat 'npm --version'
            }
        }

        stage('Install Dependencies') {
            steps {
                bat 'npm install'
            }
        }

        stage('Frontend Build') {
            steps {
                bat 'cd client && npm install && npm run build'
            }
        }

        stage('Backend Dependencies') {
            steps {
                bat 'cd server && npm install'
            }
        }
    }

    post {
        success {
            echo 'Foundly CI Pipeline Successful!'
        }
        failure {
            echo 'Foundly CI Pipeline Failed!'
        }
    }
}
