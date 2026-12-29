from sqlalchemy.orm import Session

from ..database.models import AISettings


def get_settings(db: Session) -> AISettings:
    settings = db.get(AISettings, 1)
    if settings is None:
        settings = AISettings(id=1)
        db.add(settings)
        db.commit()
        db.refresh(settings)
    return settings
