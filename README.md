# LifeOS

## Run with Docker

Build the image and start the container:

```sh
docker build -f deployment/Dockerfile -t lifeos .
docker run --rm -p 8080:8080 lifeos
```

Open [http://localhost:8080](http://localhost:8080). The container serves the production build and supports client-side routes. The Dockerfile and Nginx config live in `deployment/`; `.dockerignore` stays at the repository root because the build context is the repository root. Local environment files and credential files are excluded from the build context; do not pass API secrets as build arguments or bake them into the frontend.
