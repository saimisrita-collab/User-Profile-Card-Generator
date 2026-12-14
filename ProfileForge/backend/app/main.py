from collections import Counter
from datetime import datetime, timedelta, timezone
from io import BytesIO
import re
import qrcode
from fastapi import FastAPI, Depends, HTTPException, Response
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from sqlalchemy import select
from .config import settings
from .database import Base, engine, get_db
from .models import Profile, ProfileVersion, AnalyticsEvent
from .schemas import ProfileCreate, ProfileUpdate, ProfileOut, EnhanceRequest, EventCreate
from .services import make_slug, save_version, snapshot

Base.metadata.create_all(bind=engine)
app = FastAPI(title="ProfileForge API", version="1.0.0", description="Digital identity profile studio API")
app.add_middleware(CORSMiddleware, allow_origins=[settings.frontend_url], allow_credentials=True, allow_methods=["*"], allow_headers=["*"])

@app.get("/api/health")
def health():
    return {"status": "ok", "service": "ProfileForge API"}

@app.post("/api/profiles", response_model=ProfileOut, status_code=201)
def create_profile(payload: ProfileCreate, db: Session = Depends(get_db)):
    data = payload.model_dump()
    data["links"] = [item.model_dump() for item in payload.links]
    profile = Profile(slug=make_slug(payload.name), **data)
    db.add(profile)
    db.commit()
    db.refresh(profile)
    save_version(db, profile)
    db.commit()
    return profile

@app.get("/api/profiles", response_model=list[ProfileOut])
def list_profiles(db: Session = Depends(get_db)):
    return list(db.scalars(select(Profile).order_by(Profile.updated_at.desc()).limit(100)))

@app.get("/api/profiles/{profile_id}", response_model=ProfileOut)
def get_profile(profile_id: int, db: Session = Depends(get_db)):
    profile = db.get(Profile, profile_id)
    if not profile:
        raise HTTPException(404, "Profile not found")
    return profile

@app.put("/api/profiles/{profile_id}", response_model=ProfileOut)
def update_profile(profile_id: int, payload: ProfileUpdate, db: Session = Depends(get_db)):
    profile = db.get(Profile, profile_id)
    if not profile:
        raise HTTPException(404, "Profile not found")
    for key, value in payload.model_dump().items():
        if key == "links":
            value = [item.model_dump() if hasattr(item, "model_dump") else item for item in payload.links]
        setattr(profile, key, value)
    db.commit()
    db.refresh(profile)
    save_version(db, profile)
    db.commit()
    return profile

@app.delete("/api/profiles/{profile_id}", status_code=204)
def delete_profile(profile_id: int, db: Session = Depends(get_db)):
    profile = db.get(Profile, profile_id)
    if not profile:
        raise HTTPException(404, "Profile not found")
    db.delete(profile)
    db.commit()
    return Response(status_code=204)

@app.post("/api/profiles/{profile_id}/publish", response_model=ProfileOut)
def publish_profile(profile_id: int, db: Session = Depends(get_db)):
    profile = db.get(Profile, profile_id)
    if not profile:
        raise HTTPException(404, "Profile not found")
    profile.is_published = True
    db.commit()
    db.refresh(profile)
    return profile

@app.post("/api/profiles/{profile_id}/unpublish", response_model=ProfileOut)
def unpublish_profile(profile_id: int, db: Session = Depends(get_db)):
    profile = db.get(Profile, profile_id)
    if not profile:
        raise HTTPException(404, "Profile not found")
    profile.is_published = False
    db.commit()
    db.refresh(profile)
    return profile

@app.get("/api/public/{slug}", response_model=ProfileOut)
def public_profile(slug: str, db: Session = Depends(get_db)):
    profile = db.scalar(select(Profile).where(Profile.slug == slug, Profile.is_published == True))
    if not profile:
        raise HTTPException(404, "Published profile not found")
    profile.views += 1
    db.add(AnalyticsEvent(profile_id=profile.id, event_type="view"))
    db.commit()
    db.refresh(profile)
    return profile

@app.get("/api/profiles/{profile_id}/versions")
def list_versions(profile_id: int, db: Session = Depends(get_db)):
    if not db.get(Profile, profile_id):
        raise HTTPException(404, "Profile not found")
    versions = db.scalars(select(ProfileVersion).where(ProfileVersion.profile_id == profile_id).order_by(ProfileVersion.created_at.desc()).limit(30))
    return [{"id": v.id, "created_at": v.created_at, "snapshot": v.snapshot} for v in versions]

@app.post("/api/profiles/{profile_id}/versions/{version_id}/restore", response_model=ProfileOut)
def restore_version(profile_id: int, version_id: int, db: Session = Depends(get_db)):
    profile = db.get(Profile, profile_id)
    version = db.get(ProfileVersion, version_id)
    if not profile or not version or version.profile_id != profile_id:
        raise HTTPException(404, "Profile or version not found")
    save_version(db, profile)
    for key, value in version.snapshot.items():
        setattr(profile, key, value)
    db.commit()
    db.refresh(profile)
    return profile

@app.post("/api/profiles/{profile_id}/events", status_code=201)
def track_event(profile_id: int, payload: EventCreate, db: Session = Depends(get_db)):
    profile = db.get(Profile, profile_id)
    if not profile:
        raise HTTPException(404, "Profile not found")
    db.add(AnalyticsEvent(profile_id=profile_id, event_type=payload.event_type, target=payload.target[:240]))
    db.commit()
    return {"tracked": True}

@app.get("/api/profiles/{profile_id}/analytics")
def analytics(profile_id: int, db: Session = Depends(get_db)):
    profile = db.get(Profile, profile_id)
    if not profile:
        raise HTTPException(404, "Profile not found")
    events = list(db.scalars(select(AnalyticsEvent).where(AnalyticsEvent.profile_id == profile_id)))
    clicks = Counter(e.target for e in events if e.event_type == "link_click")
    last_7 = [0] * 7
    today = datetime.now(timezone.utc).date()
    for event in events:
        if event.event_type == "view":
            delta = (today - event.created_at.date()).days
            if 0 <= delta < 7:
                last_7[6-delta] += 1
    return {"views": profile.views, "link_clicks": sum(clicks.values()), "top_links": clicks.most_common(5), "views_last_7_days": last_7}

@app.post("/api/profiles/enhance")
def enhance_bio(payload: EnhanceRequest):
    # Safe deterministic fallback keeps the starter usable without a paid AI key.
    original = re.sub(r"\s+", " ", payload.bio).strip()
    if payload.style == "concise":
        enhanced = original[:220].rstrip(" .,") + ("." if original else "")
    elif payload.style == "friendly":
        enhanced = original if original.lower().startswith(("hi", "hello")) else f"Hi, I'm someone who {original[:1].lower() + original[1:]}"
    else:
        enhanced = original
    return {"enhanced_bio": enhanced, "mode": "demo", "note": "Connect an AI provider to enable generative rewriting. Demo mode preserves user-provided facts."}

@app.get("/api/profiles/{profile_id}/qr")
def profile_qr(profile_id: int, db: Session = Depends(get_db)):
    profile = db.get(Profile, profile_id)
    if not profile or not profile.is_published:
        raise HTTPException(404, "Published profile not found")
    url = f"{settings.public_base_url.rstrip('/')}/p/{profile.slug}"
    img = qrcode.make(url)
    buffer = BytesIO()
    img.save(buffer, format="PNG")
    return Response(buffer.getvalue(), media_type="image/png", headers={"Content-Disposition": f'inline; filename="{profile.slug}-qr.png"'})
