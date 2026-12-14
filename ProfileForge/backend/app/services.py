import re, secrets, string
from .models import Profile, ProfileVersion

def make_slug(name: str) -> str:
    base = re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-") or "profile"
    return f"{base}-{secrets.token_hex(3)}"

def snapshot(profile: Profile) -> dict:
    fields = ["name", "headline", "bio", "email", "location", "image_url", "skills", "links", "theme", "accent", "is_published"]
    return {field: getattr(profile, field) for field in fields}

def save_version(db, profile: Profile):
    db.add(ProfileVersion(profile_id=profile.id, snapshot=snapshot(profile)))
