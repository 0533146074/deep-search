from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy.exc import OperationalError

from app.routers import health, queries, saved_queries, nlp


def create_app() -> FastAPI:
    app = FastAPI(title="Deep Search", version="0.1.0")

    app.add_middleware(
        CORSMiddleware,
        allow_origins=["http://localhost:4200"],
        allow_methods=["*"],
        allow_headers=["*"],
    )

    @app.exception_handler(OperationalError)
    async def db_exception_handler(request: Request, exc: OperationalError):
        return JSONResponse(
            status_code=503,
            content={"detail": "Database unavailable"},
        )

    app.include_router(health.router)
    app.include_router(queries.router, prefix="/api/queries", tags=["queries"])
    app.include_router(saved_queries.router, prefix="/api/saved-queries", tags=["saved-queries"])
    app.include_router(nlp.router, prefix="/api/nlp", tags=["nlp"])
    return app


app = create_app()