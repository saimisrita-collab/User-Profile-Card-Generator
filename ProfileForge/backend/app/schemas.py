from pydantic import BaseModel, Field, HttpUrl, field_validator
from typing import Literal

Theme = Literal["midnight", "paper", "ocean", "sunset"]

class LinkItem(BaseModel):
    label: str = Field(min_length=1, max_length=35)
    url: str = Field(min_length=8, max_length=400)

class ProfileCreate(BaseModel):
    name: str = Field(min_length=2, max_length=90)
    headline: str = Field(default="", max_length=140)
    bio: str = Field(default="", max_length=1200)
    email: str = Field(default="", max_length=160)
    location: str = Field(default="", max_length=120)
    image_url: str = Field(default="", max_length=600)
    skills: list[str] = Field(default_factory=list, max_length=20)
    links: list[LinkItem] = Field(default_factory=list, max_length=8)
    theme: Theme = "midnight"
    accent: str = Field(default="#8b5cf6", pattern=r"^#[0-9a-fA-F]{6}$")

    @field_validator("skills")
    @classmethod
    def clean_skills(cls, values):
        cleaned = [v.strip()[:30] for v in values if v.strip()]
        return list(dict.fromkeys(cleaned))[:20]

class ProfileUpdate(ProfileCreate):
    pass

class ProfileOut(BaseModel):
    id: int
    slug: str
    name: str
    headline: str
    bio: str
    email: str
    location: str
    image_url: str
    skills: list[str]
    links: list[dict]
    theme: str
    accent: str
    is_published: bool
    views: int
    class Config:
        from_attributes = True

class EnhanceRequest(BaseModel):
    bio: str = Field(min_length=5, max_length=1200)
    style: Literal["professional", "friendly", "concise"] = "professional"

class EventCreate(BaseModel):
    event_type: Literal["view", "link_click"]
    target: str = ""
